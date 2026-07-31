
// REDIS CONNECTION — For BullMQ job queue
// ============================================

import { Redis } from 'ioredis';

// ⚠️ CRITICAL RULE: maxRetriesPerRequest: null
// BullMQ uses blocking commands (BLPOP) internally.
// If you set a retry limit, BullMQ will crash!
export const redisConnection = new Redis({
  host: 'localhost',
  port: 6379,
  maxRetriesPerRequest: null,   // ← NEVER forget this!
  enableReadyCheck: false,      // ← Recommended for BullMQ
});
