# One tool, two designs: `create_note` and `save`

Both tools do the same job: they save a note in Workers KV.

- **Good:** [`create_note`](src/tools/create-note.ts), which the server offers.
- **Bad on purpose:** [`save`](src/examples/bad-create-note.ts), which is never registered or deployed.

The model never reads our code. It chooses a tool and fills in its arguments from the name, description and input schema alone.

## What the model sees

This is everything it learns about the bad tool:

```json
{ "name": "save", "inputSchema": { "type": "object", "properties": { "data": {} }, "required": ["data"] } }
```

| | Bad: `save` | Good: `create_note` |
| --- | --- | --- |
| **Name** | Save what? A file, a chat, a setting? | A verb and a noun, in the user's own words |
| **Description** | None | What it does, when to use it, and that it can't edit a note |
| **Input** | `data`, which can be anything | `title` and `body` with length limits, and four allowed categories |
| **Annotations** | None, so the app must guess whether it is safe | Marked as a write that only adds data |
| **Result** | `ok` | The new note's ID, title and category |

## What happens when a call is wrong

We ran both tools locally and gave each one a badly shaped call.

| | Call | Reply | Result |
| --- | --- | --- | --- |
| **Good** | `{ "note": "Call Ayesha" }` | An error saying that a title and a body are required | Nothing is saved, and the model knows what to fix |
| **Bad** | `{ "data": "Call Ayesha about the late order" }` | `ok` | The text is lost, and a damaged note is saved that makes `list_notes` fail |

The bad tool did not only fail. It reported success, so the model would tell the user that the note was saved.

## Why the good version gets called correctly more often

1. **It is easier to find.** Some apps search tool names and descriptions for the user's words. "Write a note about Ayesha's order" matches `create_note`, but shares no word with `save`.
2. **It is easier to choose.** The description says when to use the tool and what it can't do, so the model doesn't pick it to edit a note.
3. **It is easier to fill in.** Named, described fields tell the model what to send. With `data`, it has to guess.
4. **Mistakes get corrected.** A clear error lets the model fix its call and try again. `ok` hides the mistake.
5. **The next call works too.** The returned ID can go straight into `get_note` or `delete_note`.

**What we tested:** the two calls above. We did not measure how often a model picks each tool, so points 1 to 3 are reasons, not results. The prompts we try in Claude and ChatGPT after deploying will test `create_note` itself.
