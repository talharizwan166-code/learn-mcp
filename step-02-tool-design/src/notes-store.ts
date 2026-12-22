import { env } from "cloudflare:workers";
import { z } from "zod";

// The only file that talks to KV. The tools call these functions, so the store
// can change later without touching any tool.

export const NoteCategory = z.enum(["customer", "supplier", "order", "general"]);

// A strict pattern means an invented ID such as "1" is rejected before KV is read.
const NOTE_ID_HELP =
	"must be a full note ID (note_ followed by 32 characters), copied exactly from list_notes or create_note. Use list_notes to find it.";
export const NoteId = z
	.string({ error: NOTE_ID_HELP })
	.regex(/^note_[0-9a-f]{32}$/, { error: NOTE_ID_HELP });

export const NoteSummary = z.object({
	id: NoteId.describe("The note's ID. Pass it to get_note or delete_note."),
	title: z.string().describe("The note's title."),
	category: NoteCategory.describe("What the note is about."),
	createdAt: z.string().describe("When the note was created, as an ISO 8601 timestamp in UTC."),
});

export const Note = NoteSummary.extend({
	body: z.string().describe("The full text of the note."),
});

export type NoteSummary = z.infer<typeof NoteSummary>;
export type Note = z.infer<typeof Note>;

const KEY_PREFIX = "note:";

export async function createNote(input: Pick<Note, "title" | "body" | "category">): Promise<Note> {
	const summary: NoteSummary = {
		id: `note_${crypto.randomUUID().replaceAll("-", "")}`,
		title: input.title,
		category: input.category,
		createdAt: new Date().toISOString(),
	};
	const note: Note = { ...summary, body: input.body };
	// The summary is also saved as KV metadata. A KV list returns metadata but not
	// values, so listing takes one read instead of one read per note.
	await env.NOTES.put(KEY_PREFIX + note.id, JSON.stringify(note), { metadata: summary });
	return note;
}

export async function getNote(id: string): Promise<Note | null> {
	const value = await env.NOTES.get(KEY_PREFIX + id, "json");
	return value === null ? null : Note.parse(value);
}

export async function listNotes(
	limit: number,
	cursor?: string,
): Promise<{ notes: NoteSummary[]; nextCursor?: string }> {
	const page = await env.NOTES.list({ prefix: KEY_PREFIX, limit, cursor });
	return {
		notes: page.keys.map((key) => NoteSummary.parse(key.metadata)),
		...(page.list_complete ? {} : { nextCursor: page.cursor }),
	};
}

export async function deleteNote(id: string): Promise<void> {
	await env.NOTES.delete(KEY_PREFIX + id);
}
