import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

const GetTimeInput = z.object({
	timezone: z
		.string()
		.trim()
		.min(1)
		.max(64)
		.optional()
		.describe(
			"An IANA time zone name such as 'Asia/Karachi', 'Europe/London' or 'America/New_York'. Leave it out to get the time in UTC.",
		),
});

const GetTimeOutput = z.object({
	timezone: z.string().describe("The IANA time zone the time is given in."),
	localTime: z.string().describe("The current date and time in that zone, as YYYY-MM-DD HH:mm:ss."),
	utcOffset: z.string().describe("The zone's offset from UTC right now, e.g. '+05:00'."),
	utcTime: z.string().describe("The same moment in UTC, as an ISO 8601 timestamp."),
});

/** Returns true if the runtime recognises the name as an IANA time zone. */
function isValidTimeZone(timeZone: string): boolean {
	try {
		new Intl.DateTimeFormat("en-US", { timeZone });
		return true;
	} catch {
		return false;
	}
}

/** Formats a moment in a time zone, without any date library. */
function describeTime(now: Date, timeZone: string): z.infer<typeof GetTimeOutput> {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hourCycle: "h23",
		timeZoneName: "longOffset",
	}).formatToParts(now);
	const part = (type: Intl.DateTimeFormatPartTypes): string =>
		parts.find((p) => p.type === type)?.value ?? "";

	// "GMT+05:00" -> "+05:00"; UTC itself is shown as plain "GMT".
	const offset = part("timeZoneName").replace("GMT", "") || "+00:00";

	return {
		timezone: timeZone,
		localTime: `${part("year")}-${part("month")}-${part("day")} ${part("hour")}:${part("minute")}:${part("second")}`,
		utcOffset: offset,
		utcTime: now.toISOString(),
	};
}

export function registerGetTime(server: McpServer): void {
	server.registerTool(
		"get_time",
		{
			title: "Get the current time",
			description:
				"Get the current date and time, either in UTC or in a given IANA time zone. Use this whenever the user asks what time or date it is somewhere. For a city, pass its IANA zone (for Lahore or Karachi use 'Asia/Karachi').",
			inputSchema: GetTimeInput,
			outputSchema: GetTimeOutput,
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				// The answer changes every second, so a repeat call is not guaranteed to return the same thing.
				idempotentHint: false,
				openWorldHint: false,
			},
		},
		async ({ timezone }) => {
			// The time is read inside the call, never cached at module level.
			const zone = timezone ?? "UTC";
			if (!isValidTimeZone(zone)) {
				// A clear, recoverable error: the model can read it and retry with a valid zone.
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `"${zone}" is not a valid IANA time zone. Use a name like "Asia/Karachi" or "Europe/London", or leave timezone out for UTC.`,
						},
					],
				};
			}
			const output = describeTime(new Date(), zone);
			return {
				content: [
					{ type: "text", text: `It is ${output.localTime} in ${output.timezone} (UTC${output.utcOffset}).` },
				],
				structuredContent: output,
			};
		},
	);
}
