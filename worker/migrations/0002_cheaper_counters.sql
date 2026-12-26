-- The two short-lived tables (request counters, checked Google keys) are written on almost every request.
-- WITHOUT ROWID keeps the row inside its key's index, so each write counts as one row instead of two on the
-- free plan. Both hold only minutes-old data, so they are simply made again.
DROP TABLE limits;
CREATE TABLE limits (
  slot    TEXT PRIMARY KEY,
  n       INTEGER NOT NULL,
  expires INTEGER NOT NULL
) WITHOUT ROWID;

DROP TABLE token_cache;
CREATE TABLE token_cache (
  hash    TEXT PRIMARY KEY,          -- SHA-256 of the Google key, never the key
  email   TEXT NOT NULL,
  expires INTEGER NOT NULL
) WITHOUT ROWID;
