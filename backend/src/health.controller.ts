import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return {
      status: 'ok',
      service: 'FactoryMind AI API',
      dbType: process.env.DB_TYPE || 'mysql',
      redisEnabled: process.env.REDIS_ENABLED === 'true',
      timestamp: new Date().toISOString(),
    };
  }
}
