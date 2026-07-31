// src/workers/reportWorker.ts
// ============================================
// REPORT WORKER — Processes report generation jobs
// ============================================

import { Worker, Job } from 'bullmq';
import { redisConnection } from '../db/redis';
 import { db } from '../db/connection';

import { reports } from '../db/schema';

const reportWorker = new Worker(
  'report',  // ← Matches: new Queue('report')

  async (job: Job) => {
    console.log(`🔄 Report worker processing job ${job.id}: ${job.name}`);

    switch (job.name) {
      case 'generate-report':
        return await handleGenerateReport(job.data);
      default:
        throw new Error(`Unknown job: ${job.name}`);
    }
  },
  {
    connection: redisConnection,
    concurrency: 2,  // Reports are CPU-heavy, so limit concurrency
  }
);

async function handleGenerateReport(data: any) {
  const { type } = data;  // 'daily', 'weekly', 'monthly'

  console.log(`📊 GENERATING ${type.toUpperCase()} REPORT...`);

  // Simulate heavy processing (fetching data, calculating, creating PDF)
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Save report to database
  const [report] = await db.insert(reports).values({
    type,
    status: 'completed',
    fileUrl: `https://storage.com/reports/${type}_${Date.now()}.pdf`,
  }).returning();

  console.log(`📊 Report generated: ${report.fileUrl}`);

  return {
    generated: true,
    reportId: report.id,
    fileUrl: report.fileUrl,
  };
}

reportWorker.on('completed', (job, result) => {
  console.log(`✅ Report job ${job.id} completed:`, result);
});

reportWorker.on('failed', (job, err) => {
  console.error(`❌ Report job ${job?.id} failed:`, err.message);
});

export { reportWorker };