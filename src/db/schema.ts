// src/db/schema.ts
// ============================================
// DATABASE SCHEMA — Our table definitions
// ============================================

import { 
    pgTable, serial, varchar, text, timestamp, boolean, 
    integer, json, numeric 
  } from 'drizzle-orm/pg-core';
  
  // Table 1: Users — stores user information
  export const users = pgTable('users', {
    id: serial('id').primaryKey(),           // Auto-increment ID
    email: varchar('email', { length: 255 }).notNull().unique(),
    name: varchar('name', { length: 255 }),
    createdAt: timestamp('created_at').defaultNow(),
  });
  
  // Table 2: Orders — stores order information
  export const orders = pgTable('orders', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull(),     // Which user placed the order
    items: json('items').notNull(),           // Order items (array)
    total: numeric('total', { precision: 10, scale: 2 }).notNull(),
    status: varchar('status', { length: 50 }).default('pending'),
    createdAt: timestamp('created_at').defaultNow(),
  });
  
  // Table 3: Reports — stores generated reports
  export const reports = pgTable('reports', {
    id: serial('id').primaryKey(),
    type: varchar('type', { length: 100 }).notNull(),  // 'daily', 'weekly', 'monthly'
    status: varchar('status', { length: 50 }).default('pending'),
    fileUrl: text('file_url'),                // Link to generated report
    createdAt: timestamp('created_at').defaultNow(),
  });
  
  // Table 4: Notifications — tracks sent notifications
  export const notifications = pgTable('notifications', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull(),
    type: varchar('type', { length: 50 }).notNull(),   // 'email', 'sms', 'push'
    message: text('message').notNull(),
    sentAt: timestamp('sent_at').defaultNow(),
  });