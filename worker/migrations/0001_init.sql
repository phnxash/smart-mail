-- Smart Mail server database (Cloudflare D1, SQLite). There is no table for mail, and no column could hold it.
-- Times are ISO-8601 text in UTC; days are 'YYYY-MM-DD' in India time.

-- One row per device that signed in. The same person on several devices has several rows (same email).
CREATE TABLE members (
  member      TEXT PRIMARY KEY CHECK (length(member) = 32),   -- random id made by the device
  secret_hash TEXT NOT NULL,                                   -- SHA-256 of the device's secret
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  joined      TEXT NOT NULL,
  last_seen   TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('active', 'blocked', 'removed', 'pending')),
  role        TEXT NOT NULL DEFAULT '' CHECK (role IN ('', 'admin', 'member'))
);
CREATE INDEX members_email ON members (email);

-- Sign-in history: time, name, email and device type (like "Windows Chrome"). Newest 1000 kept.
CREATE TABLE sign_ins (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  at     TEXT NOT NULL,
  name   TEXT NOT NULL,
  email  TEXT NOT NULL,
  device TEXT NOT NULL,
  first  INTEGER NOT NULL DEFAULT 0
);

-- Messages admins post for everyone (Today). Newest 30 kept.
CREATE TABLE announcements (
  id      TEXT PRIMARY KEY,
  text    TEXT NOT NULL,
  pinned  INTEGER NOT NULL DEFAULT 0,
  created TEXT NOT NULL,
  updated TEXT NOT NULL,
  expires TEXT,
  author  TEXT NOT NULL DEFAULT ''
);

-- What admins did. Newest 1000 kept.
CREATE TABLE audit_log (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  at     TEXT NOT NULL,
  admin  TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  detail TEXT NOT NULL
);

-- Crash reports: cleaned in the app and again here, never tied to a person (no email column).
CREATE TABLE error_reports (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  at       TEXT NOT NULL,
  version  TEXT NOT NULL,
  kind     TEXT NOT NULL,
  name     TEXT NOT NULL,
  message  TEXT NOT NULL,
  location TEXT NOT NULL,
  screen   TEXT NOT NULL,
  browser  TEXT NOT NULL
);

-- Three numbers a day per person, under a salted hash of the email (no name, no email). 120 days kept.
CREATE TABLE daily_counts (
  day       TEXT NOT NULL,
  user_hash TEXT NOT NULL,
  found     INTEGER NOT NULL DEFAULT 0,
  fixed     INTEGER NOT NULL DEFAULT 0,
  reminded  INTEGER NOT NULL DEFAULT 0,
  first_day TEXT NOT NULL,
  PRIMARY KEY (day, user_hash)
);

-- One-week survey answers, with no identity at all. Newest 1000 kept.
CREATE TABLE survey (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  at    TEXT NOT NULL,
  saved TEXT NOT NULL,
  wrong TEXT NOT NULL
);

-- owner_email, admin_emails, stats_salt (copied from the Apps Script server by the move).
CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Google keys already checked (hash of the key only, never the key), until they run out.
CREATE TABLE token_cache (
  hash    TEXT PRIMARY KEY,
  email   TEXT NOT NULL,
  expires INTEGER NOT NULL
);

-- Request counters per time window, so nobody can use up the server for everybody else.
CREATE TABLE limits (
  slot    TEXT PRIMARY KEY,
  n       INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
