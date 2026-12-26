CREATE TABLE bengaluru_fleet (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  next_poll INTEGER NOT NULL,
  refreshing INTEGER NOT NULL,
  checked_at INTEGER,
  last_success_at INTEGER,
  feed_at INTEGER,
  rejected INTEGER,
  failure TEXT,
  format TEXT,
  payload BLOB
);
