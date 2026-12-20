const encoder = new TextEncoder();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    },
  });
}

function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function fromB64url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function sha256(value) {
  return b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}

function validJwk(jwk) {
  return jwk && jwk.kty === "EC" && jwk.crv === "P-256"
    && typeof jwk.x === "string" && /^[A-Za-z0-9_-]{43}$/.test(jwk.x)
    && typeof jwk.y === "string" && /^[A-Za-z0-9_-]{43}$/.test(jwk.y)
    && Object.keys(jwk).every((key) => ["kty", "crv", "x", "y", "ext", "key_ops"].includes(key));
}

async function verifyDeviceProof(jwk, message, signature) {
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  return crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, fromB64url(signature), encoder.encode(message));
}

async function importIssuerKey(privateKeyB64) {
  if (!privateKeyB64) throw new Error("SIGNING_KEY_NOT_CONFIGURED");
  return crypto.subtle.importKey(
    "pkcs8",
    fromB64url(privateKeyB64),
    { name: "Ed25519" },
    false,
    ["sign"],
  );
}

async function signLicense(payload, privateKey) {
  const encodedPayload = b64url(encoder.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign({ name: "Ed25519" }, privateKey, encoder.encode(encodedPayload));
  return `${encodedPayload}.${b64url(new Uint8Array(signature))}`;
}

async function activate(request, env) {
  if (!env.DB) return json({ error: "SERVICE_NOT_CONFIGURED" }, 503);
  let rawBody;
  try {
    rawBody = await request.text();
    if (encoder.encode(rawBody).byteLength > 8192) return json({ error: "REQUEST_TOO_LARGE" }, 413);
  } catch {
    return json({ error: "INVALID_JSON" }, 400);
  }

  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return json({ error: "INVALID_JSON" }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "INVALID_ACTIVATION_REQUEST" }, 400);
  }

  const code = typeof body.code === "string" ? body.code.trim() : "";
  const installationId = typeof body.installationId === "string" ? body.installationId : "";
  const publicKey = body.publicKey;
  const proof = typeof body.proof === "string" ? body.proof : "";
  if (!/^[A-Z0-9-]{20,80}$/.test(code)
      || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(installationId)
      || !validJwk(publicKey)
      || !/^[A-Za-z0-9_-]{80,100}$/.test(proof)) {
    return json({ error: "INVALID_ACTIVATION_REQUEST" }, 400);
  }

  const canonicalJwk = JSON.stringify({ kty: "EC", crv: "P-256", x: publicKey.x, y: publicKey.y });
  const fingerprint = await sha256(canonicalJwk);
  const codeHash = await sha256(code.toUpperCase());
  const nonce = typeof body.nonce === "string" ? body.nonce : "";
  if (!/^[A-Za-z0-9_-]{32,80}$/.test(nonce)) return json({ error: "INVALID_ACTIVATION_REQUEST" }, 400);

  let issuerKey;
  try {
    issuerKey = await importIssuerKey(env.LICENSE_SIGNING_PRIVATE_KEY_PKCS8_B64);
  } catch {
    return json({ error: "LICENSE_ISSUER_NOT_CONFIGURED" }, 503);
  }

  const proofMessage = [codeHash, installationId, fingerprint, nonce, "KIKAS-ACTIVATE-V1"].join("\n");
  try {
    if (!(await verifyDeviceProof(publicKey, proofMessage, proof))) {
      return json({ error: "DEVICE_PROOF_INVALID" }, 401);
    }
  } catch {
    return json({ error: "DEVICE_PROOF_INVALID" }, 401);
  }

  const license = await env.DB.prepare(
    "SELECT id, status, active_installation_id, expires_at FROM licenses WHERE code_hash = ? LIMIT 1",
  ).bind(codeHash).first();

  if (!license || license.status !== "active") return json({ error: "LICENSE_NOT_AVAILABLE" }, 403);
  if (license.expires_at && Date.parse(license.expires_at) <= Date.now()) {
    return json({ error: "LICENSE_EXPIRED" }, 403);
  }
  if (license.active_installation_id && license.active_installation_id !== installationId) {
    return json({ error: "LICENSE_ALREADY_ACTIVATED", transfer_required: true }, 409);
  }

  const issuedAt = new Date().toISOString();
  const offlineExpiresAt = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString();
  const licensePayload = {
    format: 1,
    issuer: "kikas-pdv",
    licenseId: license.id,
    installationId,
    deviceKeyFingerprint: fingerprint,
    issuedAt,
    offlineExpiresAt,
    licenseExpiresAt: license.expires_at || null,
  };
  let signedLicense;
  try {
    signedLicense = await signLicense(licensePayload, issuerKey);
  } catch {
    return json({ error: "LICENSE_SIGNING_FAILED" }, 503);
  }

  const now = issuedAt;
  const eventId = crypto.randomUUID();
  const nonceHash = await sha256(nonce);
  const statements = [
    env.DB.prepare(
      "INSERT INTO license_nonces (nonce_hash, purpose, installation_id, created_at) VALUES (?, 'activate', ?, ?)",
    ).bind(nonceHash, installationId, now),
    env.DB.prepare(
      `UPDATE licenses
       SET active_installation_id = ?, updated_at = ?
       WHERE id = ? AND status = 'active'
         AND (active_installation_id IS NULL OR active_installation_id = ?)
         AND (expires_at IS NULL OR expires_at > ?)`,
    ).bind(installationId, now, license.id, installationId, now),
    env.DB.prepare(
      `INSERT INTO installations
         (id, license_id, public_key_jwk, public_key_fingerprint, status, activated_at, last_seen_at)
       SELECT ?, ?, ?, ?, 'active', ?, ?
       WHERE EXISTS (
         SELECT 1 FROM licenses
         WHERE id = ? AND status = 'active' AND active_installation_id = ?
       )
       ON CONFLICT(id) DO UPDATE SET last_seen_at = excluded.last_seen_at
       WHERE installations.license_id = excluded.license_id
         AND installations.public_key_fingerprint = excluded.public_key_fingerprint
         AND installations.status = 'active'`,
    ).bind(installationId, license.id, canonicalJwk, fingerprint, now, now, license.id, installationId),
    env.DB.prepare(
      `INSERT INTO license_events
         (id, license_id, installation_id, event_type, actor_type, reason_code)
       SELECT ?, ?, ?, 'activation_succeeded', 'system', 'device_bound'
       WHERE EXISTS (
         SELECT 1 FROM installations
         WHERE id = ? AND license_id = ? AND status = 'active'
           AND public_key_fingerprint = ?
       )`,
    ).bind(eventId, license.id, installationId, installationId, license.id, fingerprint),
  ];

  let activationBatch;
  try {
    activationBatch = await env.DB.batch(statements);
  } catch {
    return json({ error: "ACTIVATION_CONFLICT" }, 409);
  }

  if (activationBatch[0]?.meta?.changes !== 1
      || activationBatch[1]?.meta?.changes !== 1
      || activationBatch[2]?.meta?.changes !== 1
      || activationBatch[3]?.meta?.changes !== 1) {
    return json({ error: "ACTIVATION_CONFLICT" }, 409);
  }

  return json({ license: signedLicense, payload: licensePayload });
}

async function renew(request, env) {
  if (!env.DB) return json({ error: "SERVICE_NOT_CONFIGURED" }, 503);
  let rawBody;
  try {
    rawBody = await request.text();
    if (encoder.encode(rawBody).byteLength > 8192) return json({ error: "REQUEST_TOO_LARGE" }, 413);
  } catch {
    return json({ error: "INVALID_JSON" }, 400);
  }

  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return json({ error: "INVALID_JSON" }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "INVALID_RENEWAL_REQUEST" }, 400);
  }

  const installationId = typeof body.installationId === "string" ? body.installationId : "";
  const publicKey = body.publicKey;
  const nonce = typeof body.nonce === "string" ? body.nonce : "";
  const proof = typeof body.proof === "string" ? body.proof : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(installationId)
      || !validJwk(publicKey)
      || !/^[A-Za-z0-9_-]{32,80}$/.test(nonce)
      || !/^[A-Za-z0-9_-]{80,100}$/.test(proof)) {
    return json({ error: "INVALID_RENEWAL_REQUEST" }, 400);
  }

  const canonicalJwk = JSON.stringify({ kty: "EC", crv: "P-256", x: publicKey.x, y: publicKey.y });
  const fingerprint = await sha256(canonicalJwk);
  const proofMessage = [installationId, fingerprint, nonce, "KIKAS-RENEW-V1"].join("\n");
  try {
    if (!(await verifyDeviceProof(publicKey, proofMessage, proof))) {
      return json({ error: "DEVICE_PROOF_INVALID" }, 401);
    }
  } catch {
    return json({ error: "DEVICE_PROOF_INVALID" }, 401);
  }

  let issuerKey;
  try {
    issuerKey = await importIssuerKey(env.LICENSE_SIGNING_PRIVATE_KEY_PKCS8_B64);
  } catch {
    return json({ error: "LICENSE_ISSUER_NOT_CONFIGURED" }, 503);
  }

  const installation = await env.DB.prepare(
    `SELECT i.license_id, i.public_key_fingerprint, i.status AS installation_status,
            l.status AS license_status, l.expires_at, l.active_installation_id
     FROM installations i
     JOIN licenses l ON l.id = i.license_id
     WHERE i.id = ? LIMIT 1`,
  ).bind(installationId).first();

  if (!installation
      || installation.installation_status !== "active"
      || installation.license_status !== "active"
      || installation.active_installation_id !== installationId
      || installation.public_key_fingerprint !== fingerprint) {
    return json({ error: "INSTALLATION_NOT_AUTHORIZED" }, 403);
  }
  if (installation.expires_at && Date.parse(installation.expires_at) <= Date.now()) {
    return json({ error: "LICENSE_EXPIRED" }, 403);
  }

  const issuedAt = new Date().toISOString();
  const offlineExpiresAt = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString();
  const licensePayload = {
    format: 1,
    issuer: "kikas-pdv",
    licenseId: installation.license_id,
    installationId,
    deviceKeyFingerprint: fingerprint,
    issuedAt,
    offlineExpiresAt,
    licenseExpiresAt: installation.expires_at || null,
  };
  let signedLicense;
  try {
    signedLicense = await signLicense(licensePayload, issuerKey);
  } catch {
    return json({ error: "LICENSE_SIGNING_FAILED" }, 503);
  }

  const nonceHash = await sha256(nonce);
  const renewalEventId = crypto.randomUUID();
  let renewalBatch;
  try {
    renewalBatch = await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO license_nonces (nonce_hash, purpose, installation_id, created_at) VALUES (?, 'renew', ?, ?)",
      ).bind(nonceHash, installationId, issuedAt),
      env.DB.prepare(
        `UPDATE installations SET last_seen_at = ?
         WHERE id = ? AND license_id = ? AND status = 'active'
           AND public_key_fingerprint = ?
           AND EXISTS (
             SELECT 1 FROM licenses
             WHERE id = ? AND status = 'active' AND active_installation_id = ?
               AND (expires_at IS NULL OR expires_at > ?)
           )`,
      ).bind(issuedAt, installationId, installation.license_id, fingerprint,
        installation.license_id, installationId, issuedAt),
      env.DB.prepare(
        `INSERT INTO license_events
           (id, license_id, installation_id, event_type, actor_type, reason_code)
         SELECT ?, ?, ?, 'renewed', 'system', 'offline_window_180_days'
         WHERE EXISTS (
           SELECT 1 FROM installations
           WHERE id = ? AND license_id = ? AND status = 'active'
             AND public_key_fingerprint = ? AND last_seen_at = ?
         )`,
      ).bind(renewalEventId, installation.license_id, installationId,
        installationId, installation.license_id, fingerprint, issuedAt),
    ]);
  } catch {
    return json({ error: "RENEWAL_CONFLICT" }, 409);
  }

  if (renewalBatch[0]?.meta?.changes !== 1
      || renewalBatch[1]?.meta?.changes !== 1
      || renewalBatch[2]?.meta?.changes !== 1) {
    return json({ error: "RENEWAL_CONFLICT" }, 409);
  }

  return json({ license: signedLicense, payload: licensePayload });
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ service: "kikas-activation", status: "ok" });
    }
    if (request.method === "POST" && url.pathname === "/v1/activate") {
      try {
        return await activate(request, env);
      } catch {
        return json({ error: "INTERNAL_ERROR" }, 500);
      }
    }
    if (request.method === "POST" && url.pathname === "/v1/renew") {
      try {
        return await renew(request, env);
      } catch {
        return json({ error: "INTERNAL_ERROR" }, 500);
      }
    }
    return json({ error: "NOT_FOUND" }, 404);
  },
};
