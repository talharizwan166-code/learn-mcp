import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";

// These tests run inside the real Workers runtime (workerd), through Cloudflare's
// Vitest plugin, and call the Worker's fetch handler exactly as a client would.

const PROTOCOL_VERSION = "2026-07-28";

type ToolCallResponse = {
	jsonrpc: "2.0";
	id: number;
	result?: {
		content: Array<{ type: string; text: string }>;
		structuredContent?: { greeting: string };
		isError?: boolean;
	};
	error?: { code: number; message: string };
};

/** Sends one MCP tools/call request for `greet` and returns the JSON-RPC response. */
async function callGreet(id: number, name: string): Promise<ToolCallResponse> {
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
			"mcp-name": "greet",
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method: "tools/call",
			params: {
				name: "greet",
				arguments: { name },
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

describe("stateless MCP server", () => {
	it("keeps 20 concurrent greet calls apart: each reply has its own name", async () => {
		const names = Array.from({ length: 20 }, (_, i) => `User-${String(i + 1).padStart(2, "0")}`);

		// Fire all 20 at once, so they overlap inside the same isolate.
		const responses = await Promise.all(names.map((name, i) => callGreet(i + 1, name)));

		responses.forEach((response, i) => {
			const name = names[i];
			expect(response.error, `request for ${name} failed: ${response.error?.message}`).toBeUndefined();
			// Each reply matches its own request id...
			expect(response.id).toBe(i + 1);
			expect(response.result?.isError).not.toBe(true);
			// ...and carries its own name, in both the text and the structured result...
			expect(response.result?.content[0]?.text).toContain(name);
			expect(response.result?.structuredContent?.greeting).toContain(name);
			// ...and no one else's.
			for (const other of names) {
				if (other !== name) {
					expect(response.result?.structuredContent?.greeting).not.toContain(other);
				}
			}
		});
	});

	it("answers 404 outside /mcp", async () => {
		const response = await exports.default.fetch("http://localhost/");
		expect(response.status).toBe(404);
	});
});
