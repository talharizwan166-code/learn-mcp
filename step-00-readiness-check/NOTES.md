# Step 00 notes: Are You Ready? Readiness Check

Route: FDE Hackathon
Hours: in class 1 · at home 0 · total 1

## Environment and tool versions

- Fork: `https://github.com/talharizwan166-code/learn-mcp.git` (`upstream`: `https://github.com/panaversity/learn-mcp.git`)
- Branch: `main`
- Node.js: `v26.15.0` *(Note: official Step 00 requirement is Node 24 LTS, 24.22.1+; will verify compatibility with `cf` and MCP Inspector in Step 01)*
- npm: `12.2.2`
- Git: `git version 2.56.1.windows.2`
- Python launcher (`py`): `3.14` (`python` and `python3` hit Windows Store stubs)
- Cloudflare CLI (`cf`): Not installed globally (per repo rules — installed as a devDependency per step starting in Step 01)
- Coding environment: Google Antigravity CLI 1.6.1 (Plan B — Ironclad Milestone 3: Steps 00–10, 4+ hrs/day)
- Client connectors confirmed: claude.ai / Claude Desktop and ChatGPT both allow custom remote MCP servers
- Cloud accounts pending: bootcamp-only Cloudflare Free (before Step 01) and Neon Free (before Step 05)

## Bootcamp skills self-test note (Windows)

Running `py skills\work-checker\scripts\check.py selftest` and `py skills\practice-questions\scripts\practice.py selftest` hit Windows-specific encoding/temp-path errors (`UnicodeDecodeError` decoding byte `0x85` in subprocess output for `check.py`; `FileNotFoundError` in `practice.py` temp cleanup). Neither bootcamp script was modified. Practice questions will be completed via the official web pages (`https://panaversity.github.io/learn-mcp/practice/`), and checks will be verified directly with `npm run typecheck`, `npm test`, MCP Inspector, and manual reviews.

## Seven readiness checks (Re-test: 18.5 / 21 = 88% — PASSED ≥80% bar)

1. **Git and GitHub (3.0 / 3 — 100%):** Explained fork vs clone, Git tags (`step-NN-done`), and diff review before committing/pushing to own fork (never PR to `panaversity/learn-mcp`).
2. **The terminal (2.5 / 3 — 83%):** Explained per-session env var scope in PowerShell and working inside each step folder (`step-NN-<name>/`). Clarified `npm install` vs local `npx cf dev` (dev server, not deploy).
3. **Reading TypeScript (2.0 / 3 — 67%):** Correctly rejected negative qty via Zod `.positive()` (no `fetch()` called) and identified `await` as a keyword waiting for async work. *(To re-check template literal & exact return-object reading in Step 01.)*
4. **HTTP, JSON and APIs (2.5 / 3 — 83%):** Nailed `200 OK`, `401 Unauthorized`, `404 Not Found`, `Content-Type: application/json`, and `Authorization: Bearer <token>` header. Reviewed 4 parts of an HTTP request (method, URL, headers, body).
5. **SQL basics (3.0 / 3 — 100%):** Correctly filtered `WHERE total > 100` (`150 + 250 = 400`), distinguished Primary Key vs Foreign Key, and explained `JOIN` + `org_id` tenant scoping.
6. **Keeping secrets safe (3.0 / 3 — 100%):** Nailed `.dev.vars` vs `.gitignore` (plus `.dev.vars.example`), user-run production secret updates (`npx cf workers secrets update <NAME>`), and immediate API key rotation after a leak.
7. **Working with the AI agent (2.5 / 3 — 83%):** Confirmed human-in-the-loop Git (AI edits, user diffs/commits/tags/pushes) and that step `README.md` overrides stale vendored skills. Reviewed that prompt rules are requests, not security boundaries — real least-privilege permissions and bootcamp-only accounts are required.

## Reflection

- What I learned: i learned about typscript, http and so on.
- What was hard, and how I got past it: some questions were new things for me.
- What I will learn next on my own: i will learn accourding to bootcamp part.
