import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Mock cloud storage service so tests verify upload/delete flows without live credentials
vi.mock('../src/services/storageService.js', () => ({
  uploadAttachment: vi.fn(async (_buffer, { originalName }) => ({
    url: `https://res.cloudinary.com/demo/image/upload/opspulse/${originalName}`,
    publicId: `opspulse/incidents/${originalName}`,
    resourceType: 'image',
  })),
  deleteAttachment: vi.fn(async () => undefined),
}));

import app from '../src/app.js';
import { Service } from '../src/models/Service.js';
import { Incident } from '../src/models/Incident.js';
import { uploadAttachment, deleteAttachment } from '../src/services/storageService.js';

let mongoServer;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([Incident.deleteMany({}), Service.deleteMany({})]);
  vi.clearAllMocks();
});

describe('OpsPulse API', () => {
  it('GET /api/health returns healthy status and DB state', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.database).toBe('connected');
  });

  it('creates, lists, and updates services with validation', async () => {
    const badRes = await request(app).post('/api/services').send({ name: 'A' });
    expect(badRes.status).toBe(400);
    expect(badRes.body.success).toBe(false);

    const createRes = await request(app).post('/api/services').send({
      name: 'Auth Gateway',
      environment: 'production',
      owner: 'Identity Team',
      status: 'operational',
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.name).toBe('Auth Gateway');

    // Duplicate name + environment should return 409
    const dupRes = await request(app).post('/api/services').send({
      name: 'Auth Gateway',
      environment: 'production',
      owner: 'Identity Team',
    });
    expect(dupRes.status).toBe(409);
  });

  it('creates incident, updates service status, posts timeline update, and resolves', async () => {
    const service = await Service.create({
      name: 'Billing Engine',
      environment: 'production',
      owner: 'Payments',
      status: 'operational',
    });

    const incRes = await request(app).post('/api/incidents').send({
      title: '502 errors on checkout',
      description: 'Upstream payment gateway timing out.',
      service: String(service._id),
      severity: 'critical',
      reportedBy: 'Suraj',
    });
    expect(incRes.status).toBe(201);
    expect(incRes.body.data.status).toBe('investigating');

    const updatedSvc = await Service.findById(service._id);
    expect(updatedSvc.status).toBe('outage');

    // Prevent deleting service while open incident exists
    const delSvcRes = await request(app).delete(`/api/services/${service._id}`);
    expect(delSvcRes.status).toBe(409);

    // Resolve incident
    const resolveRes = await request(app)
      .post(`/api/incidents/${incRes.body.data._id}/updates`)
      .send({
        status: 'resolved',
        message: 'Failover completed and error rate back to 0%.',
        author: 'Suraj',
      });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.status).toBe('resolved');
    expect(resolveRes.body.data.resolvedAt).toBeTruthy();

    const restoredSvc = await Service.findById(service._id);
    expect(restoredSvc.status).toBe('operational');
  });

  it('uploads and deletes cloud storage attachments on an incident', async () => {
    const service = await Service.create({
      name: 'Container Registry',
      environment: 'production',
      owner: 'Infra',
    });

    const incident = await Incident.create({
      title: 'Registry slow pull',
      description: 'Cache miss spike.',
      service: service._id,
      severity: 'high',
      reportedBy: 'Suraj',
    });

    // Reject unsupported file type
    const badFileRes = await request(app)
      .post(`/api/incidents/${incident._id}/attachments`)
      .attach('file', Buffer.from('binary'), {
        filename: 'script.exe',
        contentType: 'application/x-msdownload',
      });
    expect(badFileRes.status).toBe(400);

    // Upload valid PNG attachment
    const uploadRes = await request(app)
      .post(`/api/incidents/${incident._id}/attachments`)
      .attach('file', Buffer.from('fake-png-bytes'), {
        filename: 'error-trace.png',
        contentType: 'image/png',
      });
    expect(uploadRes.status).toBe(201);
    expect(uploadAttachment).toHaveBeenCalledTimes(1);
    expect(uploadRes.body.data.attachments).toHaveLength(1);

    const attachmentId = uploadRes.body.data.attachments[0]._id;
    const delAttRes = await request(app).delete(
      `/api/incidents/${incident._id}/attachments/${attachmentId}`
    );
    expect(delAttRes.status).toBe(200);
    expect(deleteAttachment).toHaveBeenCalledTimes(1);
    expect(delAttRes.body.data.attachments).toHaveLength(0);
  });

  it('rejects oversized (>5 MB) and missing attachment uploads', async () => {
    const service = await Service.create({
      name: 'Edge Test Service',
      environment: 'production',
      owner: 'Infra',
    });

    const incident = await Incident.create({
      title: 'Upload limit check',
      description: 'Testing multer size limit and missing file guard.',
      service: service._id,
      severity: 'low',
      reportedBy: 'Suraj',
    });

    const noFileRes = await request(app)
      .post(`/api/incidents/${incident._id}/attachments`)
      .send();
    expect(noFileRes.status).toBe(400);
    expect(noFileRes.body.message).toMatch(/No file provided/);

    const bigRes = await request(app)
      .post(`/api/incidents/${incident._id}/attachments`)
      .attach('file', Buffer.alloc(5 * 1024 * 1024 + 1), {
        filename: 'too-big.png',
        contentType: 'image/png',
      });
    expect(bigRes.status).toBe(400);
    expect(bigRes.body.message).toMatch(/5 MB limit/);
    expect(uploadAttachment).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid ObjectId and 404 for unknown routes', async () => {
    const badId = await request(app).get('/api/incidents/not-an-id');
    expect(badId.status).toBe(400);

    const missing = await request(app).get('/api/unknown-endpoint');
    expect(missing.status).toBe(404);
  });
});
