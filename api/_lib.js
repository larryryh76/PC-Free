const crypto = require("node:crypto");

const COOKIE = "pcfree_session";
const STATE_COOKIE = "pcfree_oauth_state";
const REPO = "larryryh76/PC-Free";
const PORT = 8006;

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return crypto.createHash("sha256").update(secret).digest();
}

function cookieOptions(maxAge) {
  return `Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function parseCookies(req) {
  return Object.fromEntries((req.headers.cookie || "").split(";").map(v => v.trim()).filter(Boolean).map(v => {
    const i = v.indexOf("=");
    return [v.slice(0, i), decodeURIComponent(v.slice(i + 1))];
  }));
}

function seal(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", secretKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(v => v.toString("base64url")).join(".");
}

function unseal(value) {
  try {
    const [iv, tag, encrypted] = value.split(".").map(v => Buffer.from(v, "base64url"));
    const decipher = crypto.createDecipheriv("aes-256-gcm", secretKey(), iv);
    decipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8"));
  } catch {
    return null;
  }
}

function signState(value) {
  const mac = crypto.createHmac("sha256", secretKey()).update(value).digest("base64url");
  return `${value}.${mac}`;
}

function verifyState(value) {
  if (!value || !value.includes(".")) return null;
  const i = value.lastIndexOf(".");
  const raw = value.slice(0, i);
  const expected = signState(raw).slice(raw.length + 1);
  const actual = value.slice(i + 1);
  const a = Buffer.from(actual);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? raw : null;
}

function setCookie(res, name, value, maxAge) {
  const previous = res.getHeader("Set-Cookie");
  const next = `${name}=${encodeURIComponent(value)}; ${cookieOptions(maxAge)}`;
  res.setHeader("Set-Cookie", previous ? [].concat(previous, next) : next);
}

function clearCookie(res, name) {
  setCookie(res, name, "", 0);
}

function getSession(req) {
  const value = parseCookies(req)[COOKIE];
  return value ? unseal(value) : null;
}

function saveSession(res, session) {
  setCookie(res, COOKIE, seal(session), 60 * 60 * 24 * 7);
}

function clearSession(res) {
  clearCookie(res, COOKIE);
}

function json(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

async function github(path, token, options = {}) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {})
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.message || `GitHub API error (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return body;
}

async function findCodespace(token) {
  // Codespaces belong to the authenticated user. List that user's Codespaces
  // and select the one created from this repository.
  const result = await github("/user/codespaces?per_page=100", token);
  const spaces = result.codespaces || [];
  return spaces.find(c =>
    c.repository?.full_name?.toLowerCase() === REPO.toLowerCase() ||
    (c.repository?.name?.toLowerCase() === "pc-free" &&
     c.repository?.owner?.login?.toLowerCase() === "larryryh76")
  ) || null;
}

function publicStatus(codespace, portUrl) {
  return {
    connected: true,
    repository: REPO,
    name: codespace.name,
    state: codespace.state,
    webUrl: codespace.web_url || null,
    desktopUrl: portUrl || null,
    ready: codespace.state === "Available" && Boolean(portUrl)
  };
}

module.exports = {
  COOKIE, STATE_COOKIE, REPO, PORT, parseCookies, signState, verifyState,
  setCookie, clearCookie, getSession, saveSession, clearSession, json,
  github, findCodespace, publicStatus
};
