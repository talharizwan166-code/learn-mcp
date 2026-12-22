import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";
import { callTool } from "./call-tool.ts";

// These tests run inside the real Workers runtime (workerd), through Cloudflare's Vitest plugin.

describe("stateless MCP server", () => {
	it("keeps 20 concurrent create_note calls apart: each reply has its own title", async () => {
		const titles = Array.from({ length: 20 }, (_, i) => `Note-${String(i + 1).padStart(2, "0")}`);

		// Fire all 20 at once, so they overlap inside the same isolate.
		const responses = await Promise.all(
			titles.map((title, i) => callTool("create_note", { title, body: `Body of ${title}` }, i + 1)),
		);

		responses.forEach((response, i) => {
			expect(response.error).toBeUndefined();
			expect(response.id).toBe(i + 1);
			expect(response.result?.isError).not.toBe(true);
			expect(response.result?.structuredContent?.title).toBe(titles[i]);
		});
		const ids = responses.map((response) => response.result?.structuredContent?.id);
		expect(new Set(ids).size).toBe(20);
	});

	it("answers 404 outside /mcp", async () => {
		const response = await exports.default.fetch("http://localhost/");
		expect(response.status).toBe(404);
	});
});
