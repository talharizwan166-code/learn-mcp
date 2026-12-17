// Import from agents/mcp/server: the stateless handler for MCP SDK v2.
// (agents/mcp exports an older createMcpHandler for SDK v1 that is deprecated.)
import { createMcpHandler } from "agents/mcp/server";
import { createServer } from "./server.ts";

// Created once, when the Worker starts, and reused by every request.
// That is safe because it holds only configuration (the route and the default
// CORS and origin checks), never request data: for each request it calls
// createServer() to build a fresh McpServer.
const mcpHandler = createMcpHandler(createServer, { route: "/mcp" });

export default {
	fetch(request, env, ctx): Promise<Response> | Response {
		const { pathname } = new URL(request.url);
		if (pathname === "/mcp") {
			return mcpHandler(request, env, ctx);
		}
		return new Response("Not found. This MCP server answers at /mcp.\n", { status: 404 });
	},
} satisfies ExportedHandler;
