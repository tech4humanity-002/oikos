export const MCP12_BASE = "https://mcp-001-mcp-12.tech4humanity.net";
export const MCP12_RESOURCE = MCP12_BASE + "/mcp";
export const OIKOS_ORIGIN = "https://tech4humanity-002.github.io";
export const OIKOS_CALLBACK = "https://tech4humanity-002.github.io/oikos/oauth/callback.html";
export const OIKOS_SCOPES = ["github:repo-metadata:read", "github:repo-metadata:write"];

function base64Url(bytes) {
  let binary = "";
  for (const value of bytes) binary += String.fromCharCode(value);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function randomUrlSafe(size = 32) {
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return base64Url(bytes);
}

export async function createPkcePair() {
  const verifier = randomUrlSafe(48);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return { verifier, challenge: base64Url(new Uint8Array(digest)) };
}

export function buildAuthorizationUrl({ clientId, state, challenge }) {
  const url = new URL("/oauth/authorize", MCP12_BASE);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", OIKOS_CALLBACK);
  url.searchParams.set("scope", OIKOS_SCOPES.join(" "));
  url.searchParams.set("resource", MCP12_RESOURCE);
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url;
}

async function jsonResponse(response, label) {
  const text = await response.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { message: text }; }
  if (!response.ok) throw new Error(label + " HTTP " + response.status + ": " + (data.message || data.error || response.statusText));
  return data;
}

export async function registerOikosClient(fetcher = fetch) {
  const response = await fetcher(MCP12_BASE + "/oauth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({
      client_name: "OIKOS Repository Metadata",
      redirect_uris: [OIKOS_CALLBACK],
      token_endpoint_auth_method: "none",
      scope: OIKOS_SCOPES.join(" "),
    }),
  });
  const data = await jsonResponse(response, "MCP-12 client registration");
  const granted = new Set(String(data.scope || "").split(/\s+/).filter(Boolean));
  if (!data.client_id || OIKOS_SCOPES.some(scope => !granted.has(scope))) {
    throw new Error("MCP-12 did not register both required GitHub scopes.");
  }
  return data;
}

export async function exchangeCode({ code, verifier, clientId, redirectUri = OIKOS_CALLBACK }, fetcher = fetch) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId,
    code,
    redirect_uri: redirectUri,
    code_verifier: verifier,
    resource: MCP12_RESOURCE,
  });
  const response = await fetcher(MCP12_BASE + "/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json" },
    body,
  });
  const data = await jsonResponse(response, "MCP-12 token exchange");
  const granted = new Set(String(data.scope || "").split(/\s+/).filter(Boolean));
  if (!data.access_token || data.token_type !== "Bearer" || OIKOS_SCOPES.some(scope => !granted.has(scope))) {
    throw new Error("MCP-12 token did not contain the required GitHub permissions.");
  }
  return data;
}

export async function mcpRequest(accessToken, method, params = {}, fetcher = fetch) {
  const response = await fetcher(MCP12_RESOURCE, {
    method: "POST",
    headers: {
      "Authorization": "Bearer " + accessToken,
      "Content-Type": "application/json",
      "Accept": "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: crypto.randomUUID(), method, params }),
  });
  const data = await jsonResponse(response, "MCP-12 " + method);
  if (data.error) throw new Error("MCP-12 " + method + ": " + (data.error.message || JSON.stringify(data.error)));
  return data;
}

export async function listTools(accessToken, fetcher = fetch) {
  const data = await mcpRequest(accessToken, "tools/list", {}, fetcher);
  return data.result?.tools || [];
}

export async function callTool(accessToken, name, args, fetcher = fetch) {
  const data = await mcpRequest(accessToken, "tools/call", { name, arguments: args }, fetcher);
  const result = data.result || {};
  const text = result.content?.find(item => item.type === "text")?.text;
  let receipt = {};
  try { receipt = text ? JSON.parse(text) : {}; } catch { throw new Error("MCP-12 returned a non-JSON receipt for " + name); }
  if (result.isError || receipt.classification !== "REAL") {
    throw new Error(receipt.error || receipt.reason || "MCP-12 tool did not return a REAL receipt for " + name);
  }
  return { receipt, output: receipt.output || {}, meta: result._meta || {} };
}
