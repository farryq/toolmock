# toolmock

[![npm version](https://img.shields.io/npm/v/@farryq/toolmock.svg)](https://www.npmjs.com/package/@farryq/toolmock)
[![CI](https://github.com/farryq/toolmock/actions/workflows/ci.yml/badge.svg)](https://github.com/farryq/toolmock/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Zero-dependency **local mock MCP stdio server runner** — serve deterministic JSON-RPC 2.0 tool responses, `{{arg}}` template interpolation, latency & chaos error simulation from a JSON manifest in CI.

## Quick Start

```bash
# Scaffold a starter mock MCP manifest
npx @farryq/toolmock init --out toolmock.json

# Run as a stdio MCP server (drop-in for Claude Code, Cursor & mcpbench)
npx @farryq/toolmock toolmock.json --latency-ms 20

# Inject chaos faults (JSON-RPC -32099), enforce required args & record JSONL request logs in CI
npx @farryq/toolmock toolmock.json --error-rate 0.1 --strict-args --log requests.jsonl

# Benchmark your mock with @farryq/mcpbench
npx @farryq/mcpbench --cmd "npx -y @farryq/toolmock --demo"
```

## GitHub Actions

```yaml
- uses: farryq/toolmock@v0.4.0
  with:
    manifest: toolmock.json
    strict-args: "true"
```

## Related Tools

- [`@farryq/mcpdiff`](https://github.com/farryq/mcpdiff) — MCP tools/list snapshot diff & rug-pull detector
- [`@farryq/toolbudget`](https://github.com/farryq/toolbudget) — MCP tool-count & schema token budget gate
- [`@farryq/mcpsync`](https://github.com/farryq/mcpsync) — Cross-client MCP config converter & sync CLI

## License

MIT © farryq
