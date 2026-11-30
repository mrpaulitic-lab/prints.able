const { createClient } = require("@supabase/supabase-js");
const { encryptToken, decryptToken, isEncrypted, encryptionAvailable } = require("./lib/crypto.cjs");

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function getUserFromToken(authHeader) {
  const token = (authHeader || "").replace("Bearer ", "");
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error) return null;
  return data.user;
}

async function getPrintifyKey(userId) {
  const { data, error } = await supabaseAdmin
    .from("integrations")
    .select("id, api_key")
    .eq("user_id", userId)
    .eq("provider", "printify")
    .maybeSingle();
  if (error || !data) return null;

  try {
    const plain = decryptToken(data.api_key);

    // Quietly upgrade a token saved before encryption existed.
    if (!isEncrypted(data.api_key) && encryptionAvailable()) {
      await supabaseAdmin
        .from("integrations")
        .update({ api_key: encryptToken(plain) })
        .eq("id", data.id);
    }
    return plain;
  } catch (err) {
    // For example, the encryption key was changed. The user just reconnects.
    console.error("Could not read the stored Printify token:", err.message);
    return null;
  }
}

module.exports = { supabaseAdmin, getUserFromToken, getPrintifyKey };
