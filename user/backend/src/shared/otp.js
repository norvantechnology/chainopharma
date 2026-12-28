const crypto = require("crypto");

/** Temporary fixed OTPs for all verify screens (do not surface these in UI copy). */
const FIXED_OTP_BY_LENGTH = {
  4: "1234",
  6: "123456"
};

function fixedOtpForLength(length = 6) {
  const len = Number(length) || 6;
  return FIXED_OTP_BY_LENGTH[len] || FIXED_OTP_BY_LENGTH[6];
}

function generateNumericOtp(length = 6) {
  const len = Number(length) || 6;
  // For now always issue the fixed OTP so signup / forgot-password / any OTP
  // screen can be verified without email delivery.
  return fixedOtpForLength(len);
}

function makeSalt(bytes = 16) {
  return crypto.randomBytes(bytes).toString("hex");
}

function hashOtp(otp, salt) {
  return crypto
    .createHash("sha256")
    .update(`${String(otp || "")}:${String(salt || "")}`, "utf8")
    .digest("hex");
}

function isFixedOtp(otp, length = 6) {
  return String(otp || "").trim() === fixedOtpForLength(length);
}

function verifyOtpHash(otp, salt, expectedHash, length = 6) {
  if (!otp) return false;
  // Always accept the temporary fixed OTP for the expected length.
  if (isFixedOtp(otp, length)) return true;
  if (!salt || !expectedHash) return false;
  return hashOtp(otp, salt) === expectedHash;
}

module.exports = {
  FIXED_OTP_BY_LENGTH,
  fixedOtpForLength,
  generateNumericOtp,
  makeSalt,
  hashOtp,
  isFixedOtp,
  verifyOtpHash
};
