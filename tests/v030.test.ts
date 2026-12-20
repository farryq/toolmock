import { describe, expect, it } from "vitest";
import { handleJsonRpcMessage, type ToolMockManifest } from "../src/index.js";

describe("toolmock v0.3.0", () => {
  it("rejects tools/call missing required inputSchema arguments when --strict-args is enabled", () => {
    const manifest: ToolMockManifest = {
      tools: [
        {
          name: "query",
          inputSchema: { type: "object", properties: { sql: { type: "string" } }, required: ["sql"] },
          response: { rows: [] },
        },
      ],
    };
    const bad = handleJsonRpcMessage(
      { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "query", arguments: {} } },
      manifest,
      { strictArgs: true }
    );
    expect(bad.response?.error?.code).toBe(-32602);
    expect(bad.response?.error?.message).toContain("sql");

    const ok = handleJsonRpcMessage(
      { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "query", arguments: { sql: "SELECT 1" } } },
      manifest,
      { strictArgs: true }
    );
    expect(ok.response?.error).toBeUndefined();
  });
});
