import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		// Each step deploys as its own Worker, so earlier steps stay live while they are graded.
		name: "learn-mcp-step-02",
		// Today's date in UTC (a local date ahead of UTC is rejected). No nodejs_compat flag:
		// Node.js compatibility is on by default for dates from 2026-08-04.
		compatibilityDate: "2026-12-22",
		entrypoint,
		env: {
			// The notes store, step 02's own KV namespace (learn-mcp-step-02-notes).
			// The code reaches it as env.NOTES. The ID is not a secret. Local dev and the
			// tests use a simulated namespace, so they never touch the real notes.
			NOTES: bindings.kv({ id: "203aad4859884decadd6080b61fdf82e" }),
		},
	},
});
