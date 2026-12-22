import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { deleteNote, getNote, NoteId } from "../notes-store.ts";
import { noteNotFound, storageFailed } from "./errors.ts";

const DeleteNoteInput = z.object({
	id: NoteId.describe(
		"The ID of the note to delete, exactly as list_notes or create_note returned it.",
	),
});

const DeleteNoteOutput = z.object({
	id: NoteId.describe("The ID of the deleted note."),
	title: z.string().describe("The title of the deleted note."),
});

export function registerDeleteNote(server: McpServer): void {
	server.registerTool(
		"delete_note",
		{
			title: "Delete a note",
			description:
				"Permanently delete one saved note by its ID. Use this only when the user asks to delete or remove a particular note. It cannot be undone. If you only know the note's title or topic, use list_notes to find its ID.",
			inputSchema: DeleteNoteInput,
			outputSchema: DeleteNoteOutput,
			// Idempotent: deleting the same note twice leaves the store the same as deleting it once.
			annotations: {
				readOnlyHint: false,
				destructiveHint: true,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		async ({ id }) => {
			try {
				// KV reports success even for a key that doesn't exist, so read the note first.
				// Otherwise a wrong ID would look like a successful delete.
				const note = await getNote(id);
				if (!note) {
					return noteNotFound(id);
				}
				await deleteNote(id);
				return {
					content: [{ type: "text", text: `Deleted note "${note.title}" (${id}).` }],
					structuredContent: { id, title: note.title },
				};
			} catch (error) {
				return storageFailed(
					"delete_note",
					error,
					"The note may still exist. It is safe to try once more with the same ID. If it fails again, tell the user.",
				);
			}
		},
	);
}
