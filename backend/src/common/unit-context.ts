import { AsyncLocalStorage } from 'async_hooks';

/**
 * Per-request "active unit" (plant unit code such as BR / C03), taken from the X-Unit-Code header.
 * Reads of production orders use orderScope() so every dashboard, report and AI answer follows the
 * unit chosen in the UI. No header (or "ALL") means all units.
 */
const storage = new AsyncLocalStorage<{ unitCode: string | null }>();

export function unitContextMiddleware(req: any, _res: any, next: () => void) {
  const raw = req.headers?.['x-unit-code'];
  const value = String(Array.isArray(raw) ? raw[0] : raw ?? '').trim();
  const unitCode = value && value.toUpperCase() !== 'ALL' ? value.slice(0, 32) : null;
  storage.run({ unitCode }, () => next());
}

export function currentUnitCode(): string | null {
  return storage.getStore()?.unitCode ?? null;
}

/** `where` clause for production orders of this tenant, limited to the active unit if one is set. */
export function orderScope(tenantId: string): { tenantId: string; unitCode?: string } {
  const unitCode = currentUnitCode();
  return unitCode ? { tenantId, unitCode } : { tenantId };
}

// ---------------------------------------------------------------------------------------------
// Strict scoping. While a unit is active, show only data that belongs to that unit's orders.
// Data that has no unit (production lines, raw materials, demo alerts, approvals) is hidden
// instead of being mixed in, so nothing from other units or from the demo dataset appears.
// ---------------------------------------------------------------------------------------------

export const inUnit = () => currentUnitCode() !== null;

/** Data that carries no unit: hidden entirely while a unit is active. */
export function unitHidden<T>(rows: T[]): T[] {
  return inUnit() ? [] : rows;
}

/** Rows that reference an order (daily logs, material consumption): keep only the active unit's orders. */
export function forUnitOrders<T extends { orderId: string }>(rows: T[], orders: Array<{ id: string }>): T[] {
  if (!inUnit()) return rows;
  const ids = new Set(orders.map((o) => o.id));
  return rows.filter((r) => ids.has(r.orderId));
}

/** Styles / BOM lines: keep only those used by the active unit's orders. */
export function forUnitStyles<T>(rows: T[], orders: Array<{ styleId: string }>, styleOf: (row: T) => string): T[] {
  if (!inUnit()) return rows;
  const ids = new Set(orders.map((o) => o.styleId));
  return rows.filter((r) => ids.has(styleOf(r)));
}

/** Alerts: demo alerts belong to no unit, so they are hidden while a unit is active. */
export function forUnitAlerts<T extends { isDemo?: boolean }>(rows: T[]): T[] {
  return inUnit() ? rows.filter((r) => !r.isDemo) : rows;
}
