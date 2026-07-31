// src/startWorkers.ts
// ============================================
// START WORKERS — Run this in a separate terminal!
// ============================================

import { emailWorker } from './workers/emailWorker';
import { reportWorker } from './workers/reportWorker';
import { redisConnection } from './db/redis';

console.log('🚀 Starting all workers...');
console.log('   📧 Email worker: ACTIVE');
console.log('   📊 Report worker: ACTIVE');

// ============================================
// GRACEFUL SHUTDOWN — Very important!
// ============================================
// When you press Ctrl+C or deploy new code,
// we need to finish current jobs before stopping.
// Otherwise, jobs get interrupted and retried (wastes time).

async function shutdown(signal: string) {
  console.log(`\n⚠️  Received ${signal}, shutting down gracefully...`);

  // Close all workers (waits for current jobs to finish)
  await emailWorker.close();
  console.log('   ✅ Email worker closed');

  await reportWorker.close();
  console.log('   ✅ Report worker closed');

  // Close Redis connection
  await redisConnection.quit();
  console.log('   ✅ Redis disconnected');

  console.log('👋 All workers stopped. Goodbye!');
  process.exit(0);
}

// Listen for shutdown signals
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

console.log('\n🐂 Workers are running. Press Ctrl+C to stop.\n');