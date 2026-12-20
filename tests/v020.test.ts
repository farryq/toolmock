import { describe, expect, it } from "vitest";
import { buildDemoManifest, handleJsonRpcMessage } from "../src/server.js";

describe("toolmock v0.2.0 --error-rate chaos injection", () => {
  it("injects deterministic -32099 fault when rng < errorRate", () => {
    const res = handleJsonRpcMessage(
      { jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "get_weather", arguments: { city: "NYC" } } },
      buildDemoManifest(),
      { errorRate: 0.5, random: () => 0.1 }
    );
    expect(res.response?.error?.code).toBe(-32099);
  });

  it("returns normal response when rng >= errorRate", () => {
    const res = handleJsonRpcMessage(
      { jsonrpc: "2.0", id: 10, method: "tools/call", params: { name: "get_weather", arguments: { city: "NYC" } } },
      buildDemoManifest(),
      { errorRate: 0.5, random: () => 0.9 }
    );
    expect(res.response?.error).toBeUndefined();
    expect(res.response?.result).toBeDefined();
  });
});
