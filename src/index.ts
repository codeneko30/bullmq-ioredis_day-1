// src/index.ts
// ============================================
// EXPRESS APP — ALL ROUTES IN SINGLE FILE
// No controller, no auth, no zod, no middleware
// Direct database queries in route handlers
// ============================================

import './workers/emailWorker';
import './workers/reportWorker';


import express from 'express';
import cors from 'cors';

// Database
import { db } from './db/connection';
import { users, orders, reports, notifications } from './db/schema';
import { eq } from 'drizzle-orm';

// Queue helpers — functions to add jobs to queues
import {
  addWelcomeEmailJob,
  addOrderConfirmationJob,
  addPasswordResetJob,
  addFollowUpEmailJob,
  addDailyDigestJob,
  addWeeklyReportJob,
  emailQueue,  // We need the queue object for monitoring
} from './jobs/emailQueue';

import {
  addGenerateReportJob,

  reportQueue,
} from './jobs/reportQueue';

const app = express();
const PORT = 3000;

// Express middleware
app.use(cors());
app.use(express.json());

// ============================================
// HEALTH CHECK
// ============================================

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ============================================
// TOPIC 1: BASIC QUEUE + WORKER + JOB
// ============================================
// Concept: Queue stores jobs, Worker processes them
// This route adds a job to the queue — worker handles it later

// POST /api/users
// Creates a user and adds a "welcome email" job to the queue
app.post('/api/create-users', async (req, res) => {
  try {
    const { email, name } = req.body;

    // 1. Save user to database
    const [user] = await db.insert(users).values({
      email,
      name: name || null,
    }).returning();

    // 2. 🎯 ADD JOB TO QUEUE (Fire & Forget!)
    // This returns immediately (~1ms).
    // The user doesn't wait for the email to be sent!
    await addWelcomeEmailJob(user.id, user.email, user.name || undefined);

    // 3. Respond immediately
    res.status(201).json({
      message: 'User created! Welcome email queued.',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });

  } catch (error: any) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/users
// List all users
app.get('/api/users', async (_req, res) => {
  try {
    const allUsers = await db.select().from(users);
    res.json({ users: allUsers });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// TOPIC 2: JOB OPTIONS — DELAY
// ============================================
// Concept: Schedule a job to run in the future
// Useful for: Follow-up emails, reminders, scheduled notifications

// POST /api/orders
// Creates an order and schedules a follow-up email for later
app.post('/api/create-orders', async (req, res) => {
  try {
    const { userId, items, total } = req.body;

    // 1. Save order to database
    const [order] = await db.insert(orders).values({
      userId,
      items,
      total: String(total),
      status: 'confirmed',
    }).returning();

    // 2. Add order confirmation email (immediate)
    await addOrderConfirmationJob(userId, order.id, total);

    // 3. 🎯 ADD DELAYED JOB — Follow-up email after 1 minute (for demo)
    // In production, use: 24 * 60 * 60 * 1000 (24 hours)
    await addFollowUpEmailJob(userId, req.body.email, 60 * 1000); // 1 minute delay

    res.status(201).json({
      message: 'Order placed! Confirmation email sent, follow-up scheduled.',
      orderId: order.id,
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/orders
app.get('/api/orders', async (req, res) => {
  try {
    const allOrders = await db.select().from(orders);
    res.json({ orders: allOrders });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// TOPIC 3: JOB OPTIONS — PRIORITY
// ============================================
// Concept: Some jobs are more important than others
// Lower number = higher priority (1 is highest)
// Useful for: Password reset, urgent notifications

// POST /api/urgent-reset
// Simulates a password reset — HIGH priority job
app.post('/api/urgent-reset', async (req, res) => {
  try {
    const { userId, email } = req.body;
    const resetToken = `token_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    // 🎯 HIGH PRIORITY JOB — User is locked out, needs immediate help!
    // Priority 1 = Will be processed before normal jobs
    await addPasswordResetJob(userId, email, resetToken);

    res.json({
      message: 'Password reset email queued with HIGH priority!',
      resetToken,  // In production, don't return this!
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// TOPIC 4: JOB OPTIONS — JOB ID (Prevent Duplicates)
// ============================================
// Concept: jobId makes a job unique. If you add a job with the same jobId,
// BullMQ ignores it. Prevents duplicate processing!
// Useful for: Daily digests, scheduled reports (run once per user per day)

// POST /api/daily-digest
// Sends a daily digest — but only once per user per day!
app.post('/api/daily-digest', async (req, res) => {
  try {
    const { userId, email } = req.body;

    // 🎯 JOB ID PREVENTS DUPLICATES
    // If you call this API 10 times for the same user on the same day,
    // only 1 email will be sent!
    const job = await addDailyDigestJob(userId, email);

    res.json({
      message: 'Daily digest queued (duplicates prevented for today)',
      jobId: job.id,
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// TOPIC 5: JOB OPTIONS — REPEAT (Cron Jobs)
// ============================================
// Concept: Automatically repeat a job on a schedule
// Uses cron syntax: 'second minute hour day month weekday'
// Useful for: Daily reports, weekly summaries, cleanup jobs

// POST /api/schedule-weekly
// Schedules a weekly report to be sent every Monday at 9 AM
app.post('/api/schedule-weekly', async (req, res) => {
  try {
    const { userId, email } = req.body;

    // 🎯 RECURRING JOB — Runs automatically every week!
    // BullMQ handles the scheduling, you don't need node-cron!
    const job = await addWeeklyReportJob(userId, email);

    res.json({
      message: 'Weekly report scheduled! Will run every Monday at 9 AM.',
      jobId: job.id,
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// TOPIC 6: MULTIPLE QUEUES
// ============================================
// Concept: Different types of work = different queues
// Email queue for emails, Report queue for reports, etc.

// POST /api/reports
// Generates a report in the background (different queue!)
app.post('/api/reports', async (req, res) => {
  try {
    const { type } = req.body;  // 'daily', 'weekly', 'monthly'

    // 🎯 DIFFERENT QUEUE — Report generation is separate from emails!
    // This goes to the 'report' queue, processed by reportWorker
    await addGenerateReportJob(type);

    res.json({
      message: `Report generation queued! Type: ${type}`,
      note: 'Check back later — report worker will process this.',
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/reports
app.get('/api/reports', async (_req, res) => {
  try {
    const allReports = await db.select().from(reports);
    res.json({ reports: allReports });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// TOPIC 7: RETRY + EXPONENTIAL BACKOFF
// ============================================
// Concept: If a job fails, BullMQ automatically retries it
// Backoff: How long to wait between retries
// Exponential: Wait time doubles each retry (1s, 2s, 4s)
//
// This is configured in the Queue's defaultJobOptions!
// See: src/jobs/emailQueue.ts → attempts: 3, backoff: { type: 'exponential', delay: 1000 }
//
// To test: Make the worker throw an error, watch it retry!

// POST /api/test-retry
// A job that will FAIL (for testing retry behavior)
app.post('/api/test-retry', async (_req, res) => {
  try {
    // Add a job with a special flag that makes the worker fail
    // (In real code, failures happen when external APIs are down)
    const job = await emailQueue.add('welcome', {
      userId: 999,  // User 999 doesn't exist → worker will throw error
      email: 'test@example.com',
      name: 'Test',
    });

    res.json({
      message: 'Test job added! It will fail and retry 3 times.',
      jobId: job.id,
      note: 'Watch the worker terminal to see retry attempts (1s, 2s, 4s backoff)',
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// TOPIC 8: MONITORING — Check Queue Status
// ============================================
// Concept: See how many jobs are waiting, active, completed, failed

// GET /api/queue-status
// Shows current status of all queues
app.get('/api/queue-status', async (_req, res) => {
  try {
    // Get counts from email queue
    const emailWaiting = await emailQueue.getWaitingCount();
    const emailActive = await emailQueue.getActiveCount();
    const emailCompleted = await emailQueue.getCompletedCount();
    const emailFailed = await emailQueue.getFailedCount();
    const emailDelayed = await emailQueue.getDelayedCount();

    // Get counts from report queue
    const reportWaiting = await reportQueue.getWaitingCount();
    const reportActive = await reportQueue.getActiveCount();
    const reportCompleted = await reportQueue.getCompletedCount();

    res.json({
      emailQueue: {
        waiting: emailWaiting,    // Jobs waiting to be processed
        active: emailActive,      // Jobs currently being processed
        completed: emailCompleted,// Jobs that finished successfully
        failed: emailFailed,      // Jobs that failed after all retries
        delayed: emailDelayed,    // Jobs scheduled for future (delay/repeat)
      },
      reportQueue: {
        waiting: reportWaiting,
        active: reportActive,
        completed: reportCompleted,
      },
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/notifications
// See all sent notifications (tracked by workers)
app.get('/api/notifications', async (_req, res) => {
  try {
    const allNotifications = await db.select().from(notifications);
    res.json({ notifications: allNotifications });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log('🚀 API Server running');
  console.log(`   Port: ${PORT}`);
  
});