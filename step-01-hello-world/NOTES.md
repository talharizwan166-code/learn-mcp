# Step 01 notes: Hello World: A Minimal Remote MCP Server on Cloudflare

Live server: https://learn-mcp-step-01.<your-subdomain>.workers.dev/mcp
Route: Semester edition / On my own / FDE Hackathon   (keep one)
Hours: in class ___ · at home ___ · total ___

## What I built and how to run it

A remote MCP server on Cloudflare Workers, served over Streamable HTTP at `/mcp`, with two read-only tools:

- `greet`: takes a required `name` and returns a friendly greeting.
- `get_time`: takes an optional IANA `timezone` (UTC if left out) and returns the current time. An unknown zone returns a clear tool error the model can recover from.

How it is put together:

- `src/index.ts` creates the handler once, at module level, with Cloudflare's stateless `createMcpHandler` from `agents/mcp/server`. It holds only configuration, never request data.
- `src/server.ts` is the factory the handler calls on every request. It builds a new `McpServer` (MCP SDK v2, `@modelcontextprotocol/server`) and registers the tools, so nothing about one request is kept for the next.
- `src/tools/` has one file per tool, each with a Zod 4 input and output schema.

Versions are pinned in `package.json`: `agents` 0.37.0 with `@modelcontextprotocol/server` 2.4.0 (the version `agents` lists as its peer dependency), `cf` 1.1.0 and TypeScript 7. You need Node.js 24.22.1 or later.

Run these from inside `step-01-hello-world/`.

**Install** (once, and again after changing dependencies):

```bash
npm install
```

**Run locally and inspect:**

```bash
npm run dev                                    # cf dev: prints a Local: address
npx @modelcontextprotocol/inspector@2.19.0     # in a second terminal
```

In the Inspector, choose Streamable HTTP and connect to the `Local:` address plus `/mcp`, then list and call the tools.

**Check and test:**

```bash
npm run typecheck   # cf workers types && tsc (type-check only, no output files)
npm test            # Vitest in the Workers runtime, through @cloudflare/vitest-plugin
```

`test/stateless.test.ts` sends 20 concurrent `greet` calls with different names and checks that each reply carries only its own name. It also checks that paths other than `/mcp` return 404.

**Deploy:**

```bash
npx cf auth login   # once; approve in the browser
npm run deploy      # cf deploy
```

The deploy prints the Worker's address. The MCP URL for Claude and ChatGPT is that address plus `/mcp`. To check the live server without a client:

```bash
npx @modelcontextprotocol/inspector@2.19.0 --cli https://learn-mcp-step-01.<your-subdomain>.workers.dev/mcp --method tools/list
```

## My decisions

<!-- In your own words: the choices you made and why, including anything Claude proposed that you changed, refused or fixed. -->

## Practice

Practice:

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:
