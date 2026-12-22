import { exports } from "cloudflare:workers";
import { expect } from "vite-plus/test";

// Calls the Worker's fetch handler exactly as an MCP client would.

const PROTOCOL_VERSION = "2026-07-28";

export type ToolCallResponse = {
	jsonrpc: "2.0";
	id: number;
	result?: {
		content: Array<{ type: string; text: string }>;
		// Each tool has its own output shape, so the tests narrow this where they use it.
		structuredContent?: Record<string, unknown>;
		isError?: boolean;
	};
	error?: { code: number; message: string };
};

/** Sends one MCP tools/call request and returns the JSON-RPC response. */
export async function callTool(
	name: string,
	args: Record<string, unknown>,
	id = 1,
): Promise<ToolCallResponse> {
	const response = await exports.default.fetch("http://localhost/mcp", {
		method: "POST",
		headers: {
			// A real HTTP client always sends Host; calling the Worker directly does not, and the
			// handler rejects a request without one (its DNS-rebinding protection).
			host: "localhost",
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			// Since the 2026-07-28 spec, every request describes itself: no session, no handshake.
			"mcp-protocol-version": PROTOCOL_VERSION,
			"mcp-method": "tools/call",
			"mcp-name": name,
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method: "tools/call",
			params: {
				name,
				arguments: args,
				_meta: {
					"io.modelcontextprotocol/protocolVersion": PROTOCOL_VERSION,
					"io.modelcontextprotocol/clientCapabilities": {},
					"io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
				},
			},
		}),
	});
	expect(response.status).toBe(200);

	// The handler may answer as plain JSON or as a short SSE stream; accept both.
	const body = await response.text();
	if (response.headers.get("content-type")?.includes("text/event-stream")) {
		const data = body
			.split("\n")
			.filter((line) => line.startsWith("data:"))
			.map((line) => line.slice("data:".length).trim())
			.at(-1);
		return JSON.parse(data ?? "{}") as ToolCallResponse;
	}
	return JSON.parse(body) as ToolCallResponse;
}
