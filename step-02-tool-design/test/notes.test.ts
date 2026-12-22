import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { callTool, type ToolCallResponse } from "./call-tool.ts";

// KV is a local simulation here, so no test touches your Cloudflare account.

const MISSING_ID = `note_${"0".repeat(32)}`;

async function create(title: string, extra: Record<string, unknown> = {}): Promise<string> {
	const response = await callTool("create_note", { title, body: `Body of ${title}`, ...extra });
	return String(response.result?.structuredContent?.id);
}

/** Bad input may come back as a tool error or a protocol error; both count as refused. */
function wasRefused(response: ToolCallResponse): boolean {
	return response.error !== undefined || response.result?.isError === true;
}

beforeEach(async () => {
	const { keys } = await env.NOTES.list();
	await Promise.all(keys.map((key) => env.NOTES.delete(key.name)));
});

describe("notes tools", () => {
	it("creates a note in KV that get_note can read back", async () => {
		const id = await create("Call Ayesha", { category: "customer" });

		expect(await env.NOTES.get(`note:${id}`)).not.toBeNull();
		const read = await callTool("get_note", { id });
		expect(read.result?.structuredContent).toMatchObject({
			id,
			title: "Call Ayesha",
			category: "customer",
			body: "Body of Call Ayesha",
		});
	});

	it("uses the category 'general' when none is given", async () => {
		const read = await callTool("get_note", { id: await create("Plain") });
		expect(read.result?.structuredContent?.category).toBe("general");
	});

	it("lists every note across pages, without the bodies", async () => {
		for (const title of ["A", "B", "C"]) await create(title);

		const first = await callTool("list_notes", { limit: 2 });
		const cursor = first.result?.structuredContent?.nextCursor;
		expect(cursor).toBeTypeOf("string");
		const second = await callTool("list_notes", { limit: 2, cursor });
		expect(second.result?.structuredContent?.nextCursor).toBeUndefined();

		const notes = [first, second].flatMap(
			(page) => page.result?.structuredContent?.notes as Array<Record<string, unknown>>,
		);
		expect(notes.map((note) => note.title).sort()).toEqual(["A", "B", "C"]);
		expect(notes.every((note) => !("body" in note))).toBe(true);
	});

	it("deletes only the chosen note", async () => {
		const keep = await create("Keep");
		const remove = await create("Remove");

		const deleted = await callTool("delete_note", { id: remove });
		expect(deleted.result?.structuredContent).toEqual({ id: remove, title: "Remove" });
		expect((await callTool("get_note", { id: remove })).result?.isError).toBe(true);
		expect((await callTool("get_note", { id: keep })).result?.isError).not.toBe(true);
	});

	it.each(["get_note", "delete_note"])(
		"%s points to list_notes when the note doesn't exist",
		async (tool) => {
			const response = await callTool(tool, { id: MISSING_ID });
			expect(response.result?.isError).toBe(true);
			expect(response.result?.content[0]?.text).toContain("list_notes");
		},
	);

	it.each([
		["create_note", { body: "No title" }],
		["create_note", { title: "   ", body: "Blank title" }],
		["create_note", { title: "x".repeat(101), body: "Title too long" }],
		["create_note", { title: "Body too long", body: "x".repeat(4001) }],
		["create_note", { title: "Bad category", body: "x", category: "invoice" }],
		["get_note", { id: "1" }],
		["list_notes", { limit: 51 }],
	])("%s refuses bad input: %j", async (tool, args) => {
		expect(wasRefused(await callTool(tool, args))).toBe(true);
		expect((await env.NOTES.list()).keys).toHaveLength(0);
	});
});

describe("errors the model can act on", () => {
	it("says how to fix a bad or missing note ID", async () => {
		for (const args of [{ id: "1" }, {}]) {
			const response = await callTool("get_note", args);
			expect(response.result?.isError).toBe(true);
			expect(response.result?.content[0]?.text).toContain("Use list_notes to find it");
		}
	});

	it("does not report a made-up cursor as 'no notes'", async () => {
		await create("Still here");
		const response = await callTool("list_notes", { cursor: "made-up" });
		expect(response.result?.isError).toBe(true);
		expect(response.result?.content[0]?.text).toContain("without a cursor");
	});

	it("still reports an empty store as a normal, empty list", async () => {
		const response = await callTool("list_notes", {});
		expect(response.result?.isError).not.toBe(true);
		expect(response.result?.structuredContent).toEqual({ notes: [] });
	});

	it.each([
		["get_note", "get", { id: MISSING_ID }, "Try once more"],
		["delete_note", "get", { id: MISSING_ID }, "safe to try once more"],
		["list_notes", "list", {}, "Try once more"],
		["list_notes", "list", { cursor: "rejected" }, "without a cursor"],
		["create_note", "put", { title: "A", body: "B" }, "Check with list_notes before you try again"],
	] as const)(
		"%s hides internal details when KV %s fails: %j",
		async (tool, method, args, advice) => {
			const log = vi.spyOn(console, "error").mockImplementation(() => {});
			const kv = vi.spyOn(env.NOTES, method).mockRejectedValue(new Error("KV internal detail"));
			try {
				const response = await callTool(tool, args);
				expect(response.result?.isError).toBe(true);
				expect(response.result?.content[0]?.text).toContain(advice);
				expect(response.result?.content[0]?.text).not.toContain("internal detail");
				expect(log).toHaveBeenCalled();
			} finally {
				kv.mockRestore();
				log.mockRestore();
			}
		},
	);
});
