CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  created TEXT NOT NULL,
  name TEXT NOT NULL,
  relation TEXT NOT NULL,
  message TEXT NOT NULL,
  lang TEXT NOT NULL,
  photo_key TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  removal_request INTEGER NOT NULL DEFAULT 0,
  ip_hash TEXT,
  decided_at TEXT,
  reply TEXT,
  reply_at TEXT
);
CREATE INDEX IF NOT EXISTS posts_status_created ON posts (status, created);
CREATE INDEX IF NOT EXISTS posts_ip_created ON posts (ip_hash, created);
