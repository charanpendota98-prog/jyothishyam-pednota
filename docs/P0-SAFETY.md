# P0 భద్రతా మరమ్మతులు (24 Dec 2026)

సమీక్ష (audit) లో వచ్చిన P0 అంశాలు — ఇవి **ముగిసినవి**. ప్రతి మార్పుకూ
`npm run verify:p0` లో గేట్ ఉంది, కాబట్టి తిరిగి పాడైపోతే CI ఎరుపు అవుతుంది.

## 1. వ్యక్తిగత డేటా — ఉదాహరణ ప్రొఫైల్స్ ఇప్పుడు పూర్తిగా కల్పితం

| ముందు | ఇప్పుడు |
|---|---|
| `charan-telugu-jathakam` — నిజమైన పేరు, 1998-05-14 08:45, హైదరాబాద్ | `demo-1…demo-4` — “ఉదాహరణ జాతకం N”, 1990-01-01 / 1985-06-15 / 1978-11-20 / 2001-03-08 |
| `srinivas-visakhapatnam`, `lakshmi-vijayawada`, `swami-vivekananda-archive` | అదే కల్పిత గుంపులో కలిపేశాం |

- `server.ts` (`SEED_PROFILES`), `src/App.tsx` (`INITIAL_PROFILES`) — రెండూ ఒకేలా.
- `ReaderBirthDetails.tsx` placeholder లోని వ్యక్తిగత పేరు తీసేశాం.
- గోల్డెన్ ఫిక్స్చర్ లేబుళ్లు, `docs/AUDIT.md`, డిప్లాయ్ ఉదాహరణల్లోని పేర్లు → “reference chart” / `pandit`.
- **గమనిక:** పాత విలువలు **git history లో ఇంకా ఉన్నాయి** (ఉదా. `5a43201`).
  రిపోజిటరీని పబ్లిక్‌గా ఉంచితే అవి `git log` లో కనిపిస్తాయి. పూర్తిగా తొలగించాలంటే
  చరిత్రను మళ్లీ రాయాలి (force-push) — అది వేరే నిర్ణయం.

## 2. Dependencies — `npm audit` ఇప్పుడు 0

| ప్యాకేజీ | ముందు | ఇప్పుడు | ఏమిటి |
|---|---|---|---|
| `vite` | 8.3.5 | **8.4.6** | network-exposed dev server RCE (critical) |
| `dompurify` | 3.4.17 | **3.5.2** | SAFE_FOR_TEMPLATES bypass (high) |
| `ws` | 8.23.4 | 8.23.4 (audit clean) | memory-exhaustion DoS (high) |

`npm audit fix` (breaking change లేకుండా) తో మూడూ పరిష్కారం.

## 3. Dev server ఇప్పుడు 127.0.0.1 పైనే

`server.ts` డిఫాల్ట్: `process.env.HOST || '127.0.0.1'` — dev లోనూ. బయటికి /
కంటైనర్‌కు తెరవాలంటే స్పష్టంగా `HOST=0.0.0.0` ఇవ్వాలి. `npm run app` ఇప్పటికే
127.0.0.1 వాడుతుంది.

## 4. Gemini — ఉనికిలో లేని పేర్లు పోయాయి, నిశ్శబ్ద ఫాల్‌బ్యాక్ పోయింది

- `gemini-2.0-flash` (2026-06-01 shutdown) జాబితా నుంచి తీసేశాం.
- నిర్ధారిత మోడల్ `gemini-2.5-flash`; కొత్తది కావాలంటే `GEMINI_MODEL` env.
  **మోడల్ పేరు Google deprecation/models పేజీలో సరిచూసిన తర్వాతే ఇవ్వాలి.**
- UI లో “Gemini 3.8 Flash” అనే ఉనికిలో లేని పేరు పోయింది; ఇప్పుడు సర్వర్ చెప్పిన
  మోడల్ పేరే (`Gemini (gemini-2.5-flash)`) కనిపిస్తుంది.
- AI పనిచేయనప్పుడు API `aiFallbackReason` (`no-api-key` / `model-error` /
  `empty-model-response`) ఇస్తుంది; UI లో ⚠️ “ఈ విశ్లేషణ శాస్త్ర గణన నుంచి వచ్చింది,
  AI రాసినది కాదు” అని స్పష్టంగా కనిపిస్తుంది.

## P1 అంశాలు (ఇప్పుడు పూర్తి — `docs/P1-DEPLOY.md`)

- ~~Dockerfile లో `ENV HOST=0.0.0.0` లేదు~~ — **P1 లో కలిపాం** (బేర్-మెటల్ డిఫాల్ట్ 127.0.0.1 నే).
- ~~README volume `/var/lib/jyotishyam` vs Dockerfile `/app/data`~~ — **P1 లో `/app/data` కి కలిపాం**.
- ~~`chart/calculate`, `chart/synastry`, `gochara`, `rag/search`, `panchanga`, `calendar`,
  `festivals` రూట్లకు rate limit లేదు~~ — **P1 లో కలిపాం** (`CALC_RATE_LIMIT_PER_MIN`, `RAG_RATE_LIMIT_PER_MIN`).
