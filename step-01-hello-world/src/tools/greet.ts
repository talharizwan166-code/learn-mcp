import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// One Zod schema gives us the TypeScript type, the runtime check and the JSON Schema the model sees.
const GreetInput = z.object({
	name: z
		.string()
		.trim()
		.min(1)
		.max(100)
		.describe("The name of the person to greet, as they would like to be addressed, e.g. 'Ayesha'."),
});

const GreetOutput = z.object({
	greeting: z.string().describe("The greeting message."),
});

export function registerGreet(server: McpServer): void {
	server.registerTool(
		"greet",
		{
			title: "Greet someone",
			description:
				"Greet a person by name with a short, friendly message. Use this when the user asks you to say hello to, welcome or greet someone. It does not look anything up or send the greeting anywhere; it only returns the text.",
			inputSchema: GreetInput,
			outputSchema: GreetOutput,
			// Hints for the client: this tool only computes a reply, it changes nothing.
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		async ({ name }) => {
			const output = { greeting: `Hello, ${name}! Welcome to Stockroom's MCP server.` };
			return {
				content: [{ type: "text", text: output.greeting }],
				structuredContent: output,
			};
		},
	);
}
