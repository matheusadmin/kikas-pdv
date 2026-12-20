-- Kikas PDV: estado mínimo de licenciamento.
-- Aplicar somente em D1 de desenvolvimento após revisão.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS licenses (
  id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended', 'revoked')),
  active_installation_id TEXT,
  issued_at TEXT NOT NULL,
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS installations (
  id TEXT PRIMARY KEY,
  license_id TEXT NOT NULL REFERENCES licenses(id),
  public_key_jwk TEXT NOT NULL,
  public_key_fingerprint TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'transferred', 'revoked')),
  activated_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  deactivated_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_installations_one_active_per_license
  ON installations(license_id) WHERE status = 'active';

CREATE TABLE IF NOT EXISTS license_events (
  id TEXT PRIMARY KEY,
  license_id TEXT NOT NULL REFERENCES licenses(id),
  installation_id TEXT,
  event_type TEXT NOT NULL
    CHECK (event_type IN ('issued', 'activation_succeeded', 'activation_denied',
                          'renewed', 'suspended', 'revoked', 'transferred')),
  actor_type TEXT NOT NULL CHECK (actor_type IN ('system', 'administrator')),
  reason_code TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS ix_license_events_license_created
  ON license_events(license_id, created_at DESC);

CREATE INDEX IF NOT EXISTS ix_installations_license_status
  ON installations(license_id, status);
