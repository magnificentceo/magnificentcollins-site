-- Phase 1: comments on songs.
-- Status: 'pending' (waiting for approval), 'approved' (public), 'hidden' (kept, not shown).
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  song_id TEXT NOT NULL,
  name TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'hidden')),
  created_at INTEGER NOT NULL,
  ip_hash TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_comments_song_status ON comments (song_id, status, created_at);
CREATE INDEX IF NOT EXISTS idx_comments_ip_time ON comments (ip_hash, created_at);
