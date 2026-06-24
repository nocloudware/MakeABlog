CREATE TABLE IF NOT EXISTS posts (
    slug               TEXT PRIMARY KEY,
    current_release_id TEXT NOT NULL,
    current_version    INTEGER DEFAULT 1,
    title              TEXT NOT NULL,
    author             TEXT DEFAULT 'Autor',
    excerpt_cache      TEXT,
    image_url_cache    TEXT,
    status             TEXT DEFAULT 'published',
    default_hashtags   TEXT DEFAULT '',
    created_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS post_versions (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    slug                TEXT NOT NULL,
    version             INTEGER NOT NULL,
    release_id          TEXT NOT NULL,
    release_tag         TEXT NOT NULL,
    release_url         TEXT NOT NULL,
    article_url         TEXT NOT NULL,
    image_url           TEXT,
    meta_url            TEXT NOT NULL,
    atproto_uri         TEXT,
    excerpt             TEXT,
    word_count          INTEGER DEFAULT 0,
    reading_time        INTEGER DEFAULT 1,
    change_description  TEXT,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (slug) REFERENCES posts(slug) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS post_deletions (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    slug            TEXT NOT NULL,
    deleted_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    reason          TEXT,
    last_release_id TEXT,
    FOREIGN KEY (slug) REFERENCES posts(slug) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS social_tokens (
    platform          TEXT PRIMARY KEY,
    handle            TEXT,
    encrypted_payload TEXT NOT NULL,
    created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS social_shares (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    post_slug         TEXT NOT NULL,
    platform          TEXT NOT NULL,
    platform_post_id  TEXT,
    platform_post_url TEXT,
    atproto_uri       TEXT,
    status            TEXT DEFAULT 'published',
    error_msg         TEXT,
    shared_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (post_slug) REFERENCES posts(slug) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS publication_schedules (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    post_slug           TEXT NOT NULL,
    name                TEXT,
    schedule_type       TEXT DEFAULT 'once',
    platforms           TEXT DEFAULT '[]',
    message_template    TEXT,
    custom_hashtags     TEXT DEFAULT '',
    scheduled_at        DATETIME,
    recurrence_interval INTEGER,
    recurrence_unit     TEXT,
    max_occurrences     INTEGER,
    occurrence_count    INTEGER DEFAULT 0,
    next_occurrence     DATETIME,
    status              TEXT DEFAULT 'active',
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (post_slug) REFERENCES posts(slug) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS publication_history (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    schedule_id       INTEGER NOT NULL,
    post_slug         TEXT NOT NULL,
    platform          TEXT NOT NULL,
    status            TEXT NOT NULL,
    platform_post_id  TEXT,
    platform_post_url TEXT,
    error_msg         TEXT,
    executed_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (schedule_id) REFERENCES publication_schedules(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS message_variations (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    post_slug   TEXT NOT NULL,
    platform    TEXT NOT NULL,
    message     TEXT NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (post_slug) REFERENCES posts(slug) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS hashtag_templates (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    day_of_week INTEGER NOT NULL,
    platform    TEXT NOT NULL,
    hashtags    TEXT NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

INSERT OR IGNORE INTO settings (key, value) VALUES
  ('atproto_publication_uri', ''),
  ('atproto_did',             ''),
  ('atproto_handle',          '');
