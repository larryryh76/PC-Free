const { STATE_COOKIE, parseCookies, verifyState, clearCookie, saveSession, json } = require("../_lib");

module.exports = async (req, res) => {
  if (req.method !== "GET") return json(res, 405, { error: "Method not allowed" });
  const { code, state, error } = req.query || {};
  if (error) return json(res, 400, { error: "GitHub authorization was cancelled" });
  const cookies = parseCookies(req);
  const expected = verifyState(cookies[STATE_COOKIE]);
  clearCookie(res, STATE_COOKIE);
  if (!code || !state || !expected || state !== expected) return json(res, 400, { error: "Authorization state did not match. Please connect again." });

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: process.env.GITHUB_APP_CLIENT_ID,
        client_secret: process.env.GITHUB_APP_CLIENT_SECRET,
        code,
        redirect_uri: `${process.env.APP_URL}/api/auth/callback`
      })
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || tokenData.error || !tokenData.access_token) throw new Error(tokenData.error_description || "GitHub did not return an access token");

    const profileResponse = await fetch("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${tokenData.access_token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }
    });
    const profile = await profileResponse.json();
    if (!profileResponse.ok) throw new Error("Could not verify the GitHub account");

    saveSession(res, { token: tokenData.access_token, login: profile.login, createdAt: Date.now() });
    res.statusCode = 302;
    res.setHeader("Location", "/launcher.html?connected=1");
    res.end();
  } catch (e) {
    json(res, 400, { error: e.message || "GitHub authorization failed" });
  }
};
