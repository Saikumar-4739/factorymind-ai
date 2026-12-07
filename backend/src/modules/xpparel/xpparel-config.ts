import { ConfigService } from '@nestjs/config';

/** Connection settings for the MySQL server that holds the Xpparel databases. */
export function getXpparelConn(config: ConfigService) {
  return {
    host: config.get<string>('XPPAREL_DB_HOST') || config.get<string>('DB_HOST', '127.0.0.1'),
    port: Number(config.get<string>('XPPAREL_DB_PORT') || config.get<string>('DB_PORT', '3306')),
    user: config.get<string>('XPPAREL_DB_USERNAME') || config.get<string>('DB_USERNAME', 'root'),
    password: config.get<string>('XPPAREL_DB_PASSWORD') ?? config.get<string>('DB_PASSWORD', ''),
    prefix: config.get<string>('XPPAREL_DB_PREFIX', 'xpparel'),
    // Database names are "<prefix>-<env>-<service>", e.g. xpparel-qa-oms.
    env: config.get<string>('XPPAREL_DB_ENV', 'qa'),
  };
}

export function xpparelDbName(conn: { prefix: string; env: string }, service: string) {
  return `${conn.prefix}-${conn.env}-${service}`;
}
