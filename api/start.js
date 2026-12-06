const { getSession, json, findCodespace, github } = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  const session = getSession(req);
  if (!session?.token) return json(res, 401, { error: "Connect your GitHub account first" });
  try {
    const codespace = await findCodespace(session.token);
    if (!codespace) return json(res, 404, { error: "No Codespace was found for larryryh76/PC-Free. Create it from the repository's Code menu first." });
    if (codespace.state === "Available" || codespace.state === "Starting") {
      return json(res, 200, { accepted: true, state: codespace.state, name: codespace.name });
    }
    await github(`/user/codespaces/${encodeURIComponent(codespace.name)}/start`, session.token, { method: "POST" });
    return json(res, 202, { accepted: true, state: "Starting", name: codespace.name });
  } catch (e) {
    return json(res, e.status || 500, { error: e.message });
  }
};
