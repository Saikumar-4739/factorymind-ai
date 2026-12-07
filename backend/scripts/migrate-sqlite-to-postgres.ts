/**
 * Copies all rows from the local sqljs file into the Postgres database in DATABASE_URL.
 * Usage: DATABASE_URL="postgres://..." npm run migrate:sqlite-to-postgres
 */
import 'reflect-metadata';
import * as path from 'path';
import { DataSource } from 'typeorm';
import { ALL_ENTITIES } from '../src/database/database.module';

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Set DATABASE_URL to the target Postgres connection string');

  const source = new DataSource({
    type: 'sqljs',
    location: path.resolve(process.env.DB_SQLITE_PATH || './data/factorymind.sqlite'),
    autoSave: false,
    entities: ALL_ENTITIES,
    synchronize: false,
  });
  const target = new DataSource({
    type: 'postgres',
    url,
    ssl: { rejectUnauthorized: false },
    entities: ALL_ENTITIES,
    synchronize: true,
  });
  await source.initialize();
  await target.initialize();

  // ALL_ENTITIES is ordered parents-first, so foreign keys are satisfied.
  for (const entity of ALL_ENTITIES) {
    const meta = target.getMetadata(entity);
    const table = meta.tableName;
    const rows: any[] = await source.query(`SELECT * FROM "${table}"`);
    // Raw rows hold simple-json columns as JSON text; TypeORM would stringify
    // them again on insert, so parse them back to values first.
    const jsonCols = meta.columns.filter((c) => c.type === 'simple-json').map((c) => c.databaseName);
    for (const row of rows) {
      for (const col of jsonCols) {
        if (typeof row[col] === 'string') {
          try {
            row[col] = JSON.parse(row[col]);
          } catch {
            // leave non-JSON text as-is
          }
        }
      }
    }
    if (!rows.length) {
      console.log(`${table}: 0 rows`);
      continue;
    }
    await target.createQueryBuilder().insert().into(table).values(rows).orIgnore().execute();
    console.log(`${table}: ${rows.length} rows`);
  }
  await source.destroy();
  await target.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
