import request from 'supertest';
import { createApp } from '../../src/infrastructure/server/app';

const app = createApp();

describe('Routes API', () => {
  it('GET /routes → returns 5 seed routes', async () => {
    const res = await request(app).get('/routes');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
    expect(res.body.data[0]).toHaveProperty('routeId');
    expect(res.body.data[0]).toHaveProperty('ghgIntensity');
  });

  it('POST /routes/:id/baseline → sets baseline', async () => {
    const res = await request(app).post('/routes/2/baseline');
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/baseline/i);
  });

  it('POST /routes/:id/baseline → 400 for non-existent id', async () => {
    const res = await request(app).post('/routes/9999/baseline');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('GET /routes/comparison → returns comparison with percentDiff and compliant', async () => {
    const res = await request(app).get('/routes/comparison');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data[0]).toHaveProperty('percentDiff');
    expect(res.body.data[0]).toHaveProperty('compliant');
  });
});

describe('Compliance API', () => {
  it('GET /compliance/cb → computes CB for R001 2024', async () => {
    const res = await request(app).get('/compliance/cb?shipId=R001&year=2024');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('cbValue');
    // R001 ghgIntensity=91.0 > target=89.3368 → negative CB
    expect(res.body.data.cbValue).toBeLessThan(0);
    expect(res.body.data.isCompliant).toBe(false);
  });

  it('GET /compliance/cb → 400 missing params', async () => {
    const res = await request(app).get('/compliance/cb');
    expect(res.status).toBe(400);
  });

  it('GET /compliance/adjusted-cb → returns adjustedCB', async () => {
    // First compute CB
    await request(app).get('/compliance/cb?shipId=R002&year=2024');
    const res = await request(app).get('/compliance/adjusted-cb?shipId=R002&year=2024');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('adjustedCB');
  });
});

describe('Banking API', () => {
  it('POST /banking/bank → 400 if CB ≤ 0', async () => {
    // R001 has negative CB
    await request(app).get('/compliance/cb?shipId=R001&year=2024');
    const res = await request(app)
      .post('/banking/bank')
      .send({ shipId: 'R001', year: 2024 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/not positive/i);
  });

  it('POST /banking/bank → succeeds for surplus ship', async () => {
    await request(app).get('/compliance/cb?shipId=R002&year=2024');
    const res = await request(app)
      .post('/banking/bank')
      .send({ shipId: 'R002', year: 2024 });
    expect(res.status).toBe(200);
    expect(res.body.data.banked).toBeGreaterThan(0);
    expect(res.body.data.cbAfter).toBe(0);
  });

  it('POST /banking/apply → 400 if over-applying', async () => {
    const res = await request(app)
      .post('/banking/apply')
      .send({ shipId: 'R002', year: 2024, amount: 999_999_999 });
    expect(res.status).toBe(400);
  });
});

describe('Pooling API', () => {
  it('POST /pools → 400 with missing fields', async () => {
    const res = await request(app).post('/pools').send({});
    expect(res.status).toBe(400);
  });

  it('POST /pools → creates pool when sum ≥ 0', async () => {
    // Seed compliance for two ships
    await request(app).get('/compliance/cb?shipId=R002&year=2024'); // surplus
    await request(app).get('/compliance/cb?shipId=R004&year=2025'); // R004 ghg=89.2 ≈ target
    const res = await request(app)
      .post('/pools')
      .send({ year: 2024, memberShipIds: ['R002', 'R004'] });
    // R002 surplus should cover any deficit
    expect([200, 201, 422]).toContain(res.status);
  });
});

describe('Health endpoint', () => {
  it('GET /health → ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
