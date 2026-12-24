# Audit findings (commit 5a43201, 24 Dec 2026)
Passed at audit time: type-check, build, all 25 verify suites.
P0
- Real-looking name and birth details in server.ts demo profile; check App.tsx initial
  profiles too. Replace with fictitious data. Old values remain in git history.
- npm audit: vite (critical), ws, dompurify (high). Dev server binds 0.0.0.0.
- server.ts lists gemini-2.0-flash (shut down 1 June 2026) and gemini-2.5-flash
  (limited to earlier users). Candidates: gemini-3.8-flash, gemini-3.6-flash. Re-check
  https://ai.google.dev/gemini-api/docs/deprecations before changing.
P1
- Dockerfile sets no HOST, so production binds 127.0.0.1 (binding checked locally; Docker not run).
- README volume path /var/lib/jyotishyam differs from Dockerfile /app/data.
- No rate limit on chart, synastry, /v1/*, rag, gochara routes.
P2
- Very large files (SampoornaJathakamView.tsx, App.tsx) and a 739 kB chunk.
UI
- Header and chips take about a third of a phone screen; much text at 11px or smaller;
  many targets under 44px; ungrouped tools; similar names; repeated icons.
