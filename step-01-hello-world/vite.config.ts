import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite-plus";

export default defineConfig({
	plugins: [cloudflare()],
	// Used by `npm run format` (vp fmt). Type-checking is done by `npm run typecheck` (tsc).
	fmt: { useTabs: true },
});
