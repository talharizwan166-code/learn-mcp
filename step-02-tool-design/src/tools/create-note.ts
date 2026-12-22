import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { createNote, NoteCategory, NoteSummary } from "../notes-store.ts";
import { storageFailed } from "./errors.ts";

const CreateNoteInput = z.object({
	title: z
		.string({ error: "a short title is required and cannot be blank." })
		.trim()
		.min(1, { error: "a short title is required and cannot be blank." })
		.max(100)
		.describe(
			"A short title that will make the note easy to find in a list, up to 100 characters.",
		),
	body: z
		.string({ error: "the text of the note is required and cannot be blank." })
		.trim()
		.min(1, { error: "the text of the note is required and cannot be blank." })
		.max(4000)
		.describe("The full text of the note, up to 4,000 characters."),
	category: NoteCategory.default("general").describe(
		"What the note is about: 'customer', 'supplier' or 'order' if it is mainly about one of those, otherwise 'general'. Defaults to 'general'.",
	),
});

export function registerCreateNote(server: McpServer): void {
	server.registerTool(
		"create_note",
		{
			title: "Create a note",
			description:
				"Save something the user wants written down as a new note, and return its ID. Use this whenever the user asks to write down, note, save or record something, such as 'write this down for me', even if they don't say 'note'. Each call adds a separate note; it cannot edit or replace an existing one.",
			inputSchema: CreateNoteInput,
			outputSchema: NoteSummary,
			// It only adds data, so it isn't destructive. A repeat call would save a second copy, so it isn't idempotent.
			annotations: {
				readOnlyHint: false,
				destructiveHint: false,
				idempotentHint: false,
				openWorldHint: false,
			},
		},
		async (input) => {
			try {
				// The model already has the body it just sent, so only the summary goes back.
				const { body: _body, ...summary } = await createNote(input);
				return {
					content: [
						{
							type: "text",
							text: `Created note "${summary.title}" [${summary.category}] with ID ${summary.id}.`,
						},
					],
					structuredContent: summary,
				};
			} catch (error) {
				// Not "try again": if the save did go through, a retry would add a second copy.
				return storageFailed(
					"create_note",
					error,
					"The note may or may not have been saved. Check with list_notes before you try again, so it isn't saved twice.",
				);
			}
		},
	);
}
