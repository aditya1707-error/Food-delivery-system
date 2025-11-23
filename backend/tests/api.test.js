const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db');

describe('API Endpoints', () => {
    afterAll(async () => {
        await db.end();
    });

    it('GET /api/health should return 200', async () => {
        const res = await request(app).get('/api/health');
        expect(res.statusCode).toEqual(200);
        expect(res.body).toHaveProperty('status', 'ok');
    });

    it('GET /api/restaurants should return a list', async () => {
        const res = await request(app).get('/api/restaurants');
        expect(res.statusCode).toEqual(200);
        expect(Array.isArray(res.body)).toBe(true);
    });
});
