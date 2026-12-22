import test from "node:test";
import assert from "node:assert/strict";
import {
  MCP12_BASE,
  MCP12_RESOURCE,
  OIKOS_CALLBACK,
  OIKOS_SCOPES,
  buildAuthorizationUrl,
  callTool,
  createPkcePair,
  exchangeCode,
  listTools,
  registerOikosClient,
} from "./mcp12-client.js";

test("PKCE creates an RFC 7636-compatible verifier and S256 challenge", async () => {
  const pair = await createPkcePair();
  assert.match(pair.verifier, /^[A-Za-z0-9_-]{64}$/);
  assert.match(pair.challenge, /^[A-Za-z0-9_-]{43}$/);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pair.verifier));
  const expected = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  assert.equal(pair.challenge, expected);
});

test("authorization URL binds the exact callback, resource, scopes, state and PKCE", () => {
  const url = buildAuthorizationUrl({ clientId: "client-1", state: "state-1", challenge: "challenge-1" });
  assert.equal(url.origin, MCP12_BASE);
  assert.equal(url.pathname, "/oauth/authorize");
  assert.equal(url.searchParams.get("redirect_uri"), OIKOS_CALLBACK);
  assert.equal(url.searchParams.get("resource"), MCP12_RESOURCE);
  assert.equal(url.searchParams.get("scope"), OIKOS_SCOPES.join(" "));
  assert.equal(url.searchParams.get("state"), "state-1");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
});

test("dynamic registration requests only GitHub read and write", async () => {
  let captured;
  const result = await registerOikosClient(async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify({ client_id: "client-1", scope: OIKOS_SCOPES.join(" ") }), { status: 201 });
  });
  assert.equal(result.client_id, "client-1");
  assert.equal(captured.url, MCP12_BASE + "/oauth/register");
  assert.deepEqual(JSON.parse(captured.options.body).redirect_uris, [OIKOS_CALLBACK]);
  assert.equal(JSON.parse(captured.options.body).scope, OIKOS_SCOPES.join(" "));
});

test("dynamic registration rejects a partial permission grant", async () => {
  await assert.rejects(
    () => registerOikosClient(async () => new Response(JSON.stringify({ client_id: "client-1", scope: "github:read" }), { status: 201 })),
    /both required GitHub scopes/,
  );
});

test("token exchange sends the verifier and validates the granted scopes", async () => {
  let captured;
  const result = await exchangeCode({ code: "auth-code", verifier: "v".repeat(64), clientId: "client-1" }, async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify({ access_token: "opaque-token", token_type: "Bearer", scope: OIKOS_SCOPES.join(" "), expires_in: 3600 }), { status: 200 });
  });
  assert.equal(result.access_token, "opaque-token");
  assert.equal(captured.url, MCP12_BASE + "/oauth/token");
  const form = new URLSearchParams(captured.options.body);
  assert.equal(form.get("code_verifier"), "v".repeat(64));
  assert.equal(form.get("redirect_uri"), OIKOS_CALLBACK);
});

test("tools/list and tools/call use the bearer token and parse the governed receipt", async () => {
  const requests = [];
  const fetcher = async (url, options) => {
    requests.push({ url, options });
    if (JSON.parse(options.body).method === "tools/list") {
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: "1", result: { tools: [{ name: "github_repo_read" }, { name: "github_repo_update" }] } }), { status: 200 });
    }
    return new Response(JSON.stringify({
      jsonrpc: "2.0",
      id: "2",
      result: {
        isError: false,
        content: [{ type: "text", text: JSON.stringify({ classification: "REAL", output: { description: "saved" } }) }],
        _meta: { receipt_id: "receipt-1" },
      },
    }), { status: 200 });
  };
  const tools = await listTools("opaque-token", fetcher);
  assert.deepEqual(tools.map(tool => tool.name), ["github_repo_read", "github_repo_update"]);
  const result = await callTool("opaque-token", "github_repo_update", { description: "saved" }, fetcher);
  assert.equal(result.output.description, "saved");
  assert.equal(result.meta.receipt_id, "receipt-1");
  assert.equal(requests[0].options.headers.Authorization, "Bearer opaque-token");
  assert.equal(requests[1].options.headers.Authorization, "Bearer opaque-token");
});

test("tool calls reject non-REAL receipts", async () => {
  await assert.rejects(
    () => callTool("opaque-token", "github_repo_update", {}, async () => new Response(JSON.stringify({
      result: { isError: true, content: [{ type: "text", text: JSON.stringify({ classification: "PARTIAL", error: "github_token_unavailable" }) }] },
    }), { status: 200 })),
    /github_token_unavailable/,
  );
});
