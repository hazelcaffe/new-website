-- One row per unique visitor address; the counter is the row count.
CREATE TABLE IF NOT EXISTS visitors (
    ip TEXT PRIMARY KEY NOT NULL,
    first_seen TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
