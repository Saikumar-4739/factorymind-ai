import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import * as fs from 'fs';
import * as path from 'path';

describe('FactoryMind AI End-to-End Verification', () => {
  let app: INestApplication;
  let ownerToken: string;
  let supervisorToken: string;

  beforeAll(async () => {
    const testDb = path.resolve('./data/test-factorymind.sqlite');
    if (fs.existsSync(testDb)) fs.unlinkSync(testDb);
    process.env.DB_TYPE = 'sqljs';
    process.env.DB_SQLITE_PATH = testDb;
    process.env.REDIS_ENABLED = 'false';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  }, 30000);

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
  });

  it('POST /api/auth/login authenticates demo Owner and Supervisor', async () => {
    const ownerRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'owner@factorymind.ai', password: 'FactoryMind@2026' })
      .expect(201);
    expect(ownerRes.body.accessToken).toBeDefined();
    expect(ownerRes.body.user.role).toBe('OWNER');
    ownerToken = ownerRes.body.accessToken;

    const supRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'supervisor@factorymind.ai', password: 'FactoryMind@2026' })
      .expect(201);
    supervisorToken = supRes.body.accessToken;
  });

  it('Enforces RBAC: Supervisor cannot access /api/users or update AI config', async () => {
    await request(app.getHttpServer())
      .get('/api/users')
      .set('Authorization', `Bearer ${supervisorToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch('/api/ai/config')
      .set('Authorization', `Bearer ${supervisorToken}`)
      .send({ temperature: 0.5 })
      .expect(403);
  });

  it('GET /api/intelligence/dashboard returns real KPIs and AI insights', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/intelligence/dashboard')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(res.body.kpis.totalOrders).toBeGreaterThanOrEqual(10);
    expect(res.body.kpis.delayedOrders).toBeGreaterThanOrEqual(2);
    expect(res.body.isDemoData).toBe(true);
  });

  it('GET /api/inventory/shortages computes BOM explosion net deficits', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/inventory/shortages')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(res.body.shortageCount).toBeGreaterThanOrEqual(3);
    const zipper = res.body.shortages.find((s: any) => s.sku === 'ZIP-YKK-5IN');
    expect(zipper).toBeDefined();
    expect(zipper.netShortage).toBeGreaterThan(0);
  });

  it('POST /api/ai/chat queries ERP tools without hallucinating & distinguishes predictions', async () => {
    const delayedRes = await request(app.getHttpServer())
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ message: 'Which production orders are delayed?' })
      .expect(201);
    expect(delayedRes.body.reply).toContain('PO-2026-1043');
    expect(delayedRes.body.toolCalls.length).toBeGreaterThan(0);

    const riskRes = await request(app.getHttpServer())
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ message: 'Which orders are at risk of missing delivery dates?' })
      .expect(201);
    expect(riskRes.body.reply).toContain('PREDICTION');
  });

  it('POST /api/ai/voice processes voice command and returns spokenText', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/ai/voice')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ transcript: "What is today's production status?" })
      .expect(201);
    expect(res.body.spokenText).toBeDefined();
    expect(res.body.reply).toContain('Production');
  });

  it('POST /api/reports/generate queues and completes an AI report', async () => {
    const genRes = await request(app.getHttpServer())
      .post('/api/reports/generate')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ reportType: 'MATERIAL_SHORTAGE' })
      .expect(201);
    expect(genRes.body.id).toBeDefined();

    await new Promise((r) => setTimeout(r, 500));
    const getRes = await request(app.getHttpServer())
      .get(`/api/reports/${genRes.body.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(getRes.body.status).toBe('COMPLETED');
  });
});
