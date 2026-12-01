import { mkdirSync } from 'node:fs'
import process from 'node:process'
import { DatabaseSync } from 'node:sqlite'
import path from 'node:path'

const dataDirectory = path.resolve(process.cwd(), 'server', 'data')
mkdirSync(dataDirectory, { recursive: true })
export const sqlite = new DatabaseSync(path.join(dataDirectory, 'accounts.sqlite'))

sqlite.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    phone TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    email_verified INTEGER NOT NULL DEFAULT 0,
    payment_admin_email_verified_at TEXT,
    payment_admin_verification_token_hash TEXT,
    payment_admin_verification_expires_at TEXT,
    verification_token_hash TEXT,
    verification_expires_at TEXT,
    verification_return_to TEXT,
    reset_token_hash TEXT,
    reset_expires_at TEXT,
    reset_return_to TEXT,
    session_version INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    room_id TEXT NOT NULL,
    check_in TEXT NOT NULL,
    check_out TEXT NOT NULL,
    adults INTEGER NOT NULL,
    children INTEGER NOT NULL,
    rooms INTEGER NOT NULL,
    nightly_rate INTEGER NOT NULL,
    estimated_total INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'requested',
    payment_status TEXT NOT NULL DEFAULT 'awaiting_payment',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`)

const userColumns = sqlite.prepare('PRAGMA table_info(users)').all()
if (!userColumns.some((column) => column.name === 'payment_admin_email_verified_at')) {
  sqlite.exec('ALTER TABLE users ADD COLUMN payment_admin_email_verified_at TEXT')
}
if (!userColumns.some((column) => column.name === 'payment_admin_verification_token_hash')) {
  sqlite.exec('ALTER TABLE users ADD COLUMN payment_admin_verification_token_hash TEXT')
}
if (!userColumns.some((column) => column.name === 'payment_admin_verification_expires_at')) {
  sqlite.exec('ALTER TABLE users ADD COLUMN payment_admin_verification_expires_at TEXT')
}

const reservationColumns = sqlite.prepare('PRAGMA table_info(reservations)').all()
if (!reservationColumns.some((column) => column.name === 'payment_status')) {
  sqlite.exec("ALTER TABLE reservations ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'awaiting_payment'")
}
if (!reservationColumns.some((column) => column.name === 'payment_method')) {
  sqlite.exec('ALTER TABLE reservations ADD COLUMN payment_method TEXT')
}
if (!reservationColumns.some((column) => column.name === 'paid_at')) {
  sqlite.exec('ALTER TABLE reservations ADD COLUMN paid_at TEXT')
}
if (!reservationColumns.some((column) => column.name === 'paid_by')) {
  sqlite.exec('ALTER TABLE reservations ADD COLUMN paid_by TEXT')
}
