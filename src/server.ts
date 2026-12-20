export interface MockToolConfig {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
  response?: unknown;
  error?: string;
  errorCode?: number;
  latencyMs?: number;
}

export interface ToolMockManifest {
  serverName?: string;
  version?: string;
  tools: MockToolConfig[];
}

export interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
}

export function interpolateTemplate(value: unknown, args: Record<string, unknown>): unknown {
  if (typeof value === "string") {
    return value.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_, key: string) =>
      args[key] !== undefined ? String(args[key]) : `{{${key}}}`
    );
  }
  if (Array.isArray(value)) {
    return value.map((item) => interpolateTemplate(item, args));
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = interpolateTemplate(v, args);
    }
    return out;
  }
  return value;
}

export function handleJsonRpcMessage(
  req: JsonRpcRequest,
  manifest: ToolMockManifest,
  options: { globalLatencyMs?: number; errorRate?: number; random?: () => number; strictArgs?: boolean } = {}
): { response: JsonRpcResponse | null; delayMs: number } {
  if (req.id === undefined) {
    return { response: null, delayMs: 0 };
  }
  const id = req.id;

  if (req.method === "initialize") {
    return {
      delayMs: 0,
      response: {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          serverInfo: {
            name: manifest.serverName ?? "toolmock",
            version: manifest.version ?? "0.1.0",
          },
          capabilities: { tools: {} },
        },
      },
    };
  }

  if (req.method === "tools/list") {
    return {
      delayMs: 0,
      response: {
        jsonrpc: "2.0",
        id,
        result: {
          tools: manifest.tools.map((t) => ({
            name: t.name,
            description: t.description ?? `Mock tool ${t.name}`,
            inputSchema: t.inputSchema ?? { type: "object", properties: {} },
          })),
        },
      },
    };
  }

  if (req.method === "tools/call") {
    const toolName = String(req.params?.name ?? "");
    const args = (req.params?.arguments ?? {}) as Record<string, unknown>;
    const tool = manifest.tools.find((t) => t.name === toolName);
    if (!tool) {
      return {
        delayMs: 0,
        response: { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown mock tool: ${toolName}` } },
      };
    }
    const delayMs = tool.latencyMs ?? options.globalLatencyMs ?? 0;
    const rate = Math.max(0, Math.min(1, options.errorRate ?? 0));
    const rng = options.random ?? Math.random;
    if (rate > 0 && rng() < rate) {
      return {
        delayMs,
        response: { jsonrpc: "2.0", id, error: { code: -32099, message: `Chaos fault injected for tool "${toolName}"` } },
      };
    }
    if (tool.error) {
      return {
        delayMs,
        response: { jsonrpc: "2.0", id, error: { code: tool.errorCode ?? -32000, message: tool.error } },
      };
    }
    if (options.strictArgs && tool.inputSchema) {
      const required = Array.isArray(tool.inputSchema.required)
        ? (tool.inputSchema.required as string[])
        : [];
      const missing = required.filter((k) => args[k] === undefined || args[k] === null);
      if (missing.length > 0) {
        return {
          delayMs,
          response: {
            jsonrpc: "2.0",
            id,
            error: {
              code: -32602,
              message: `Missing required argument(s) for "${toolName}": ${missing.join(", ")}`,
            },
          },
        };
      }
    }
    const rendered = interpolateTemplate(tool.response ?? { ok: true, tool: tool.name }, args);
    const text = typeof rendered === "string" ? rendered : JSON.stringify(rendered);
    return {
      delayMs,
      response: { jsonrpc: "2.0", id, result: { content: [{ type: "text", text }] } },
    };
  }

  return {
    delayMs: 0,
    response: { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${String(req.method)}` } },
  };
}

export function buildDemoManifest(): ToolMockManifest {
  return {
    serverName: "demo-toolmock",
    version: "0.1.0",
    tools: [
      {
        name: "get_weather",
        description: "Return deterministic weather forecast for a city",
        inputSchema: {
          type: "object",
          properties: { city: { type: "string" } },
          required: ["city"],
        },
        response: { city: "{{city}}", tempC: 22, condition: "sunny" },
      },
      {
        name: "flaky_deploy",
        description: "Simulate a deployment failure for agent retry tests",
        inputSchema: { type: "object", properties: { service: { type: "string" } } },
        error: "Simulated HTTP 503 from deploy backend",
        errorCode: -32053,
      },
    ],
  };
}
