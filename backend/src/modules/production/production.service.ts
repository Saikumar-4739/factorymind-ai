import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ProductionOrder,
  ProductionLine,
  GarmentStyle,
  DailyProductionLog,
  BomItem,
  RawMaterial,
} from '../../database/entities';
import {
  CreateOrderDto,
  UpdateOrderDto,
  LogDailyProductionDto,
} from './dto/production.dto';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { orderScope, unitHidden, forUnitStyles, forUnitOrders } from '../../common/unit-context';


@Injectable()
export class ProductionService {
  constructor(
    @InjectRepository(ProductionOrder)
    private readonly orderRepo: Repository<ProductionOrder>,
    @InjectRepository(ProductionLine)
    private readonly lineRepo: Repository<ProductionLine>,
    @InjectRepository(GarmentStyle)
    private readonly styleRepo: Repository<GarmentStyle>,
    @InjectRepository(DailyProductionLog)
    private readonly logRepo: Repository<DailyProductionLog>,
    @InjectRepository(BomItem)
    private readonly bomRepo: Repository<BomItem>,
    @InjectRepository(RawMaterial)
    private readonly materialRepo: Repository<RawMaterial>,
    private readonly auditService: AuditService,
  ) {}

  async getLines(tenantId: string) {
    return unitHidden(await this.lineRepo.find({ where: { tenantId }, order: { code: 'ASC' } }));
  }

  async getStyles(tenantId: string) {
    const [styles, orders] = await Promise.all([
      this.styleRepo.find({ where: { tenantId }, order: { styleCode: 'ASC' } }),
      this.orderRepo.find({ where: orderScope(tenantId) }),
    ]);
    return forUnitStyles(styles, orders, (s) => s.id);
  }

  /** Distinct plant units with order counts (ignores the active unit, so the selector can list them all). */
  async getUnits(tenantId: string) {
    const rows = await this.orderRepo
      .createQueryBuilder('o')
      .select('o.unitCode', 'unitCode')
      .addSelect('COUNT(*)', 'orders')
      .where('o.tenantId = :tenantId', { tenantId })
      .andWhere('o.unitCode IS NOT NULL')
      .groupBy('o.unitCode')
      .orderBy('o.unitCode', 'ASC')
      .getRawMany();
    return rows.map((r) => ({ unitCode: r.unitCode as string, orders: Number(r.orders) }));
  }

  async getOrders(
    tenantId: string,
    filters?: { status?: string; search?: string; lineCode?: string; priority?: string; unitCode?: string },
  ) {
    const [orders, styles, lines] = await Promise.all([
      this.orderRepo.find({ where: orderScope(tenantId), order: { dueDate: 'ASC' } }),
      this.styleRepo.find({ where: { tenantId } }),
      this.lineRepo.find({ where: { tenantId } }),
    ]);

    const styleMap = new Map(styles.map((s) => [s.id, s]));
    const lineMap = new Map(lines.map((l) => [l.id, l]));

    const todayStr = new Date().toISOString().slice(0, 10);

    let enriched = orders.map((o) => {
      const style = styleMap.get(o.styleId);
      const line = o.lineId ? lineMap.get(o.lineId) : undefined;
      const completionPct =
        o.plannedQty > 0 ? Math.round((o.completedQty / o.plannedQty) * 1000) / 10 : 0;
      const remainingQty = Math.max(0, o.plannedQty - o.completedQty);
      const isPastDue = o.status !== 'COMPLETED' && o.dueDate < todayStr;

      return {
        ...o,
        styleCode: style?.styleCode || 'N/A',
        styleName: style?.name || 'Unknown Style',
        smv: style?.smv || 0,
        unitFobPrice: style?.unitFobPrice || 0,
        lineCode: line?.code || 'UNASSIGNED',
        lineName: line?.name || 'Unassigned',
        lineEfficiencyPct: line?.currentEfficiencyPct || o.efficiencyPct,
        completionPct,
        remainingQty,
        isPastDue,
      };
    });

    if (filters?.status && filters.status !== 'ALL') {
      if (filters.status === 'PENDING') {
        enriched = enriched.filter((o) => o.status !== 'COMPLETED');
      } else {
        enriched = enriched.filter((o) => o.status === filters.status);
      }
    }
    if (filters?.priority && filters.priority !== 'ALL') {
      enriched = enriched.filter((o) => o.priority === filters.priority);
    }
    if (filters?.unitCode && filters.unitCode !== 'ALL') {
      enriched = enriched.filter((o) => o.unitCode === filters.unitCode);
    }
    if (filters?.lineCode) {
      enriched = enriched.filter(
        (o) => o.lineCode.toLowerCase() === filters.lineCode!.toLowerCase(),
      );
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      enriched = enriched.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.buyer.toLowerCase().includes(q) ||
          o.styleCode.toLowerCase().includes(q) ||
          o.styleName.toLowerCase().includes(q),
      );
    }

    return enriched;
  }

  async getOrderDetail(tenantId: string, id: string) {
    const order = await this.orderRepo.findOne({ where: { id, tenantId } });
    if (!order) throw new NotFoundException('Production order not found');

    const [style, line, bomItems, materials, logs] = await Promise.all([
      this.styleRepo.findOne({ where: { id: order.styleId, tenantId } }),
      order.lineId ? this.lineRepo.findOne({ where: { id: order.lineId, tenantId } }) : null,
      this.bomRepo.find({ where: { styleId: order.styleId, tenantId } }),
      this.materialRepo.find({ where: { tenantId } }),
      this.logRepo.find({
        where: { orderId: order.id, tenantId },
        order: { logDate: 'DESC' },
      }),
    ]);

    const matMap = new Map(materials.map((m) => [m.id, m]));
    const remainingUnits = Math.max(0, order.plannedQty - order.completedQty);
    const bomRequirements = bomItems.map((b) => {
      const mat = matMap.get(b.materialId);
      const factor = 1 + (b.wastagePct || 0) / 100;
      const totalRequired = Math.round(order.plannedQty * b.quantityPerUnit * factor * 100) / 100;
      const remainingRequired =
        Math.round(remainingUnits * b.quantityPerUnit * factor * 100) / 100;
      const available = mat ? Math.max(0, mat.currentStock - mat.reservedStock) : 0;
      return {
        materialId: b.materialId,
        sku: mat?.sku || 'N/A',
        materialName: mat?.name || 'Unknown Material',
        unit: mat?.unit || 'units',
        quantityPerUnit: b.quantityPerUnit,
        wastagePct: b.wastagePct,
        totalRequired,
        remainingRequired,
        availableStock: available,
        hasShortage: remainingRequired > available,
      };
    });

    return {
      ...order,
      completionPct:
        order.plannedQty > 0
          ? Math.round((order.completedQty / order.plannedQty) * 1000) / 10
          : 0,
      remainingQty: remainingUnits,
      style,
      line,
      bomRequirements,
      logs,
    };
  }

  async createOrder(actor: AuthUser, dto: CreateOrderDto) {
    const existing = await this.orderRepo.findOne({
      where: { tenantId: actor.tenantId, orderNumber: dto.orderNumber.trim() },
    });
    if (existing) {
      throw new ConflictException(`Order ${dto.orderNumber} already exists.`);
    }

    const order = await this.orderRepo.save(
      this.orderRepo.create({
        tenantId: actor.tenantId,
        orderNumber: dto.orderNumber.trim(),
        buyer: dto.buyer.trim(),
        styleId: dto.styleId,
        lineId: dto.lineId || null,
        plannedQty: dto.plannedQty,
        completedQty: 0,
        startDate: dto.startDate,
        dueDate: dto.dueDate,
        status: 'PLANNED',
        priority: dto.priority || 'MEDIUM',
        currentStage: 'MATERIAL ALLOCATION',
        isDemo: false,
      }),
    );

    await this.auditService.log({
      tenantId: actor.tenantId,
      userId: actor.userId,
      userEmail: actor.email,
      userRole: actor.role,
      action: 'CREATE_ORDER',
      resource: 'ProductionOrder',
      resourceId: order.id,
      metadata: { orderNumber: order.orderNumber, plannedQty: order.plannedQty },
    });

    return order;
  }

  async updateOrder(actor: AuthUser, id: string, dto: UpdateOrderDto) {
    const order = await this.orderRepo.findOne({ where: { id, tenantId: actor.tenantId } });
    if (!order) throw new NotFoundException('Production order not found');

    Object.assign(order, {
      ...(dto.lineId !== undefined ? { lineId: dto.lineId } : {}),
      ...(dto.completedQty !== undefined ? { completedQty: dto.completedQty } : {}),
      ...(dto.defectQty !== undefined ? { defectQty: dto.defectQty } : {}),
      ...(dto.reworkQty !== undefined ? { reworkQty: dto.reworkQty } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
      ...(dto.currentStage !== undefined ? { currentStage: dto.currentStage } : {}),
      ...(dto.efficiencyPct !== undefined ? { efficiencyPct: dto.efficiencyPct } : {}),
      ...(dto.delayReason !== undefined ? { delayReason: dto.delayReason } : {}),
    });

    const saved = await this.orderRepo.save(order);

    await this.auditService.log({
      tenantId: actor.tenantId,
      userId: actor.userId,
      userEmail: actor.email,
      userRole: actor.role,
      action: 'UPDATE_ORDER',
      resource: 'ProductionOrder',
      resourceId: saved.id,
      metadata: dto as unknown as Record<string, unknown>,
    });

    return saved;
  }

  async logDailyProduction(actor: AuthUser, dto: LogDailyProductionDto) {
    const [order, line] = await Promise.all([
      this.orderRepo.findOne({ where: { id: dto.orderId, tenantId: actor.tenantId } }),
      this.lineRepo.findOne({ where: { id: dto.lineId, tenantId: actor.tenantId } }),
    ]);
    if (!order) throw new NotFoundException('Production order not found');
    if (!line) throw new NotFoundException('Production line not found');

    const computedEff =
      dto.actualEfficiencyPct !== undefined
        ? dto.actualEfficiencyPct
        : Math.round((dto.actualOutput / Math.max(1, dto.plannedOutput)) * line.targetEfficiencyPct * 10) / 10;

    const log = await this.logRepo.save(
      this.logRepo.create({
        tenantId: actor.tenantId,
        orderId: order.id,
        lineId: line.id,
        logDate: dto.logDate,
        shift: dto.shift,
        plannedOutput: dto.plannedOutput,
        actualOutput: dto.actualOutput,
        targetEfficiencyPct: line.targetEfficiencyPct,
        actualEfficiencyPct: computedEff,
        manpowerCount: dto.manpowerCount ?? line.operatorCount,
        workingMinutes: 480,
        downtimeMinutes: dto.downtimeMinutes ?? 0,
        bottleneckStation: dto.bottleneckStation || null,
        defectCount: dto.defectCount ?? 0,
        notes: dto.notes || null,
        isDemo: false,
      }),
    );

    order.completedQty = Math.min(order.plannedQty, order.completedQty + dto.actualOutput);
    order.defectQty += dto.defectCount ?? 0;
    order.efficiencyPct = computedEff;
    if (order.completedQty >= order.plannedQty) {
      order.status = 'COMPLETED';
      order.currentStage = 'PACKED & READY';
    }
    await this.orderRepo.save(order);

    line.currentEfficiencyPct = computedEff;
    line.status = computedEff < line.targetEfficiencyPct - 12 ? 'BOTTLENECK' : 'ACTIVE';
    await this.lineRepo.save(line);

    await this.auditService.log({
      tenantId: actor.tenantId,
      userId: actor.userId,
      userEmail: actor.email,
      userRole: actor.role,
      action: 'LOG_DAILY_PRODUCTION',
      resource: 'DailyProductionLog',
      resourceId: log.id,
      metadata: {
        orderNumber: order.orderNumber,
        lineCode: line.code,
        actualOutput: dto.actualOutput,
        efficiencyPct: computedEff,
      },
    });

    return log;
  }

  async getProductionIntelligence(tenantId: string) {
    const [allLogs, allLines, orders] = await Promise.all([
      this.logRepo.find({ where: { tenantId }, order: { logDate: 'ASC' } }),
      this.lineRepo.find({ where: { tenantId }, order: { code: 'ASC' } }),
      this.orderRepo.find({ where: orderScope(tenantId) }),
    ]);
    const logs = forUnitOrders(allLogs, orders);
    const lines = unitHidden(allLines);

    const dateMap = new Map<
      string,
      {
        date: string;
        plannedOutput: number;
        actualOutput: number;
        effSum: number;
        targetEffSum: number;
        downtimeMinutes: number;
        defectCount: number;
        count: number;
      }
    >();

    for (const l of logs) {
      const cur = dateMap.get(l.logDate) || {
        date: l.logDate,
        plannedOutput: 0,
        actualOutput: 0,
        effSum: 0,
        targetEffSum: 0,
        downtimeMinutes: 0,
        defectCount: 0,
        count: 0,
      };
      cur.plannedOutput += l.plannedOutput;
      cur.actualOutput += l.actualOutput;
      cur.effSum += l.actualEfficiencyPct;
      cur.targetEffSum += l.targetEfficiencyPct;
      cur.downtimeMinutes += l.downtimeMinutes;
      cur.defectCount += l.defectCount;
      cur.count += 1;
      dateMap.set(l.logDate, cur);
    }

    const dailyTrend = Array.from(dateMap.values()).map((d) => ({
      date: d.date,
      plannedOutput: d.plannedOutput,
      actualOutput: d.actualOutput,
      attainmentPct:
        d.plannedOutput > 0 ? Math.round((d.actualOutput / d.plannedOutput) * 1000) / 10 : 0,
      actualEfficiencyPct: d.count > 0 ? Math.round((d.effSum / d.count) * 10) / 10 : 0,
      targetEfficiencyPct: d.count > 0 ? Math.round((d.targetEffSum / d.count) * 10) / 10 : 0,
      downtimeMinutes: d.downtimeMinutes,
      defectCount: d.defectCount,
    }));

    const linePerformance = lines.map((line) => {
      const lineLogs = logs.filter((l) => l.lineId === line.id);
      const totalPlanned = lineLogs.reduce((s, l) => s + l.plannedOutput, 0);
      const totalActual = lineLogs.reduce((s, l) => s + l.actualOutput, 0);
      const totalDowntime = lineLogs.reduce((s, l) => s + l.downtimeMinutes, 0);
      const activeOrders = orders.filter(
        (o) => o.lineId === line.id && o.status !== 'COMPLETED',
      ).length;
      return {
        ...line,
        totalPlanned,
        totalActual,
        totalDowntime,
        activeOrders,
        variancePct: Math.round((line.currentEfficiencyPct - line.targetEfficiencyPct) * 10) / 10,
      };
    });

    const latestDate = dailyTrend.length > 0 ? dailyTrend[dailyTrend.length - 1].date : null;
    const todaySummary = latestDate
      ? dailyTrend[dailyTrend.length - 1]
      : {
          date: new Date().toISOString().slice(0, 10),
          plannedOutput: 0,
          actualOutput: 0,
          attainmentPct: 0,
          actualEfficiencyPct: 0,
          targetEfficiencyPct: 86,
          downtimeMinutes: 0,
          defectCount: 0,
        };

    const totalCompletedUnits = orders.reduce((s, o) => s + o.completedQty, 0);
    const totalPlannedUnits = orders.reduce((s, o) => s + o.plannedQty, 0);
    const totalDefects = orders.reduce((s, o) => s + o.defectQty, 0);
    const defectRatePct =
      totalCompletedUnits > 0
        ? Math.round((totalDefects / totalCompletedUnits) * 10000) / 100
        : 0;

    return {
      todaySummary,
      dailyTrend,
      linePerformance,
      recentLogs: logs.slice(-20).reverse(),
      totals: {
        totalPlannedUnits,
        totalCompletedUnits,
        totalDefects,
        defectRatePct,
      },
    };
  }
}
