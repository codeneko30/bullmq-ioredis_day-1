// src/jobs/emailQueue.ts
// ============================================
// EMAIL QUEUE — Stores all email-related jobs
// ============================================

import { Queue } from 'bullmq';
import { redisConnection } from '../db/redis';

// ============================================
// STEP 1: CREATE THE QUEUE
// ============================================
// 
// new Queue('name', options)
// 'name' = Unique identifier for this queue (must match worker!)
// options.connection = Redis connection for BullMQ
// options.defaultJobOptions = Default settings for ALL jobs in this queue

export const emailQueue = new Queue('email', {
  connection: redisConnection,

  // These options apply to EVERY job added to this queue
  defaultJobOptions: {
    // How many times to retry if job fails
    attempts: 3,

    // How long to wait between retries
    backoff: {
      type: 'exponential',  // 1s, 2s, 4s (doubles each time)
      delay: 1000,          // Start with 1 second
    },

    // Keep last 100 completed jobs in Redis (cleanup memory)
    removeOnComplete: { count: 100 },

    // Keep last 500 failed jobs for debugging
    removeOnFail: { count: 500 },
  },
});

// ============================================
// STEP 2: HELPER FUNCTIONS TO ADD JOBS
// ============================================
// 
// Instead of calling queue.add() everywhere in our routes,
// we create helper functions. This keeps our code clean!

/**
 * Add a "welcome email" job to the queue
 * 
 * @param userId - ID of the user to email
 * @param email - User's email address
 * @param name - User's name (optional)
 * 
 * Usage in route: await addWelcomeEmailJob(1, 'user@test.com', 'John')
 */
export async function addWelcomeEmailJob(userId: number, email: string, name?: string) {
  return emailQueue.add('welcome', {
    // This 'data' object is what the worker receives
    userId,
    email,
    name,
  }, {
    // Job-specific options (override defaultJobOptions)
    priority: 1,  // Lower number = higher priority (1 = urgent)
  });
}

/**
 * Add an "order confirmation" job to the queue
 * 
 * @param userId - Who placed the order
 * @param orderId - The order ID
 * @param total - Order total amount
 */


// export async function addOrderConfirmationJob(userId: number, orderId: number, total: number) {
//   return emailQueue.add('order-confirmation', {
//     userId,
//     orderId,
//     total,
//   });
//   // No priority = normal priority (default)
// }

export async function addOrderConfirmationJob(userId: number, orderId: number, total: number) {




  console.log("📦 Adding order-confirmation job...");

  await emailQueue.add("order-confirmation", {
    userId,
    orderId,
    total,
  },

    {
      delay: 2 * 60 * 1000, // 2 minutes
    }

  );

  
}




/**
 * Add a "password reset" job — HIGHEST priority
 * User is locked out, so this is urgent!
 */
export async function addPasswordResetJob(userId: number, email: string, resetToken: string) {
  return emailQueue.add('password-reset', {
    userId,
    email,
    resetToken,
  }, {
    priority: 1,  // Same as welcome — both are urgent
    delay: 3 * 60 * 1000, // 3 minutes
  }

);
}

/**
 * Add a "follow-up" job that runs AFTER a delay
 * 
 * @param userId - User to email
 * @param email - Email address
 * @param delayMs - How long to wait before sending (milliseconds)
 * 
 * Example: delay 24 hours = 24 * 60 * 60 * 1000 = 86,400,000 ms
 */
export async function addFollowUpEmailJob(userId: number, email: string, delayMs: number = 24 * 60 * 60 * 1000) {
  return emailQueue.add('follow-up', {
    userId,
    email,
  }, {
    delay: delayMs,  // Job will wait this long before being processed
  });
}

/**
 * Add a "daily digest" job with a UNIQUE job ID
 * 
 * jobId prevents duplicate jobs. If you try to add a job
 * with the same jobId, BullMQ will ignore it!
 * 
 * This is useful for "daily digest per user" — 
 * you don't want to send the same user 5 daily digests!
 */
export async function addDailyDigestJob(userId: number, email: string) {
  const today = new Date().toISOString().split('T')[0]; // "2026-07-20"

  return emailQueue.add('daily-digest', {
    userId,
    email,
    date: today,
  }, {
    jobId: `daily-digest:${userId}:${today}`,  // Unique per user per day
     delay: 2 * 60 * 1000, // 2 minutes
   
  }
);
}

/**
 * Add a job that REPEATS on a schedule (like cron)
 * 
 * This creates a recurring job that runs automatically!
 * Pattern uses cron syntax: 'second minute hour day month weekday'
 * 
 * Examples:
 *   '0 9 * * 1' = Every Monday at 9:00 AM
 *   '0 0 * * *' = Every day at midnight
 
 */

// production grade 

// export async function addWeeklyReportJob(userId: number, email: string) {
//   return emailQueue.add('weekly-report', {
//     userId,
//     email,
//   }, {
//     repeat: {
//       pattern: '0 9 * * 1',  // Every Monday at 9:00 AM
//       tz: 'Asia/Dhaka',      // Timezone
//     },
//   });
// }






// just testing grade

export async function addWeeklyReportJob(userId: number, email: string) {
  return emailQueue.add(
    "weekly-report",
    {
      userId,
      email,
    },
    {
      repeat: {
        pattern: "*/2 * * * *", // Every 2 minutes
      },
      jobId: `weekly-report:${userId}`, // Prevent duplicate schedules
    }
  );
}