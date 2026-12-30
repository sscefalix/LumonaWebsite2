/** DDL, совместимый со схемой SQLAlchemy-версии бэкенда. */
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(32) NOT NULL PRIMARY KEY,
  discord_id VARCHAR(32) NOT NULL UNIQUE,
  username VARCHAR(64) NOT NULL,
  global_name VARCHAR(64),
  avatar VARCHAR(128),
  is_sponsor INTEGER NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL
);

CREATE TABLE IF NOT EXISTS sponsor_subscriptions (
  user_id VARCHAR(32) NOT NULL PRIMARY KEY REFERENCES users(id),
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS profile_bios (
  user_id VARCHAR(32) NOT NULL PRIMARY KEY REFERENCES users(id),
  description VARCHAR(300) NOT NULL
);

CREATE TABLE IF NOT EXISTS content (
  kind VARCHAR(16) NOT NULL,
  id VARCHAR(80) NOT NULL,
  revision INTEGER NOT NULL,
  public INTEGER NOT NULL,
  body VARCHAR NOT NULL,
  PRIMARY KEY (kind, id)
);

CREATE TABLE IF NOT EXISTS application_reviews (
  id VARCHAR(32) NOT NULL PRIMARY KEY,
  status VARCHAR(16) NOT NULL,
  decided_at VARCHAR(40) NOT NULL,
  revision INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS wardrobes (
  user_id VARCHAR(32) NOT NULL REFERENCES users(id),
  player VARCHAR(64) NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  owned JSON NOT NULL DEFAULT '[]',
  equipped JSON NOT NULL DEFAULT '{}',
  favorites JSON NOT NULL DEFAULT '[]',
  presets JSON NOT NULL DEFAULT '[]',
  history JSON NOT NULL DEFAULT '[]',
  PRIMARY KEY (user_id, player)
);

CREATE TABLE IF NOT EXISTS easydonate_payments (
  payment_id INTEGER NOT NULL PRIMARY KEY,
  shop_id INTEGER NOT NULL,
  server_id INTEGER NOT NULL,
  customer VARCHAR NOT NULL,
  cost_kopecks INTEGER NOT NULL,
  payment_type VARCHAR NOT NULL,
  products JSON NOT NULL,
  paid_at VARCHAR,
  received_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS bank_number_state (
  id INTEGER NOT NULL PRIMARY KEY,
  next_index INTEGER NOT NULL DEFAULT 0,
  seed VARCHAR(32) NOT NULL
);

CREATE TABLE IF NOT EXISTS user_cards (
  user_id VARCHAR(32) NOT NULL REFERENCES users(id),
  kind VARCHAR(16) NOT NULL,
  number VARCHAR(20) NOT NULL UNIQUE,
  balance INTEGER NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL,
  is_main INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, kind)
);

CREATE TABLE IF NOT EXISTS bank_operations (
  id VARCHAR(32) NOT NULL PRIMARY KEY,
  user_id VARCHAR(32) NOT NULL REFERENCES users(id),
  at VARCHAR(40) NOT NULL,
  from_kind VARCHAR(16) NOT NULL,
  to_kind VARCHAR(16) NOT NULL,
  amount INTEGER NOT NULL,
  from_party VARCHAR,
  to_party VARCHAR
);

CREATE TABLE IF NOT EXISTS player_activity (
  discord_id VARCHAR(32) NOT NULL,
  player VARCHAR(64) NOT NULL,
  last_seen INTEGER NOT NULL,
  last_day INTEGER NOT NULL,
  seconds INTEGER NOT NULL,
  days INTEGER NOT NULL,
  streak INTEGER NOT NULL,
  best INTEGER NOT NULL,
  PRIMARY KEY (discord_id, player)
);

CREATE TABLE IF NOT EXISTS minecraft_links (
  discord_id VARCHAR(32) NOT NULL PRIMARY KEY,
  minecraft_uuid VARCHAR(36) NOT NULL DEFAULT '',
  player VARCHAR(64) NOT NULL,
  linked_at VARCHAR(40)
);
`;
