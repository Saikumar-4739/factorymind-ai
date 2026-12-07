import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GoogleGenAI, Content, Part, Type } from '@google/genai';
import {
  AiConfig,
  ChatSession,
  ChatMessage,
  Tenant,
} from '../../database/entities';
import {
  AiToolsService,
  ToolExecutionSource,
  ToolVisualPayload,
} from './ai-tools.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  encryptSecret,
  decryptSecret,
  maskSecret,
} from '../../common/utils/crypto.util';
import { SeedService } from '../../database/seed.service';
import { AuditService } from '../audit/audit.service';

export interface ChatResponsePayload {
  sessionId: string;
  messageId: string;
  reply: string;
  toolCalls: Array<{ name: string; args?: Record<string, unknown>; summary?: string }>;
  sources: ToolExecutionSource[];
  visuals: ToolVisualPayload;
  engineMode: string;
}

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(AiConfig) private readonly aiConfigRepo: Repository<AiConfig>,
    @InjectRepository(ChatSession) private readonly sessionRepo: Repository<ChatSession>,
    @InjectRepository(ChatMessage) private readonly messageRepo: Repository<ChatMessage>,
    @InjectRepository(Tenant) private readonly tenantRepo: Repository<Tenant>,
    private readonly aiToolsService: AiToolsService,
    private readonly seedService: SeedService,
    private readonly auditService: AuditService,
  ) {}

  private getEncryptionSecret(): string {
    return this.configService.get<string>(
      'CONFIG_ENCRYPTION_KEY',
      'factorymind-ai-32byte-aes-key-2026',
    );
  }

  private async resolveTenantConfig(tenantId: string) {
    let cfg = await this.aiConfigRepo.findOne({ where: { tenantId } });
    if (!cfg) {
      cfg = await this.aiConfigRepo.save(
        this.aiConfigRepo.create({
          tenantId,
          geminiModel: this.configService.get<string>('GEMINI_DEFAULT_MODEL', 'gemini-2.5-flash'),
          temperature: 0.2,
          maxTokens: 2048,
          voiceEnabled: true,
          requireHumanApprovalForActions: true,
          demoModeEnabled: true,
        }),
      );
    }

    const tenantDecryptedKey = cfg.geminiApiKeyEncrypted
      ? decryptSecret(cfg.geminiApiKeyEncrypted, this.getEncryptionSecret())
      : '';
    const envKey = this.configService.get<string>('GEMINI_API_KEY', '').trim();
    const effectiveKey = tenantDecryptedKey || envKey;
    const keySource: 'TENANT' | 'ENV' | 'NONE' = tenantDecryptedKey
      ? 'TENANT'
      : envKey
        ? 'ENV'
        : 'NONE';

    return { cfg, effectiveKey, keySource };
  }

  async getPublicConfig(tenantId: string) {
    const [{ cfg, effectiveKey, keySource }, tenant] = await Promise.all([
      this.resolveTenantConfig(tenantId),
      this.tenantRepo.findOne({ where: { id: tenantId } }),
    ]);

    return {
      tenantId,
      tenantName: tenant?.name || 'FactoryMind Plant',
      location: tenant?.location || '',
      isDemoTenant: tenant?.isDemoTenant ?? true,
      geminiModel: cfg.geminiModel,
      temperature: cfg.temperature,
      maxTokens: cfg.maxTokens,
      voiceEnabled: cfg.voiceEnabled,
      requireHumanApprovalForActions: cfg.requireHumanApprovalForActions,
      autoInsightIntervalMinutes: cfg.autoInsightIntervalMinutes,
      customSystemInstructions: cfg.customSystemInstructions || '',
      demoModeEnabled: cfg.demoModeEnabled,
      hasApiKey: Boolean(effectiveKey),
      maskedApiKey: effectiveKey ? maskSecret(effectiveKey) : '',
      keySource,
      availableModels: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    };
  }

  async updateConfig(
    actor: AuthUser,
    body: {
      geminiModel?: string;
      temperature?: number;
      maxTokens?: number;
      geminiApiKey?: string;
      clearApiKey?: boolean;
      voiceEnabled?: boolean;
      requireHumanApprovalForActions?: boolean;
      autoInsightIntervalMinutes?: number;
      customSystemInstructions?: string;
    },
  ) {
    const { cfg } = await this.resolveTenantConfig(actor.tenantId);

    if (body.geminiModel) cfg.geminiModel = body.geminiModel;
    if (body.temperature !== undefined) cfg.temperature = body.temperature;
    if (body.maxTokens !== undefined) cfg.maxTokens = body.maxTokens;
    if (body.voiceEnabled !== undefined) cfg.voiceEnabled = body.voiceEnabled;
    if (body.requireHumanApprovalForActions !== undefined) {
      cfg.requireHumanApprovalForActions = body.requireHumanApprovalForActions;
    }
    if (body.autoInsightIntervalMinutes !== undefined) {
      cfg.autoInsightIntervalMinutes = body.autoInsightIntervalMinutes;
    }
    if (body.customSystemInstructions !== undefined) {
      cfg.customSystemInstructions = body.customSystemInstructions;
    }
    if (body.clearApiKey) {
      cfg.geminiApiKeyEncrypted = null;
    } else if (body.geminiApiKey && body.geminiApiKey.trim().length > 8) {
      cfg.geminiApiKeyEncrypted = encryptSecret(
        body.geminiApiKey.trim(),
        this.getEncryptionSecret(),
      );
    }

    await this.aiConfigRepo.save(cfg);

    await this.auditService.log({
      tenantId: actor.tenantId,
      userId: actor.userId,
      userEmail: actor.email,
      userRole: actor.role,
      action: 'UPDATE_AI_CONFIG',
      resource: 'AiConfig',
      resourceId: cfg.id,
      metadata: {
        geminiModel: cfg.geminiModel,
        updatedApiKey: Boolean(body.geminiApiKey),
        clearedApiKey: Boolean(body.clearApiKey),
      },
    });

    return this.getPublicConfig(actor.tenantId);
  }

  async testConnection(tenantId: string) {
    const { cfg, effectiveKey, keySource } = await this.resolveTenantConfig(tenantId);
    if (!effectiveKey) {
      return {
        connected: false,
        engineMode: 'Deterministic ERP Fallback',
        message:
          'No Gemini API key configured. Save a Gemini API key in AI Settings or .env to enable live LLM reasoning. Deterministic ERP tools remain active.',
      };
    }

    const start = Date.now();
    try {
      const ai = new GoogleGenAI({ apiKey: effectiveKey });
      const res = await ai.models.generateContent({
        model: cfg.geminiModel || 'gemini-2.5-flash',
        contents: 'Respond with exactly: FACTORYMIND_OK',
      });
      return {
        connected: true,
        model: cfg.geminiModel,
        keySource,
        latencyMs: Date.now() - start,
        reply: (res.text || '').trim(),
      };
    } catch (err: any) {
      return {
        connected: false,
        model: cfg.geminiModel,
        keySource,
        latencyMs: Date.now() - start,
        message: err?.message || 'Gemini connection failed',
      };
    }
  }

  async resetDemoData(actor: AuthUser) {
    await this.seedService.resetDemoErpData(actor.tenantId, actor.userId);
    await this.auditService.log({
      tenantId: actor.tenantId,
      userId: actor.userId,
      userEmail: actor.email,
      userRole: actor.role,
      action: 'RESET_DEMO_DATA',
      resource: 'Tenant',
      resourceId: actor.tenantId,
    });
    return { success: true, message: 'Demo apparel manufacturing dataset refreshed.' };
  }

  async listSessions(tenantId: string, userId: string) {
    return this.sessionRepo.find({
      where: { tenantId, userId },
      order: { updatedAt: 'DESC' },
    });
  }

  async createSession(tenantId: string, userId: string, title?: string) {
    return this.sessionRepo.save(
      this.sessionRepo.create({
        tenantId,
        userId,
        title: title?.trim() || 'New Operations Conversation',
      }),
    );
  }

  async getSessionMessages(tenantId: string, sessionId: string) {
    const session = await this.sessionRepo.findOne({ where: { id: sessionId, tenantId } });
    if (!session) throw new NotFoundException('Chat session not found');
    const messages = await this.messageRepo.find({
      where: { tenantId, sessionId },
      order: { createdAt: 'ASC' },
    });
    return { session, messages };
  }

  async deleteSession(tenantId: string, userId: string, sessionId: string) {
    const session = await this.sessionRepo.findOne({
      where: { id: sessionId, tenantId, userId },
    });
    if (!session) throw new NotFoundException('Chat session not found');
    await this.messageRepo.delete({ tenantId, sessionId });
    await this.sessionRepo.delete({ id: sessionId, tenantId });
    return { deleted: true };
  }

  private buildSystemInstruction(customInstructions?: string | null): string {
    return [
      'You are FactoryMind AI, an expert Intelligent Apparel & Garment Manufacturing Operations Assistant.',
      'STRICT DATA INTEGRITY RULES:',
      '1. NEVER invent, guess, or fabricate ERP figures, order numbers, quantities, stock levels, or efficiency numbers.',
      '2. ALWAYS call the authorized backend ERP tools before answering questions about production, orders, bottlenecks, inventory, shortages, or risks.',
      '3. Clearly distinguish ACTUAL figures (retrieved from live ERP records/logs) from PREDICTIONS (forecasted delivery risks or stockout dates).',
      '4. For sensitive operational actions (such as creating replenishment purchase requisitions), call create_replenishment_request so it enters the Human Approval Queue—never claim inventory was mutated immediately.',
      '5. Structure answers concisely with clear bullet points, exact numbers, root-cause reasoning, and prioritized operational recommendations.',
      customInstructions ? `Factory-Specific Guidance: ${customInstructions}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  async runAssistantTurn(
    actor: AuthUser,
    input: {
      sessionId?: string;
      message: string;
      attachmentBase64?: string;
      attachmentMimeType?: string;
    },
    onEvent?: (event: { type: string; data: unknown }) => void,
  ): Promise<ChatResponsePayload> {
    let session = input.sessionId
      ? await this.sessionRepo.findOne({
          where: { id: input.sessionId, tenantId: actor.tenantId },
        })
      : null;

    if (!session) {
      const autoTitle =
        input.message.length > 52
          ? `${input.message.slice(0, 52)}...`
          : input.message;
      session = await this.createSession(actor.tenantId, actor.userId, autoTitle);
    } else if (session.title === 'New Operations Conversation') {
      session.title =
        input.message.length > 52
          ? `${input.message.slice(0, 52)}...`
          : input.message;
      await this.sessionRepo.save(session);
    }

    await this.messageRepo.save(
      this.messageRepo.create({
        tenantId: actor.tenantId,
        sessionId: session.id,
        role: 'user',
        content: input.message,
      }),
    );

    const history = await this.messageRepo.find({
      where: { tenantId: actor.tenantId, sessionId: session.id },
      order: { createdAt: 'ASC' },
      take: 14,
    });

    const { cfg, effectiveKey } = await this.resolveTenantConfig(actor.tenantId);

    const toolCallsLog: Array<{ name: string; args?: Record<string, unknown>; summary?: string }> =
      [];
    const sourcesMap = new Map<string, ToolExecutionSource>();
    const combinedVisuals: ToolVisualPayload = {};
    let finalReply = '';
    let engineMode = 'Deterministic ERP Copilot (Configure Gemini Key for Live LLM)';

    if (effectiveKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: effectiveKey });
        const contents: Content[] = history.slice(0, -1).map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));

        const currentParts: Part[] = [{ text: input.message }];
        if (input.attachmentBase64 && input.attachmentMimeType) {
          currentParts.push({
            inlineData: {
              data: input.attachmentBase64,
              mimeType: input.attachmentMimeType,
            },
          });
        }
        contents.push({ role: 'user', parts: currentParts });

        const declarations = this.aiToolsService.getToolDeclarations();
        let rounds = 0;

        while (rounds < 5) {
          rounds += 1;
          const response = await ai.models.generateContent({
            model: cfg.geminiModel || 'gemini-2.5-flash',
            contents,
            config: {
              systemInstruction: this.buildSystemInstruction(cfg.customSystemInstructions),
              temperature: cfg.temperature ?? 0.2,
              maxOutputTokens: cfg.maxTokens ?? 2048,
              tools: [{ functionDeclarations: declarations }],
            },
          });

          const fnCalls = response.functionCalls;
          if (fnCalls && fnCalls.length > 0) {
            if (response.candidates?.[0]?.content) {
              contents.push(response.candidates[0].content);
            }

            const fnResponseParts: Part[] = [];
            for (const call of fnCalls) {
              const fnName = call.name || 'unknown';
              const fnArgs = (call.args || {}) as Record<string, unknown>;
              onEvent?.({ type: 'tool_call', data: { name: fnName, args: fnArgs } });

              const exec = await this.aiToolsService.executeTool(actor, fnName, fnArgs);
              toolCallsLog.push({
                name: fnName,
                args: fnArgs,
                summary: exec.source.label,
              });
              sourcesMap.set(`${exec.source.module}:${exec.source.label}`, exec.source);
              if (exec.visuals) {
                Object.assign(combinedVisuals, exec.visuals);
              }

              fnResponseParts.push({
                functionResponse: {
                  name: fnName,
                  response: { output: exec.result },
                },
              });
            }
            contents.push({ role: 'user', parts: fnResponseParts });
            continue;
          }

          finalReply = response.text || '';
          engineMode = `Google Gemini (${cfg.geminiModel})`;
          break;
        }
      } catch (err: any) {
        this.logger.warn(`Gemini live call fell back to deterministic ERP mode: ${err?.message}`);
      }
    }

    // Fallback or if Gemini returned empty text
    if (!finalReply) {
      const fallback = await this.runDeterministicErpFallback(
        actor,
        input.message,
        Boolean(input.attachmentBase64),
        onEvent,
      );
      finalReply = fallback.reply;
      for (const tc of fallback.toolCalls) toolCallsLog.push(tc);
      for (const src of fallback.sources) {
        sourcesMap.set(`${src.module}:${src.label}`, src);
      }
      Object.assign(combinedVisuals, fallback.visuals);
    }

    const sources = Array.from(sourcesMap.values());

    // Stream tokens smoothly to UI if callback is provided
    if (onEvent) {
      if (Object.keys(combinedVisuals).length > 0) {
        onEvent({ type: 'visuals', data: combinedVisuals });
      }
      onEvent({ type: 'sources', data: sources });
      const words = finalReply.split(/(\s+)/);
      for (let i = 0; i < words.length; i += 6) {
        const chunk = words.slice(i, i + 6).join('');
        onEvent({ type: 'chunk', data: chunk });
      }
    }

    const savedAssistantMsg = await this.messageRepo.save(
      this.messageRepo.create({
        tenantId: actor.tenantId,
        sessionId: session.id,
        role: 'assistant',
        content: finalReply,
        toolCalls: toolCallsLog,
        sources,
        visuals: Object.keys(combinedVisuals).length > 0 ? (combinedVisuals as any) : null,
        engineMode,
      }),
    );

    session.updatedAt = new Date();
    await this.sessionRepo.save(session);

    return {
      sessionId: session.id,
      messageId: savedAssistantMsg.id,
      reply: finalReply,
      toolCalls: toolCallsLog,
      sources,
      visuals: combinedVisuals,
      engineMode,
    };
  }

  private async runDeterministicErpFallback(
    actor: AuthUser,
    query: string,
    hasAttachment: boolean,
    onEvent?: (event: { type: string; data: unknown }) => void,
  ): Promise<{
    reply: string;
    toolCalls: Array<{ name: string; args?: Record<string, unknown>; summary?: string }>;
    sources: ToolExecutionSource[];
    visuals: ToolVisualPayload;
  }> {
    const q = query.toLowerCase();
    const toolCalls: Array<{ name: string; args?: Record<string, unknown>; summary?: string }> = [];
    const sources: ToolExecutionSource[] = [];
    const visuals: ToolVisualPayload = {};

    const invoke = async (name: string, args: Record<string, unknown> = {}) => {
      onEvent?.({ type: 'tool_call', data: { name, args } });
      const exec = await this.aiToolsService.executeTool(actor, name, args);
      toolCalls.push({ name, args, summary: exec.source.label });
      sources.push(exec.source);
      if (exec.visuals) Object.assign(visuals, exec.visuals);
      return exec.result as any;
    };

    if (hasAttachment) {
      const kpis = await invoke('get_dashboard_kpis');
      return {
        reply: `**Multimodal Attachment Received**\n\nYour attached image/document was received alongside the active factory snapshot (**${kpis.kpis.totalOrders} orders**, **${kpis.kpis.overallEfficiencyPct}% avg efficiency**). Configure a live Google Gemini API key in **AI Configuration & Settings** to enable Gemini Vision defect and tech-pack inspection.`,
        toolCalls,
        sources,
        visuals,
      };
    }

    if (q.includes('delay') || q.includes('behind') || q.includes('late')) {
      const delayed = await invoke('get_production_orders', { status: 'DELAYED' });
      const hold = await invoke('get_production_orders', { status: 'ON_HOLD' });
      const allDelayed = [...delayed, ...hold];
      const lines = allDelayed.map(
        (o: any) =>
          `- **${o.orderNumber}** (${o.buyer} — ${o.styleCode}): **${o.completedQty}/${o.plannedQty}** pcs (${o.completionPct}%), Due **${o.dueDate}**, Status: \`${o.status}\`. Reason: ${o.delayReason || 'Line capacity lag'}`,
      );
      return {
        reply: `**Delayed & On-Hold Production Orders (ACTUAL ERP Data)**\n\nFound **${allDelayed.length} orders** requiring immediate intervention:\n\n${lines.join('\n')}\n\n**Recommendation:** Prioritize **LINE-B** bartack recovery & overtime for **PO-2026-1043** (H&M Studio), and confirm replacement linen fabric lot for **PO-2026-1050**.`,
        toolCalls,
        sources,
        visuals,
      };
    }

    if (
      q.includes('shortage') ||
      q.includes('insufficient') ||
      q.includes('raw material') ||
      q.includes('required for pending') ||
      q.includes('stock')
    ) {
      const data = await invoke('get_material_shortages');
      const criticalList = data.shortages
        .filter((s: any) => s.hasShortage)
        .map(
          (s: any) =>
            `- **${s.sku} (${s.name})**: Available **${s.availableStock} ${s.unit}** vs BOM Need **${s.grossRequiredForPendingOrders} ${s.unit}** → **Net Deficit: ${s.netShortage} ${s.unit}** (Supplier: ${s.supplierName}, ${s.leadTimeDays}d lead time)`,
        );
      return {
        reply: `**Raw Material Shortage & BOM Explosion (ACTUAL ERP Data)**\n\nChecked **${data.totalMaterialsChecked} materials** against **${data.pendingOrdersCount} pending orders**. Found **${data.shortageCount} materials in net deficit** (Est. replenishment cost: **\$${data.totalEstimatedReplenishmentUsd.toLocaleString()}**):\n\n${criticalList.join('\n')}\n\n**Recommendation:** Release purchase orders via the **Human Approval Queue** in Alerts & Notifications, starting with **ZIP-YKK-5IN** and **FAB-DENIM-12OZ**.`,
        toolCalls,
        sources,
        visuals,
      };
    }

    if (
      q.includes('efficiency') ||
      q.includes('decreasing') ||
      q.includes('bottleneck') ||
      q.includes('why')
    ) {
      const [eff, bn] = await Promise.all([
        invoke('get_production_efficiency'),
        invoke('get_bottlenecks'),
      ]);
      const crit = bn.criticalBays
        .map(
          (b: any) =>
            `- **${b.lineCode} (${b.lineName})**: Efficiency **${b.currentEfficiencyPct}%** vs Target **${b.targetEfficiencyPct}%** (Gap: -${b.efficiencyGap}%). Bottleneck: *${b.primaryStation}*, Avg Downtime: **${b.avgDowntimeMin} min/shift**, WIP Backlog: **${b.wipDaysBacklog} days**.`,
        )
        .join('\n');
      return {
        reply: `**Production Efficiency & Bottleneck Root-Cause Analysis (ACTUAL ERP Data)**\n\nToday's overall output attainment is **${eff.todaySummary.actualOutput}/${eff.todaySummary.plannedOutput} units (${eff.todaySummary.attainmentPct}%)** with average efficiency at **${eff.todaySummary.actualEfficiencyPct}%**.\n\n**Primary Efficiency Drags:**\n${crit}\n\n**Recommended Actions:**\n1. Reallocate 3 multi-skilled operators from **LINE-C** (91.4% efficiency) to **LINE-B** Pocket/Bartack stations.\n2. Calibrate vacuum steam press boiler pressure in **LINE-E** before Shift B.`,
        toolCalls,
        sources,
        visuals,
      };
    }

    if (q.includes('risk') || q.includes('predict') || q.includes('miss')) {
      const pred = await invoke('get_delivery_risk_predictions');
      const items = pred.atRiskOrders
        .map(
          (r: any) =>
            `- **${r.orderNumber}** (${r.buyer}, Due ${r.dueDate}): Risk Score **${r.riskScore}/100 (${r.riskLevel})** — Projected **+${r.projectedDelayDays} days delay** (${r.remainingQty} pcs left at ${r.avgDailyOutput} pcs/day). *Reasoning:* ${r.reasoning}`,
        )
        .join('\n');
      return {
        reply: `**Delivery Risk Forecast (PREDICTION — Clearly Separated from Actuals)**\n\n${items}\n\n*Note: Projections use 3-day moving actual line run rates and BOM shortage constraints.*`,
        toolCalls,
        sources,
        visuals,
      };
    }

    if (q.includes('planned') && q.includes('actual')) {
      const eff = await invoke('get_production_efficiency');
      const rows = eff.dailyTrend
        .map(
          (d: any) =>
            `- **${d.date}**: Planned **${d.plannedOutput}** vs Actual **${d.actualOutput}** (**${d.attainmentPct}%** attainment, Efficiency: **${d.actualEfficiencyPct}%**)`,
        )
        .join('\n');
      return {
        reply: `**Planned vs Actual Production (7-Day ACTUAL Comparison)**\n\n${rows}\n\n**Summary:** Cumulative defect rate across all orders is **${eff.totals.defectRatePct}%**.`,
        toolCalls,
        sources,
        visuals,
      };
    }

    if (q.includes('report') || q.includes('summary') || q.includes('performance')) {
      const [kpis, shortages, pred] = await Promise.all([
        invoke('get_dashboard_kpis'),
        invoke('get_material_shortages'),
        invoke('get_delivery_risk_predictions'),
      ]);
      return {
        reply: `**Factory Performance Executive Summary**\n\n**1. Actual Production Snapshot**\n- Orders: **${kpis.kpis.totalOrders} total** (${kpis.kpis.inProgressOrders} in progress, ${kpis.kpis.completedOrders} completed, **${kpis.kpis.delayedOrders} delayed**)\n- Today's Output: **${kpis.todayProduction.actualOutput} / ${kpis.todayProduction.plannedOutput} units** (${kpis.todayProduction.attainmentPct}% attainment)\n- Overall Line Efficiency: **${kpis.kpis.overallEfficiencyPct}%**\n\n**2. Inventory & Shortages (Actual)**\n- Inventory Availability: **${kpis.kpis.inventoryAvailabilityPct}%**\n- Materials in Net Deficit: **${shortages.shortageCount} SKUs** (Est. \$${shortages.totalEstimatedReplenishmentUsd.toLocaleString()})\n\n**3. Delivery Risks (Prediction)**\n- High/Critical Risk Orders: **${pred.atRiskOrders.length}** (${pred.atRiskOrders.map((o: any) => o.orderNumber).join(', ')})`,
        toolCalls,
        sources,
        visuals,
      };
    }

    // Default: Today's production status
    const dash = await invoke('get_dashboard_kpis');
    return {
      reply: `**Today's Manufacturing Status (ACTUAL ERP Data)**\n\n- **Production Orders**: **${dash.kpis.totalOrders} total** — **${dash.kpis.inProgressOrders}** in progress, **${dash.kpis.completedOrders}** completed, **${dash.kpis.delayedOrders}** delayed.\n- **Today's Output**: **${dash.todayProduction.actualOutput}** / **${dash.todayProduction.plannedOutput}** planned units (**${dash.todayProduction.attainmentPct}%** attainment).\n- **Plant Efficiency**: **${dash.kpis.overallEfficiencyPct}%** overall across ${dash.linePerformance.length} bays.\n- **Inventory & Alerts**: **${dash.kpis.inventoryAvailabilityPct}%** availability, **${dash.kpis.materialShortageAlerts}** material shortages, **${dash.kpis.pendingApprovalsCount}** pending human approvals.`,
      toolCalls,
      sources,
      visuals,
    };
  }

  async processVoiceCommand(
    actor: AuthUser,
    input: { transcript?: string; audioBase64?: string; audioMimeType?: string; sessionId?: string },
  ) {
    let resolvedTranscript = input.transcript?.trim() || '';
    const { cfg, effectiveKey } = await this.resolveTenantConfig(actor.tenantId);

    if (!resolvedTranscript && input.audioBase64 && effectiveKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: effectiveKey });
        const sttRes = await ai.models.generateContent({
          model: cfg.geminiModel || 'gemini-2.5-flash',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: 'Transcribe the spoken apparel manufacturing question concisely in plain text.',
                },
                {
                  inlineData: {
                    data: input.audioBase64,
                    mimeType: input.audioMimeType || 'audio/webm',
                  },
                },
              ],
            },
          ],
        });
        resolvedTranscript = (sttRes.text || '').trim();
      } catch (err: any) {
        this.logger.warn(`Audio transcription fallback: ${err?.message}`);
      }
    }

    if (!resolvedTranscript) {
      throw new BadRequestException(
        input.audioBase64 && !effectiveKey
          ? 'Audio transcription needs a Gemini API key (Settings → AI Configuration). Use the mic in Chrome/Edge or type your command.'
          : 'Could not understand the audio. Please try again or type your command.',
      );
    }

    const chatResult = await this.runAssistantTurn(actor, {
      sessionId: input.sessionId,
      message: resolvedTranscript,
    });

    // Strip markdown formatting for clean spoken TTS output
    const spokenText = chatResult.reply
      .replace(/\*\*/g, '')
      .replace(/`/g, '')
      .replace(/#{1,6}\s?/g, '')
      .replace(/\n+/g, '. ')
      .slice(0, 750);

    return {
      transcript: resolvedTranscript,
      spokenText,
      ...chatResult,
    };
  }

  async generateStructuredReportJson(
    tenantId: string,
    reportType: string,
    erpSnapshot: Record<string, unknown>,
  ): Promise<{ summary: string; structured: Record<string, unknown>; engineMode: string }> {
    const { cfg, effectiveKey } = await this.resolveTenantConfig(tenantId);

    if (effectiveKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: effectiveKey });
        const response = await ai.models.generateContent({
          model: cfg.geminiModel || 'gemini-2.5-flash',
          contents: `Analyze this verified apparel manufacturing ERP snapshot and generate a structured ${reportType} report. Never invent numbers outside the snapshot. Distinguish actuals vs predictions.\n\nSNAPSHOT:\n${JSON.stringify(erpSnapshot)}`,
          config: {
            temperature: 0.15,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                executiveSummary: { type: Type.STRING },
                keyFindings: { type: Type.ARRAY, items: { type: Type.STRING } },
                risks: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['executiveSummary', 'keyFindings', 'risks', 'recommendations'],
            },
          },
        });
        const parsed = JSON.parse(response.text || '{}');
        return {
          summary: parsed.executiveSummary || 'AI structured report generated.',
          structured: { ...erpSnapshot, aiAnalysis: parsed },
          engineMode: `Google Gemini (${cfg.geminiModel}) Structured JSON`,
        };
      } catch (err: any) {
        this.logger.warn(`Structured report Gemini fallback: ${err?.message}`);
      }
    }

    return {
      summary: `${reportType.replace(/_/g, ' ')} compiled from live ERP records.`,
      structured: erpSnapshot,
      engineMode: 'Deterministic ERP Snapshot',
    };
  }
}
