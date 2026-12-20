import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { buildDemoManifest, handleJsonRpcMessage, type JsonRpcRequest, type ToolMockManifest } from "./server.js";

function argVal(args: string[], flag: string): string | undefined {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
}

function main(): void {
  const args = process.argv.slice(2);
  if (args.includes("-h") || args.includes("--help")) {
    console.log(`toolmock v0.3.0 — Local mock MCP stdio server runner for deterministic AI agent tests

Usage:
  toolmock <manifest.json> [--latency-ms 0] [--error-rate 0] [--strict-args] [--log requests.jsonl]
  toolmock init [--out toolmock.json]
  toolmock --demo [--latency-ms 0] [--error-rate 0] [--strict-args] [--log requests.jsonl]`);
    return;
  }

  if (args[0] === "init") {
    const outPath = argVal(args, "--out") ?? "toolmock.json";
    const dest = path.resolve(outPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, JSON.stringify(buildDemoManifest(), null, 2) + "\n", "utf8");
    console.log(`Wrote mock MCP manifest to ${outPath}`);
    return;
  }

  const latRaw = argVal(args, "--latency-ms");
  const globalLatencyMs = latRaw && Number.isFinite(Number(latRaw)) ? Number(latRaw) : 0;
  const errRaw = argVal(args, "--error-rate");
  const errorRate = errRaw && Number.isFinite(Number(errRaw)) ? Number(errRaw) : 0;
  const strictArgs = args.includes("--strict-args");
  const logPath = argVal(args, "--log");
  if (logPath) {
    fs.mkdirSync(path.dirname(path.resolve(logPath)), { recursive: true });
  }

  let manifest: ToolMockManifest;
  if (args.includes("--demo")) {
    manifest = buildDemoManifest();
  } else {
    const flagsWithValues = new Set(["--latency-ms", "--error-rate", "--log", "--out"]);
    const fileArg = args.find((a, i) => !a.startsWith("-") && !flagsWithValues.has(args[i - 1] ?? ""));
    if (!fileArg) {
      console.error("Error: provide <manifest.json>, `init`, or --demo");
      process.exitCode = 2;
      return;
    }
    manifest = JSON.parse(fs.readFileSync(path.resolve(fileArg), "utf8")) as ToolMockManifest;
  }

  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let req: JsonRpcRequest;
    try {
      req = JSON.parse(trimmed) as JsonRpcRequest;
    } catch {
      process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) + "\n");
      return;
    }
    if (logPath) {
      fs.appendFileSync(path.resolve(logPath), JSON.stringify({ ts: new Date().toISOString(), method: req.method, params: req.params }) + "\n", "utf8");
    }
    const { response, delayMs } = handleJsonRpcMessage(req, manifest, { globalLatencyMs, errorRate, strictArgs });
    if (!response) return;
    const emit = () => process.stdout.write(JSON.stringify(response) + "\n");
    if (delayMs > 0) setTimeout(emit, delayMs);
    else emit();
  });
}

main();
