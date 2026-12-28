const { upperCapsBody } = require("./upperCaps");

function parseJsonBody(event) {
  if (!event || !event.body) return {};
  if (typeof event.body === "object") return upperCapsBody(event.body);
  try {
    return upperCapsBody(JSON.parse(event.body));
  } catch {
    return {};
  }
}

module.exports = { parseJsonBody };

