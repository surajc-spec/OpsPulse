import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';

const seedData = async () => {
  await connectDB(env.mongoUri);
  console.log('Connected to MongoDB for seeding...');

  await Promise.all([Incident.deleteMany({}), Service.deleteMany({})]);

  const services = await Service.insertMany([
    {
      name: 'Auth Gateway',
      environment: 'production',
      owner: 'Identity Team',
      status: 'degraded',
      description: 'OAuth2 & JWT token issuance gateway',
    },
    {
      name: 'Billing Engine',
      environment: 'production',
      owner: 'Payments Squad',
      status: 'operational',
      description: 'Subscription invoicing and webhook processor',
    },
    {
      name: 'Container Registry',
      environment: 'production',
      owner: 'Platform Infra',
      status: 'outage',
      description: 'Internal OCI image registry and pull-through cache',
    },
    {
      name: 'Analytics Pipeline',
      environment: 'staging',
      owner: 'Data Engineering',
      status: 'operational',
      description: 'ClickHouse ingestion and aggregation workers',
    },
  ]);

  const [authSvc, billingSvc, registrySvc, analyticsSvc] = services;

  await Incident.insertMany([
    {
      title: 'Elevated 503 errors during image pull',
      description: 'CI/CD runners in ap-south-1 are receiving 503 Service Unavailable from the registry cache.',
      service: registrySvc._id,
      severity: 'critical',
      status: 'investigating',
      reportedBy: 'Suraj Chougule',
      updates: [
        {
          status: 'investigating',
          message: 'Incident opened after Prometheus alert triggered on 5xx rate > 15%.',
          author: 'Suraj Chougule',
        },
        {
          status: 'investigating',
          message: 'Checking upstream S3 bucket throughput and Redis metadata lock.',
          author: 'Platform Infra',
        },
      ],
    },
    {
      title: 'Increased p99 latency on JWT refresh endpoint',
      description: 'Token refresh latency spiked from 45ms to 620ms following key rotation.',
      service: authSvc._id,
      severity: 'high',
      status: 'monitoring',
      reportedBy: 'Aarav Patel',
      updates: [
        {
          status: 'investigating',
          message: 'Investigating JWKS cache miss storm on edge nodes.',
          author: 'Aarav Patel',
        },
        {
          status: 'identified',
          message: 'TTL on public key cache was accidentally set to 5s. Restored to 300s.',
          author: 'Aarav Patel',
        },
        {
          status: 'monitoring',
          message: 'Latency returning to baseline; monitoring for 30 minutes.',
          author: 'Identity Team',
        },
      ],
    },
    {
      title: 'Delayed Stripe webhook retries',
      description: 'Queue consumer lagged by 12 minutes during peak billing batch.',
      service: billingSvc._id,
      severity: 'medium',
      status: 'resolved',
      reportedBy: 'Meera Nair',
      resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 4),
      updates: [
        {
          status: 'investigating',
          message: 'Scaled webhook worker replicas from 2 to 6.',
          author: 'Meera Nair',
        },
        {
          status: 'resolved',
          message: 'Backlog cleared and queue depth back to zero.',
          author: 'Meera Nair',
        },
      ],
    },
    {
      title: 'Staging ingestion worker OOM restart',
      description: 'One staging worker restarted after processing a malformed 40MB batch.',
      service: analyticsSvc._id,
      severity: 'low',
      status: 'resolved',
      reportedBy: 'Suraj Chougule',
      resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
      updates: [
        {
          status: 'resolved',
          message: 'Added batch size guard of 10MB and re-queued failed events.',
          author: 'Data Engineering',
        },
      ],
    },
  ]);

  console.log(`Seeded ${services.length} services and 4 incidents.`);
  await mongoose.disconnect();
};

seedData().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
