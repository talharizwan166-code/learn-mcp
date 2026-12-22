// Every tool error says what went wrong and what to do next, because the model
// reads it and decides from it. isError tells the client that the call failed.

export function toolError(text: string) {
	return { isError: true, content: [{ type: "text" as const, text }] };
}

/** For get_note and delete_note, when the ID looks right but no note has it. */
export function noteNotFound(id: string) {
	return toolError(
		`No note found with ID "${id}". It may have been deleted, or created less than a minute ago and not visible here yet. Use list_notes to see valid IDs.`,
	);
}

/**
 * For an unexpected failure, such as KV being unavailable or a damaged note.
 * The details go to the Worker's logs for the developer. The model gets only
 * what it can act on, never a raw internal error.
 */
export function storageFailed(tool: string, error: unknown, whatToDo: string) {
	console.error(`${tool} failed:`, error);
	return toolError(`The notes store had a problem, so ${tool} did not finish. ${whatToDo}`);
}
