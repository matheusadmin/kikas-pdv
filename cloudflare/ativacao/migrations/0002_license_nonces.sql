-- Uso único dos nonces apresentados em ativações e renovações.
-- Hash do nonce apenas; não guardar o valor enviado pelo cliente.
CREATE TABLE IF NOT EXISTS license_nonces (
  nonce_hash TEXT PRIMARY KEY,
  purpose TEXT NOT NULL CHECK (purpose IN ('activate', 'renew')),
  installation_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_license_nonces_installation_created
  ON license_nonces(installation_id, created_at DESC);
