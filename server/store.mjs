import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { sanitizeIncidentReport } from './privacy.mjs'

const sessionLifetime = 7 * 24 * 60 * 60 * 1000

export function createStore(databasePath) {
  mkdirSync(dirname(databasePath), { recursive: true })
  const database = new DatabaseSync(databasePath)
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      report TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `)

  const findUser = database.prepare('SELECT id, email, salt, password_hash FROM users WHERE email = ?')
  const insertUser = database.prepare('INSERT INTO users (id, email, salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')

  function register(email, password) {
    const normalizedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new Error('Enter a valid email address.')
    if (password.length < 12 || password.length > 128) throw new Error('Password must be 12–128 characters.')
    if (findUser.get(normalizedEmail)) throw new Error('An account with that email already exists.')
    const salt = randomBytes(16).toString('hex')
    const passwordHash = scryptSync(password, salt, 64).toString('hex')
    const userId = randomBytes(16).toString('hex')
    insertUser.run(userId, normalizedEmail, salt, passwordHash, new Date().toISOString())
    return { id: userId, email: normalizedEmail }
  }

  function login(email, password) {
    const user = findUser.get(email.trim().toLowerCase())
    if (!user || typeof password !== 'string' || password.length > 128) return null
    const actual = scryptSync(password, user.salt, 64)
    const expected = Buffer.from(user.password_hash, 'hex')
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null
    return { id: user.id, email: user.email }
  }

  function createSession(userId) {
    const token = randomBytes(32).toString('base64url')
    const tokenHash = createHash('sha256').update(token).digest('hex')
    const expiresAt = Date.now() + sessionLifetime
    database.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(tokenHash, userId, expiresAt)
    return { token, expiresAt }
  }

  function getUserForSession(token) {
    if (!token || token.length > 128) return null
    const tokenHash = createHash('sha256').update(token).digest('hex')
    const row = database.prepare(`
      SELECT users.id, users.email FROM sessions
      JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ?
    `).get(tokenHash, Date.now())
    if (row) return { id: row.id, email: row.email }
    database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now())
    return null
  }

  function deleteSession(token) {
    if (!token) return
    const tokenHash = createHash('sha256').update(token).digest('hex')
    database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash)
  }

  function listReports(userId) {
    return database.prepare('SELECT id, report, created_at AS createdAt FROM reports WHERE user_id = ? ORDER BY created_at DESC').all(userId)
      .map((row) => ({ ...row, report: JSON.parse(row.report) }))
  }

  function saveReport(userId, id, report) {
    const safeReport = sanitizeIncidentReport(report)
    database.prepare('INSERT INTO reports (id, user_id, report, created_at) VALUES (?, ?, ?, ?)').run(
      id, userId, JSON.stringify({ text: safeReport }), new Date().toISOString(),
    )
  }

  function deleteReport(userId, id) {
    return database.prepare('DELETE FROM reports WHERE id = ? AND user_id = ?').run(id, userId).changes > 0
  }

  return { register, login, createSession, getUserForSession, deleteSession, listReports, saveReport, deleteReport, close: () => database.close() }
}

export function resolveDataPath(dataDir) {
  return resolve(dataDir, 'cyberrakshak.sqlite')
}
