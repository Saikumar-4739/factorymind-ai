import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as mysql from 'mysql2/promise';
import { getXpparelConn } from './xpparel-config';
import { XpparelSyncService } from './xpparel-sync.service';

export interface XpparelDbSummary {
  name: string;
  tables: number;
  tablesWithRows: number;
  totalRows: number;
  topTables: Array<{ name: string; rows: number }>;
}

@Injectable()
export class XpparelService {
  constructor(
    private readonly config: ConfigService,
    private readonly sync: XpparelSyncService,
  ) {}

  /**
   * Read-only check of the local Xpparel databases (schemas whose name starts
   * with XPPAREL_DB_PREFIX, default "xpparel"). Uses XPPAREL_DB_* if set,
   * otherwise the same MySQL server FactoryMind itself uses (DB_*).
   */
  async status() {
    const { host, port, user, password, prefix } = getXpparelConn(this.config);
    const base = { host, port, user, prefix };

    let conn: mysql.Connection | undefined;
    try {
      conn = await mysql.createConnection({ host, port, user, password, connectTimeout: 8000 });
      const [schemas] = await conn.query<any[]>(
        'SELECT schema_name AS name FROM information_schema.schemata WHERE schema_name LIKE ? ORDER BY schema_name',
        [`${prefix}%`],
      );

      const databases: XpparelDbSummary[] = [];
      for (const s of schemas) {
        const [tbls] = await conn.query<any[]>(
          "SELECT table_name AS name FROM information_schema.tables WHERE table_schema = ? AND table_type = 'BASE TABLE'",
          [s.name],
        );
        const counts: Array<{ name: string; rows: number }> = [];
        for (const t of tbls) {
          const [r] = await conn.query<any[]>(
            `SELECT COUNT(*) AS c FROM ${conn.escapeId(s.name)}.${conn.escapeId(t.name)}`,
          );
          counts.push({ name: t.name, rows: Number(r[0].c) });
        }
        const withRows = counts.filter((c) => c.rows > 0).sort((a, b) => b.rows - a.rows);
        databases.push({
          name: s.name,
          tables: counts.length,
          tablesWithRows: withRows.length,
          totalRows: withRows.reduce((sum, c) => sum + c.rows, 0),
          topTables: withRows.slice(0, 10),
        });
      }

      return {
        ...base,
        connected: true,
        error: null,
        databases,
        totalRows: databases.reduce((sum, d) => sum + d.totalRows, 0),
        checkedAt: new Date().toISOString(),
        lastSync: this.sync.getLastResult(),
      };
    } catch (err: any) {
      return {
        ...base,
        connected: false,
        error: err?.message || 'Could not connect to MySQL',
        databases: [] as XpparelDbSummary[],
        totalRows: 0,
        checkedAt: new Date().toISOString(),
        lastSync: this.sync.getLastResult(),
      };
    } finally {
      await conn?.end().catch(() => undefined);
    }
  }
}
