import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { createNote } from "../notes-store.ts";

// DELIBERATELY BAD: an example of how NOT to design a tool. Never register it in
// server.ts. It does the same job as ../tools/create-note.ts, and TOOL-COMPARISON.md
// in the step folder explains each mistake.

export function registerBadCreateNote(server: McpServer): void {
	server.registerTool(
		// Mistake 1: a vague name. Save what, and where?
		"save",
		{
			// Mistake 2: no title, description or annotations, so the model and the app must guess.
			// Mistake 3: a schema that accepts anything and explains nothing.
			inputSchema: z.object({ data: z.any() }),
		},
		async ({ data }) => {
			await createNote({ title: data?.title, body: data?.body, category: data?.category });
			// Mistake 4: no ID and no details, so the model can't refer to the note or notice a problem.
			return { content: [{ type: "text", text: "ok" }] };
		},
	);
}
