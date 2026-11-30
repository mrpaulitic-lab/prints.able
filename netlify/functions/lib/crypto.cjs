const crypto = require("crypto");

const PREFIX = "enc:v1:";
let cachedSecret = null;
let cachedKey = null;

// Turns your long secret into a proper 32-byte encryption key.
function getKey() {
  const secret = process.env.PRINTIFY_TOKEN_ENCRYPTION;
  if (!secret || secret.length < 32) return null;
  if (secret !== cachedSecret) {
    cachedKey = crypto.scryptSync(secret, "printsable-token-v1", 32);
    cachedSecret = secret;
  }
  return cachedKey;
}

function encryptionAvailable() {
  return getKey() !== null;
}

function isEncrypted(value) {
  return typeof value === "string" && value.startsWith(PREFIX);
}

function encryptToken(plain) {
  const key = getKey();
  if (!key) throw new Error("PRINTIFY_TOKEN_ENCRYPTION is missing or too short.");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + Buffer.concat([iv, tag, encrypted]).toString("base64");
}

// Older tokens saved before encryption existed are returned as-is.
function decryptToken(stored) {
  if (!isEncrypted(stored)) return stored;
  const key = getKey();
  if (!key) throw new Error("PRINTIFY_TOKEN_ENCRYPTION is missing, so stored tokens can't be read.");
  const raw = Buffer.from(stored.slice(PREFIX.length), "base64");
  const iv = raw.subarray(0, 12);
  const tag = raw.subarray(12, 28);
  const data = raw.subarray(28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

module.exports = { encryptToken, decryptToken, isEncrypted, encryptionAvailable };
