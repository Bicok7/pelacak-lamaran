import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const planEnum = pgEnum('plan', ['gratis', 'pro']);

export const statusEnum = pgEnum('application_status', [
  'dilamar',
  'screening',
  'tes',
  'interview',
  'tawaran',
  'diterima',
  'ditolak',
  'mundur',
]);

export const orderStatusEnum = pgEnum('order_status', ['menunggu', 'dibayar', 'gagal']);

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
};

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(),
    name: text('name').notNull(),
    passwordHash: text('password_hash').notNull(),
    plan: planEnum('plan').notNull().default('gratis'),
    proUntil: timestamp('pro_until', { withTimezone: true }),
    ...timestamps,
  },
  // Email disimpan dalam huruf kecil oleh aplikasi; indeks ini menjaga kalau ada jalur lain yang lupa.
  (t) => [uniqueIndex('users_email_lower_idx').on(sql`lower(${t.email})`)],
);

export const sessions = pgTable(
  'sessions',
  {
    /** SHA-256 dari token di cookie. Token aslinya tidak pernah disimpan. */
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

export const loginFailures = pgTable(
  'login_failures',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(),
    ...timestamps,
  },
  (t) => [index('login_failures_email_time_idx').on(t.email, t.createdAt)],
);

export const applications = pgTable(
  'applications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    company: text('company').notNull(),
    position: text('position').notNull(),
    location: text('location'),
    source: text('source').notNull(),
    url: text('url'),
    status: statusEnum('status').notNull().default('dilamar'),
    appliedOn: date('applied_on').notNull(),
    followUpOn: date('follow_up_on'),
    jobDescription: text('job_description'),
    notes: text('notes'),
    ...timestamps,
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('applications_user_status_idx').on(t.userId, t.status),
    index('applications_user_follow_up_idx').on(t.userId, t.followUpOn),
  ],
);

/** Riwayat perubahan status. Dipakai untuk linimasa dan untuk menghitung lama menunggu respons. */
export const statusEvents = pgTable(
  'status_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    fromStatus: statusEnum('from_status'),
    toStatus: statusEnum('to_status').notNull(),
    changedOn: date('changed_on').notNull(),
    ...timestamps,
  },
  (t) => [index('status_events_application_idx').on(t.applicationId)],
);

export const cvs = pgTable(
  'cvs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    content: text('content').notNull(),
    ...timestamps,
  },
  (t) => [index('cvs_user_idx').on(t.userId)],
);

export const matchResults = pgTable(
  'match_results',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    cvId: uuid('cv_id').references(() => cvs.id, { onDelete: 'set null' }),
    applicationId: uuid('application_id').references(() => applications.id, { onDelete: 'set null' }),
    score: integer('score').notNull(),
    detail: jsonb('detail').notNull(),
    /** Disalin saat pencocokan, supaya saran AI tetap bisa dibuat walau lowongan di lamaran diubah. */
    jobDescription: text('job_description').notNull(),
    aiSuggestions: jsonb('ai_suggestions'),
    ...timestamps,
  },
  (t) => [index('match_results_user_time_idx').on(t.userId, t.createdAt)],
);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    amount: integer('amount').notNull(),
    status: orderStatusEnum('status').notNull().default('menunggu'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [check('orders_amount_positive', sql`${t.amount} > 0`)],
);

/**
 * Setiap event webhook dicatat dengan ID dari penyedia pembayaran.
 * Primary key di sini yang membuat event yang dikirim ulang tidak diproses dua kali.
 */
export const paymentEvents = pgTable('payment_events', {
  eventId: text('event_id').primaryKey(),
  orderId: uuid('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  payload: jsonb('payload').notNull(),
  ...timestamps,
});

export type User = typeof users.$inferSelect;
export type Application = typeof applications.$inferSelect;
export type ApplicationStatus = (typeof statusEnum.enumValues)[number];
export type Cv = typeof cvs.$inferSelect;
