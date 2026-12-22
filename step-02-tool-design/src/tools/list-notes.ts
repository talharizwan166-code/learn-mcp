import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { listNotes, NoteSummary } from "../notes-store.ts";
import { storageFailed, toolError } from "./errors.ts";

const ListNotesInput = z.object({
	limit: z
		.number()
		.int()
		.min(1)
		.max(50)
		.default(20)
		.describe("The most notes to return in one call, from 1 to 50. Defaults to 20."),
	cursor: z
		.string()
		.min(1)
		.max(1024)
		.optional()
		.describe(
			"To get the next page, the nextCursor from the previous list_notes result. Leave it out for the first page.",
		),
});

const ListNotesOutput = z.object({
	notes: z.array(NoteSummary).describe("The notes on this page, without their full text."),
	nextCursor: z.string().optional().describe("Present only when there are more notes to list."),
});

export function registerListNotes(server: McpServer): void {
	server.registerTool(
		"list_notes",
		{
			title: "List notes",
			description:
				"List the saved notes, showing each note's ID, title, category and creation time. Use this when the user asks what notes they have, or to find the ID of a note they mention by title or topic. It does not return the text of the notes (use get_note for that), does not search inside them, and does not sort them by date.",
			inputSchema: ListNotesInput,
			outputSchema: ListNotesOutput,
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		async ({ limit, cursor }) => {
			let output: z.infer<typeof ListNotesOutput>;
			try {
				output = await listNotes(limit, cursor);
			} catch (error) {
				return storageFailed(
					"list_notes",
					error,
					cursor
						? "The cursor may be wrong or out of date. Call list_notes again without a cursor to start from the first page."
						: "Try once more. If it fails again, tell the user their notes can't be listed right now.",
				);
			}
			// An empty last page after a cursor usually means the cursor is wrong or out of date.
			// Reported as a success, it could be read as "the user has no notes".
			if (cursor && output.notes.length === 0 && !output.nextCursor) {
				return toolError(
					"No notes were found after this cursor, so it may be wrong or out of date. This does not mean there are no notes. Call list_notes again without a cursor to start from the first page.",
				);
			}
			const lines = output.notes.map(
				(note) => `- ${note.title} [${note.category}] (${note.id}, ${note.createdAt})`,
			);
			const heading =
				output.notes.length === 0 ? "No notes on this page." : `${output.notes.length} note(s):`;
			const more = output.nextCursor
				? [`There are more notes. Next cursor: ${output.nextCursor}`]
				: [];
			return {
				content: [{ type: "text", text: [heading, ...lines, ...more].join("\n") }],
				structuredContent: output,
			};
		},
	);
}
