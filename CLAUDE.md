# Project rules: Jyotishyam (Telugu-first Vedic astrology)

Stack: React 19, Vite, Tailwind 4, Express, TypeScript. Engines in src/engine, views in
src/components, in-app agents in src/agents, API in server.ts.
Read first: README.md, docs/ARCHITECTURE.md, docs/AUDIT.md, plan/.

## Non-negotiable
1. Show a plan and wait for approval before editing. One phase at a time, small commits.
2. Calculations are deterministic. An LLM never computes positions, dashas, tithi or muhurta.
3. Never change src/engine output during UI work. An engine change needs a failing test first
   and a cited source.
4. Never invent a shloka, chapter number, rule, accuracy figure or test result.
5. No fear language or guarantees about health, death, money, marriage or career.
6. No real person's birth data in code, fixtures, screenshots or commits.
7. Never weaken or delete a test to make it pass.

## Done means
npm run lint, npm run verify, npm run build all pass; UI changes checked at 390px and 1366px.
Report what failed or was not checked.
