const SKIP_KEY = /password|passwd|email|token|otp|secret|authorization|mime|contenttype|content_type|refresh/i;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^(https?:|data:|blob:|\/)/i;

function upperCapsValue(value, key = "") {
  if (value == null) return value;
  if (Array.isArray(value)) return value.map((item) => upperCapsValue(item, key));
  if (typeof value === "object") {
    const out = Array.isArray(value) ? [] : {};
    for (const [childKey, childValue] of Object.entries(value)) {
      out[childKey] = upperCapsValue(childValue, childKey);
    }
    return out;
  }
  if (typeof value !== "string") return value;
  if (SKIP_KEY.test(String(key || ""))) return value;
  const trimmed = value.trim();
  if (!trimmed) return value;
  if (UUID_RE.test(trimmed) || EMAIL_RE.test(trimmed) || URL_RE.test(trimmed)) return value;
  return value.toUpperCase();
}

function upperCapsBody(body) {
  if (!body || typeof body !== "object") return body;
  return upperCapsValue(body);
}

module.exports = { upperCapsValue, upperCapsBody };
