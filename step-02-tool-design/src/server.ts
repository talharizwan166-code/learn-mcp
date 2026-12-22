import { McpServer } from "@modelcontextprotocol/server";
import { registerCreateNote } from "./tools/create-note.ts";
import { registerDeleteNote } from "./tools/delete-note.ts";
import { registerGetNote } from "./tools/get-note.ts";
import { registerListNotes } from "./tools/list-notes.ts";

/**
 * The factory: the MCP handler calls this once for EVERY request.
 *
 * It builds a brand-new McpServer each time, so nothing from one request
 * (arguments, results, who is calling) can leak into another. The notes must
 * last between calls, so they live in Workers KV (see notes-store.ts).
 */
export function createServer(): McpServer {
	const server = new McpServer({
		name: "learn-mcp-step-02",
		version: "0.1.0",
	});

	// Tools are registered on the fresh server, inside the factory.
	registerListNotes(server);
	registerGetNote(server);
	registerCreateNote(server);
	registerDeleteNote(server);

	return server;
}
