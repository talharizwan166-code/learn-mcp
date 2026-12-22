import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { getNote, Note, NoteId } from "../notes-store.ts";
import { noteNotFound, storageFailed } from "./errors.ts";

const GetNoteInput = z.object({
	id: NoteId.describe(
		"The ID of the note to read, exactly as list_notes or create_note returned it.",
	),
});

export function registerGetNote(server: McpServer): void {
	server.registerTool(
		"get_note",
		{
			title: "Read a note",
			description:
				"Get one saved note by its ID, including its full text. Use this when the user wants to read, summarize or ask about what a particular note says. If you only know the note's title or topic, use list_notes to find its ID.",
			inputSchema: GetNoteInput,
			outputSchema: Note,
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		async ({ id }) => {
			let note: Note | null;
			try {
				note = await getNote(id);
			} catch (error) {
				return storageFailed(
					"get_note",
					error,
					"Try once more. If it fails again, tell the user this note can't be read right now.",
				);
			}
			if (!note) {
				return noteNotFound(id);
			}
			return {
				content: [
					{
						type: "text",
						text: `${note.title} [${note.category}], created ${note.createdAt}\n\n${note.body}`,
					},
				],
				structuredContent: note,
			};
		},
	);
}
