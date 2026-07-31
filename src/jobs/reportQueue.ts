// src/jobs/reportQueue.ts
// ============================================
// REPORT QUEUE — For generating reports in background
// ============================================

import { Queue } from 'bullmq';
import { redisConnection } from '../db/redis';

export const reportQueue = new Queue('report', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: { count: 50 },
    removeOnFail: { count: 100 },
  },
});

/**
 * Add a "generate report" job
 * Reports take time (fetch data, process, create PDF), 
 * so we do this in background!
 */

// production grade

// export async function addGenerateReportJob(type: 'daily' | 'weekly' | 'monthly') {
//   return reportQueue.add('generate-report', { type });
// }

// just testing grade
export async function addGenerateReportJob(
  type: "daily" | "weekly" | "monthly"
) {
  return reportQueue.add(
    "generate-report",
    { type },
    {
      delay: 2 * 60 * 1000, // 2 minutes
    }
  );
}



/**
 * Add a recurring report job
 * Runs every day at 2 AM
 */
export async function addDailyReportSchedule() {
  return reportQueue.add('generate-report', { type: 'daily' }, {
    repeat: {
      pattern: '0 2 * * *',  // Every day at 2:00 AM
    },
    jobId: 'daily-report-schedule',  // Prevent duplicate schedules
  });
}