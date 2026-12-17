import { McpServer } from "@modelcontextprotocol/server";
import { registerGetTime } from "./tools/get-time.ts";
import { registerGreet } from "./tools/greet.ts";

/**
 * The factory: the MCP handler calls this once for EVERY request.
 *
 * It builds a brand-new McpServer each time, so nothing from one request
 * (arguments, results, who is calling) can leak into another. Anything that
 * must last between calls belongs in a store (KV, D1, Neon), never in memory.
 */
export function createServer(): McpServer {
	const server = new McpServer({
		name: "learn-mcp-step-01",
		version: "0.1.0",
	});

	// Tools are registered on the fresh server, inside the factory.
	registerGreet(server);
	registerGetTime(server);

	return server;
}
