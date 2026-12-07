import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as mysql from 'mysql2/promise';
import { GarmentStyle } from '../../database/entities/garment-style.entity';
import { ProductionOrder, OrderStatus } from '../../database/entities/production-order.entity';
import { RawMaterial, MaterialCategory } from '../../database/entities/raw-material.entity';
import { Tenant } from '../../database/entities/tenant.entity';
import { getXpparelConn, xpparelDbName } from './xpparel-config';

export interface EntityCounts {
  created: number;
  updated: number;
}

export interface XpparelSyncResult {
  ok: boolean;
  tenantId: string | null;
  startedAt: string;
  durationMs: number;
  styles: EntityCounts;
  orders: EntityCounts;
  materials: EntityCounts;
  sourceRows: { moInfo: number; stockItems: number };
  notes: string[];
  error: string | null;
}

const IN_PROGRESS: OrderStatus[] = ['CUTTING', 'SEWING', 'WASHING', 'FINISHING', 'QC'];

const pad2 = (n: string | number) => String(n).padStart(2, '0');

/** Xpparel stores dates as text. It writes YYYY-MM-DD; also accept DD-MM-YYYY / DD/MM/YYYY. */
export function parseXpparelDate(value: unknown): string | null {
  const s = value === null || value === undefined ? '' : String(value).trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return `${m[1]}-${pad2(m[2])}-${pad2(m[3])}`;
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(s);
  if (m) return `${m[3]}-${pad2(m[2])}-${pad2(m[1])}`;
  return null;
}

export function mapMaterialCategory(raw: unknown): MaterialCategory {
  const c = String(raw ?? '').toLowerCase();
  if (c.includes('fabric')) return 'FABRIC';
  if (c.includes('yarn')) return 'YARN';
  if (c.includes('button')) return 'BUTTON';
  if (c.includes('zip')) return 'ZIPPER';
  if (c.includes('thread')) return 'THREAD';
  if (c.includes('label') || c.includes('tag')) return 'LABEL';
  if (c.includes('pack') || c.includes('carton') || c.includes('poly')) return 'PACKAGING';
  return 'TRIM';
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

@Injectable()
export class XpparelSyncService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(XpparelSyncService.name);
  private running = false;
  private timer: NodeJS.Timeout | undefined;
  private last: XpparelSyncResult | null = null;

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(GarmentStyle) private readonly styleRepo: Repository<GarmentStyle>,
    @InjectRepository(ProductionOrder) private readonly orderRepo: Repository<ProductionOrder>,
    @InjectRepository(RawMaterial) private readonly materialRepo: Repository<RawMaterial>,
    @InjectRepository(Tenant) private readonly tenantRepo: Repository<Tenant>,
  ) {}

  getLastResult() {
    return this.last;
  }

  /** Scheduled sync is opt-in (XPPAREL_SYNC_ENABLED=true) because only a machine that can reach the Xpparel MySQL can run it. */
  onModuleInit() {
    if (this.config.get<string>('XPPAREL_SYNC_ENABLED') !== 'true') return;
    const minutes = Math.max(1, Number(this.config.get<string>('XPPAREL_SYNC_INTERVAL_MIN', '15')) || 15);
    this.logger.log(`Xpparel auto-sync enabled: every ${minutes} min`);
    this.timer = setInterval(() => void this.runScheduled(), minutes * 60_000);
    this.timer.unref?.();
    setTimeout(() => void this.runScheduled(), 30_000).unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async runScheduled() {
    const code = this.config.get<string>('XPPAREL_SYNC_TENANT_CODE', 'aurora-apparel');
    const tenant = await this.tenantRepo.findOne({ where: { code } });
    if (!tenant) {
      this.logger.warn(`Auto-sync skipped: tenant "${code}" not found`);
      return;
    }
    await this.syncTenant(tenant.id);
  }

  async syncTenant(tenantId: string): Promise<XpparelSyncResult> {
    const started = Date.now();
    const result: XpparelSyncResult = {
      ok: false,
      tenantId,
      startedAt: new Date(started).toISOString(),
      durationMs: 0,
      styles: { created: 0, updated: 0 },
      orders: { created: 0, updated: 0 },
      materials: { created: 0, updated: 0 },
      sourceRows: { moInfo: 0, stockItems: 0 },
      notes: [],
      error: null,
    };

    if (this.running) {
      result.error = 'A sync is already running';
      return result;
    }
    this.running = true;
    let conn: mysql.Connection | undefined;
    try {
      const c = getXpparelConn(this.config);
      conn = await mysql.createConnection({
        host: c.host,
        port: c.port,
        user: c.user,
        password: c.password,
        connectTimeout: 8000,
      });
      const oms = conn.escapeId(xpparelDbName(c, 'oms'));
      const invs = conn.escapeId(xpparelDbName(c, 'invs'));

      // --- Orders (+ styles) from OMS mo_info -------------------------------------------------
      // mo_info itself has no quantity or dates; they live on the order sub-lines, so aggregate those.
      const [moRows] = await conn.query<any[]>(
        `SELECT i.mo_number, i.unit_code, i.style_code, i.style_name, i.customer_name,
                COALESCE(i.quantity, s.qty) AS quantity,
                COALESCE(NULLIF(i.mo_creation_date, ''), f.created) AS mo_creation_date,
                i.mo_closed_date,
                COALESCE(NULLIF(i.ex_factory_date, ''), f.ex_factory, s.delivery) AS ex_factory_date,
                i.uploaded_date, i.order_status, i.mo_progress_status
           FROM ${oms}.mo_info i
           LEFT JOIN (
                 SELECT mo_number, unit_code, SUM(quantity) AS qty, MAX(delivery_date) AS delivery
                   FROM ${oms}.mo_product_sub_line
                  WHERE is_active = 1
                  GROUP BY mo_number, unit_code) s
             ON s.mo_number = i.mo_number AND s.unit_code = i.unit_code
           LEFT JOIN (
                 SELECT mo_number, unit_code, MAX(ex_factory_date) AS ex_factory, MIN(mo_creation_date) AS created
                   FROM ${oms}.product_sub_line_features
                  WHERE is_active = 1
                  GROUP BY mo_number, unit_code) f
             ON f.mo_number = i.mo_number AND f.unit_code = i.unit_code
          WHERE i.is_active = 1 AND i.mo_number IS NOT NULL AND i.mo_number <> ''`,
      );
      result.sourceRows.moInfo = moRows.length;
      await this.syncOrders(tenantId, moRows, result);

      // --- Raw-material stock from INVS ------------------------------------------------------
      const [stockRows] = await conn.query<any[]>(
        `SELECT r.item_code AS item_code,
                MAX(r.item_desc) AS item_desc,
                MAX(r.item_category) AS item_category,
                MAX(COALESCE(p.uom, r.uom)) AS uom,
                SUM(p.total_qty) AS total_qty,
                SUM(p.issued_qty) AS issued_qty,
                SUM(p.alloc_qty) AS alloc_qty
           FROM ${invs}.pr_rm_item p
           JOIN ${invs}.rm_item_ref r ON r.id = p.rm_item_ref_id
          WHERE p.is_active = 1 AND r.item_code IS NOT NULL AND r.item_code <> ''
          GROUP BY r.item_code`,
      );
      result.sourceRows.stockItems = stockRows.length;
      await this.syncMaterials(tenantId, stockRows, result);

      result.notes.push(
        'Production output (PTS) is not synced yet: completed quantities stay 0 except closed orders, and overdue orders are not marked Delayed (set XPPAREL_OVERDUE_AS_DELAYED=true to do that).',
      );
      result.ok = true;
    } catch (err: any) {
      result.error = err?.message || 'Sync failed';
      this.logger.warn(`Xpparel sync failed: ${result.error}`);
    } finally {
      await conn?.end().catch(() => undefined);
      this.running = false;
      result.durationMs = Date.now() - started;
      this.last = result;
    }
    return result;
  }

  private async syncOrders(tenantId: string, rows: any[], result: XpparelSyncResult) {
    const today = new Date().toISOString().slice(0, 10);
    // Without production output (PTS) we cannot tell whether an overdue order already shipped, so
    // marking overdue orders as DELAYED is opt-in. Most historical orders would otherwise show as late.
    const overdueAsDelayed = this.config.get<string>('XPPAREL_OVERDUE_AS_DELAYED') === 'true';

    // Styles first: production_orders.styleId is required.
    const styleInfo = new Map<string, { name: string; buyer: string }>();
    for (const r of rows) {
      const code = String(r.style_code ?? '').trim();
      if (!code || styleInfo.has(code)) continue;
      styleInfo.set(code, {
        name: String(r.style_name ?? '').trim() || code,
        buyer: String(r.customer_name ?? '').trim() || 'Unknown',
      });
    }
    const styles = await this.styleRepo.find({ where: { tenantId } });
    const styleByCode = new Map(styles.map((s) => [s.styleCode, s]));
    const newStyles: GarmentStyle[] = [];
    for (const [code, info] of styleInfo) {
      // Existing styles are left untouched: SMV and price are maintained in FactoryMind.
      if (styleByCode.has(code)) continue;
      newStyles.push(
        this.styleRepo.create({
          tenantId,
          styleCode: code,
          name: info.name.slice(0, 180),
          category: 'Apparel',
          buyer: info.buyer.slice(0, 120),
          isDemo: false,
        }),
      );
    }
    if (newStyles.length) {
      const saved = await this.styleRepo.save(newStyles, { chunk: 200 });
      saved.forEach((s) => styleByCode.set(s.styleCode, s));
      result.styles.created = saved.length;
    }

    const existing = await this.orderRepo.find({ where: { tenantId } });
    const byNumber = new Map(existing.map((o) => [o.orderNumber, o]));
    const toSave: ProductionOrder[] = [];
    let skippedNoStyle = 0;

    for (const r of rows) {
      const orderNumber = String(r.mo_number).trim().slice(0, 64);
      const style = styleByCode.get(String(r.style_code ?? '').trim());
      if (!style) {
        skippedNoStyle++;
        continue;
      }
      const rawStart = parseXpparelDate(r.mo_creation_date) || parseXpparelDate(r.uploaded_date) || today;
      const dueDate = parseXpparelDate(r.ex_factory_date) || addDays(rawStart, 30);
      const startDate = rawStart > dueDate ? dueDate : rawStart;
      const unitCode = String(r.unit_code ?? '').trim().slice(0, 32) || null;
      const plannedQty = Math.max(0, Math.round(Number(r.quantity) || 0));
      const cancelled = String(r.order_status ?? '').toUpperCase() === 'CANCEL';
      const closed = !!parseXpparelDate(r.mo_closed_date);
      const buyer = (String(r.customer_name ?? '').trim() || style.buyer || 'Unknown').slice(0, 120);

      const current = byNumber.get(orderNumber);
      let status: OrderStatus;
      let delayReason: string | null = null;
      if (cancelled) {
        status = 'ON_HOLD';
        delayReason = 'Cancelled in Xpparel (order status CANCEL)';
      } else if (closed) {
        status = 'COMPLETED';
      } else if (overdueAsDelayed && dueDate < today) {
        status = 'DELAYED';
        delayReason = 'Past ex-factory date (synced from Xpparel)';
      } else if (current && IN_PROGRESS.includes(current.status)) {
        status = current.status;
      } else {
        // Xpparel mo_progress_status: 0 = OPEN, 1 = IN_PROGRESS (exact stage is unknown without PTS data).
        status = Number(r.mo_progress_status) === 1 ? 'CUTTING' : 'PLANNED';
      }

      if (current) {
        current.buyer = buyer;
        current.unitCode = unitCode;
        current.styleId = style.id;
        current.plannedQty = plannedQty;
        current.startDate = startDate;
        current.dueDate = dueDate;
        current.status = status;
        current.delayReason = delayReason;
        if (closed) current.completedQty = plannedQty;
        toSave.push(current);
        result.orders.updated++;
      } else {
        toSave.push(
          this.orderRepo.create({
            tenantId,
            orderNumber,
            buyer,
            styleId: style.id,
            lineId: null,
            unitCode,
            plannedQty,
            completedQty: closed ? plannedQty : 0,
            defectQty: 0,
            reworkQty: 0,
            startDate,
            dueDate,
            status,
            priority: 'MEDIUM',
            currentStage: 'CUTTING',
            efficiencyPct: 0,
            delayReason,
            isDemo: false,
          }),
        );
        result.orders.created++;
      }
    }
    if (toSave.length) await this.orderRepo.save(toSave, { chunk: 200 });
    if (skippedNoStyle) result.notes.push(`${skippedNoStyle} order(s) skipped: no style code in Xpparel mo_info.`);
  }

  private async syncMaterials(tenantId: string, rows: any[], result: XpparelSyncResult) {
    const existing = await this.materialRepo.find({ where: { tenantId } });
    const bySku = new Map(existing.map((m) => [m.sku, m]));
    const toSave: RawMaterial[] = [];

    for (const r of rows) {
      const sku = String(r.item_code).trim().slice(0, 64);
      const total = Number(r.total_qty) || 0;
      const issued = Number(r.issued_qty) || 0;
      const onHand = Math.max(0, total - issued);
      const reserved = Math.max(0, Number(r.alloc_qty) || 0);
      const name = (String(r.item_desc ?? '').trim() || sku).slice(0, 180);
      const unit = (String(r.uom ?? '').trim() || 'pcs').slice(0, 20);

      const current = bySku.get(sku);
      if (current) {
        // Only stock figures come from Xpparel; thresholds, cost and supplier stay as maintained in FactoryMind.
        current.currentStock = onHand;
        current.reservedStock = reserved;
        current.lastMovementDate = new Date();
        toSave.push(current);
        result.materials.updated++;
      } else {
        toSave.push(
          this.materialRepo.create({
            tenantId,
            sku,
            name,
            category: mapMaterialCategory(r.item_category),
            unit,
            currentStock: onHand,
            reservedStock: reserved,
            reorderLevel: 0,
            safetyStock: 0,
            unitCost: 0,
            supplierName: 'Xpparel',
            leadTimeDays: 7,
            lastMovementDate: new Date(),
            monthlyAvgConsumption: 0,
            isDemo: false,
          }),
        );
        result.materials.created++;
      }
    }
    if (toSave.length) await this.materialRepo.save(toSave, { chunk: 200 });
  }
}
