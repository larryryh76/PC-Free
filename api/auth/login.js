const crypto = require("node:crypto");
const { STATE_COOKIE, setCookie, json, signState } = require("../_lib");

module.exports = (req, res) => {
  if (req.method !== "GET") return json(res, 405, { error: "Method not allowed" });
  const clientId = process.env.GITHUB_APP_CLIENT_ID;
  if (!clientId) return json(res, 500, { error: "GitHub App Client ID is not configured" });
  const state = crypto.randomBytes(24).toString("hex");
  setCookie(res, STATE_COOKIE, signState(state), 600);
  const callback = `${process.env.APP_URL}/api/auth/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callback,
    state
  });
  res.statusCode = 302;
  res.setHeader("Location", `https://github.com/login/oauth/authorize?${params}`);
  res.end();
};
