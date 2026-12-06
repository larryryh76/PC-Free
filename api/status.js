const { getSession, json, findCodespace, github, publicStatus, PORT } = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "GET") return json(res, 405, { error: "Method not allowed" });
  const session = getSession(req);
  if (!session?.token) return json(res, 401, { connected: false, error: "Connect your GitHub account first" });
  try {
    const codespace = await findCodespace(session.token);
    if (!codespace) return json(res, 404, { connected: true, error: "No Codespace was found for larryryh76/PC-Free. Create it from the repository's Code menu first." });
    let portUrl = null;
    if (codespace.state === "Available") {
      const ports = await github(`/user/codespaces/${encodeURIComponent(codespace.name)}/ports`, session.token);
      const port = (ports || []).find(p => Number(p.port) === PORT);
      if (port) portUrl = port.browser_url || null;
    }
    return json(res, 200, { ...publicStatus(codespace, portUrl), githubUser: session.login });
  } catch (e) {
    return json(res, e.status || 500, { connected: true, error: e.message });
  }
};
