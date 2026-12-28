const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const { PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { getS3Client, getBucket, getS3Region, getPublicBaseUrl } = require("./s3Client");

function storageMode() {
  const m = String(process.env.S3_STORAGE || "").trim().toLowerCase();
  if (m === "s3" || m === "minio") return "s3";
  if (m === "local" || m === "disk") return "local";
  // Default to local server folder until S3 is explicitly enabled via S3_STORAGE=s3
  return "local";
}

function localRoot() {
  const configured = String(process.env.S3_LOCAL_ROOT || process.env.LOCAL_UPLOADS_DIR || "").trim();
  if (configured) return configured;
  const prodDefault = "/var/lib/chainopharma/uploads";
  try {
    if (fs.existsSync(prodDefault)) return prodDefault;
  } catch {
    /* ignore */
  }
  return path.join(__dirname, "..", "..", "uploads");
}

function publicUrlForKey(key) {
  const cleanKey = String(key || "").replace(/^\/+/, "");
  const base = getPublicBaseUrl();
  if (base) return `${base.replace(/\/+$/, "")}/${cleanKey}`;
  if (storageMode() === "local") {
    const publicApi = String(process.env.PUBLIC_API_URL || "").trim().replace(/\/+$/, "");
    if (publicApi) return `${publicApi}/media/${cleanKey}`;
    return `/media/${cleanKey}`;
  }
  const bucket = getBucket();
  const region = getS3Region();
  return `https://${bucket}.s3.${region}.amazonaws.com/${encodeURIComponent(cleanKey).replace(/%2F/g, "/")}`;
}

async function putObject({ key, body, contentType }) {
  const mode = storageMode();
  if (mode === "local") {
    const root = localRoot();
    const full = path.join(root, key);
    await fsp.mkdir(path.dirname(full), { recursive: true });
    await fsp.writeFile(full, body);
    return { key, fileUrl: publicUrlForKey(key), mode: "local" };
  }

  const s3 = getS3Client();
  const bucket = getBucket();
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType || "application/octet-stream",
      CacheControl: "public, max-age=31536000"
    })
  );
  return { key, fileUrl: publicUrlForKey(key), mode: "s3" };
}

async function getAccessUrl(key, expiresIn = 300) {
  const mode = storageMode();
  if (mode === "local") {
    // Public nginx /media/ — no signing needed
    return publicUrlForKey(key);
  }
  const s3 = getS3Client();
  const bucket = getBucket();
  const cmd = new GetObjectCommand({ Bucket: bucket, Key: key });
  return await getSignedUrl(s3, cmd, { expiresIn });
}

function localFileExists(key) {
  try {
    return fs.existsSync(path.join(localRoot(), key));
  } catch {
    return false;
  }
}

module.exports = {
  storageMode,
  localRoot,
  publicUrlForKey,
  putObject,
  getAccessUrl,
  localFileExists
};
