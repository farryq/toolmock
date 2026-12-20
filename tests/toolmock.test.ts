import { describe, expect, it } from "vitest";
import { buildDemoManifest, handleJsonRpcMessage } from "../src/server.js";

describe("toolmock stdio MCP JSON-RPC handler", () => {
  it("serves initialize, tools/list, templated tools/call & chaos errors", () => {
    const manifest = buildDemoManifest();

    const init = handleJsonRpcMessage({ jsonrpc: "2.0", id: 1, method: "initialize" }, manifest);
    expect(init.response?.result).toMatchObject({ protocolVersion: "2024-11-05" });

    const list = handleJsonRpcMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" }, manifest);
    expect((list.response?.result as { tools: unknown[] }).tools.length).toBe(2);

    const call = handleJsonRpcMessage(
      { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_weather", arguments: { city: "Tokyo" } } },
      manifest
    );
    const text = (call.response?.result as { content: Array<{ text: string }> }).content[0].text;
    expect(JSON.parse(text)).toMatchObject({ city: "Tokyo", tempC: 22 });

    const err = handleJsonRpcMessage(
      { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "flaky_deploy", arguments: { service: "api" } } },
      manifest
    );
    expect(err.response?.error?.code).toBe(-32053);
  });
});
