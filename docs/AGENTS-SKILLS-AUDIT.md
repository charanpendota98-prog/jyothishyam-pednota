# యాప్ Agents & Skills — లోతైన ఆడిట్ మరియు విస్తరణ (v1.3.0)

_తేదీ: 2026-12-22 · బ్రాంచ్: `arena/dd023471-jyothishyam-pednota` · లక్ష్యం: ఉన్న వ్యవస్థను పునర్నిర్మించకుండా పెంచడం_

## 1. మొదట ఏమి ఉంది (ఆడిట్ ఫలితం)

`src/agents/` లో 6 ఏజెంట్లు, 15 skills, 8 workflows ఉన్నాయి — అన్నీ **గణన ఆధారితం**
(`deterministic-engine-agents`). LLM ఆధారాలు లేవు; ప్రతి ఫలితం `Evidence` రికార్డులతో
వస్తుంది, `review` skill సమగ్రతను తనిఖీ చేస్తుంది.

| భాగం | మొదటి స్థితి | గమనిక |
|---|---|---|
| `catalog.ts` | v1.2.0 · 6 agents · 15 skills · 8 workflows | skills కి `{en, te}` పేర్లు, వివరణలు, dependencies |
| `runtime.ts` | 65 పంక్తులు | తరంగాల వారీగా అమలు; ఒక skill విఫలమైతే దానిపై ఆధారపడినవి `skipped` |
| `orchestrator.ts` | 195 పంక్తులు | chart → ఎంచుకున్న skills → synthesis → review |
| `validation.ts` | allowlist పార్సర్ | తెలియని ఫీల్డ్స్ (notes తో సహా) విస్మరించబడతాయి |
| `router.ts` | `/api/agents/catalog`, `/api/agents/run` | per-process 60 req/min, ఒకేసారి 2 రన్‌లు |
| `advancedSkills.ts` | 5 skills | provenance, strength, ashtakavarga, transits, sensitivity |

**ఏమి లేదు (అంతరం):** పంచాంగ/ముహూర్త విండోలు, గ్రంథాధార పరిహారాలు, ప్రశ్న/నామకరణ/వాస్తు
సాధనలు, సులభ తెలుగు వివరణ, భయ భాష తనిఖీ, PDF/WhatsApp షేర్ సారాంశం — ఇవే ఈ విస్తరణలో
కలిపిన ఆరు skills.

**ఇంజిన్‌లు ఉన్నాయా?** ఉన్నాయి — కొత్త గణన రాయలేదు, ఉన్నవాటిని మాత్రమే వాడాం:

| ఇంజిన్ | ఫంక్షన్ | వాడిన చోటు |
|---|---|---|
| `muhurtaEngine.ts` | `searchFavorableMuhurtas`, `evaluateDateMuhurta` | `panchanga_muhurta` |
| `annualMuhurtaEngine.ts` | `searchYearMuhurta`, `todaysMuhurtaAdvice` | (వార్షిక విండోలకు అందుబాటులో; ఇప్పుడు 60 రోజుల శోధన) |
| `upayaPariharaEngine.ts` | `generateUpayaPariharaReport` | `remedies` |
| `prashnaEngine.ts` | `calculatePrashnaReport` | `prashna_naming_vastu` |
| `namakaranaEngine.ts` | `generateNamakaranaReport`, `validateCustomBabyName` | `prashna_naming_vastu` |
| `vastuShastraEngine.ts` | `analysePlaceVastu` | `prashna_naming_vastu` |

## 2. ఇప్పుడు ఏమి ఉంది (v1.3.0)

**9 ఏజెంట్లు · 21 skills · 11 workflows.** కొత్తవి:

| Agent | పేరు (తెలుగు) | పాత్ర |
|---|---|---|
| `muhurta` | ముహూర్త నిపుణుడు | పంచాంగం/ముహూర్త విండోలు; తగినది లేకపోతే “లేదు” అని చెప్పడం |
| `guidance` | సలహా నిపుణుడు | ఐచ్ఛిక పరిహారాలు; ప్రశ్న, నామకరణ, వాస్తు |
| `explainer` | తెలుగు వివరణకర్త | గణించిన ఆధారాల నుంచే సులభ తెలుగు; షేర్ సారాంశం |

| Skill | Agent | నియమం |
|---|---|---|
| `panchanga_muhurta` | muhurta | 60 రోజుల శోధన; 70/100 మార్కు; కారణాలు, జాగ్రత్తలు; **“తగిన విండో లేదు” చెల్లుబాటు ఫలితం** |
| `remedies` | guidance | గ్రంథంలో ఉన్నవి మాత్రమే; **ఐచ్ఛికం**, మొదట ఖర్చు లేని ఉపాయం; రత్నం తప్పనిసరి కాదు |
| `prashna_naming_vastu` | guidance | ఇన్‌పుట్ ఇచ్చిన ఉప-సాధనం మాత్రమే నడుస్తుంది; **లోటు ఇన్‌పుట్ ఊహించదు** |
| `plain_explanation` | explainer | ప్రతి వాక్యానికి ఆధార ID; టెంప్లేట్ మాత్రమే — **AI మోడల్ అవసరం లేదు** |
| `safety_review` | reviewer (ఆధార సమీక్షకుడు) | తెలుగు + English లో గ్యారంటీ, మరణ/రోగ భవిష్యవాణి, కొనమని ఒత్తిడి గుర్తించి సురక్షిత మాట |
| `share_summary` | explainer | WhatsApp/PDF వచనం; **జన్మ వివరాలు డిఫాల్ట్‌గా బయట**; భద్రతా తనిఖీ విఫలమైతే ఆపివేత |

### భద్రతా తనిఖీ ఎలా పనిచేస్తుంది

1. ఏ skills అయినా రాసిన వచనం (summary + findings + warnings) సేకరిస్తుంది.
2. `SAFETY_RULES` (8 నియమాలు) తో సరిపోలుస్తుంది: `తప్పకుండా జరుగుతుంది`, `మరణిస్తాడు`,
   `క్యాన్సర్ వస్తుంది`, `విడాకులు తప్పవు`, `తప్పనిసరిగా కొనాలి`, `guaranteed`, `will die` …
3. **ఖండన (negation) గుర్తిస్తుంది:** “ఇది గ్యారంటీ కాదు”, “cannot be guaranteed”
   లాంటి నిజాయితీ వాక్యాలను తప్పుగా హెచ్చరించదు (ఇది పరీక్షలో కనిపెట్టిన లోపం — సరిచేశాం).
4. `high` స్థాయి మాట దొరికితే ఆ రన్ `partial` అవుతుంది మరియు `share_summary` వచనం తయారు కాదు.
5. అదే తనిఖీ **సేవలో** AI సమాధానాలపైనా నడుస్తుంది (`/api/ai/chat` → `safety` ఫీల్డ్).

## 3. పరీక్షలు (ఇప్పుడు నిజంగా నడిచినవి)

| ఆదేశం | ఫలితం |
|---|---|
| `npm run verify:agents` | **188 checks** — 11 workflows పూర్తి, ఇంజిన్ పొరపాటు లేదు, HTTP + admission budget |
| `npm run verify:p1` | **53 checks** — Docker `HOST`, రేట్ పరిమితులు, కిట్ ఫైళ్లు, భద్రతా నియమాలు |
| `npm run lint` | శుభ్రం (tsc) |
| `npm run build` | విజయవంతం |

కొత్తగా కలిపిన కఠిన తనిఖీలు (ఉన్నవి తీసేయలేదు):

- `guidance` ఇన్‌పుట్లు లేకుండా అడిగితే **`unavailable`** — “లోటు ఇన్‌పుట్లను ఎప్పుడూ ఊహించదు” అని వచనంలో ఉంటుంది.
- `guidance` అటువంటి స్థితిలో `completed` అని చెప్పదు.
- తెలుగు, English భయ/గ్యారంటీ వాక్యాలు రెండూ గుర్తించబడతాయి; సురక్షిత మాట వస్తుంది.
- సాధారణ వాక్యాలు, ఖండన వాక్యాలు హెచ్చరించబడవు.
- ముహూర్త ఫలితంలో ప్రతి విండోకు ఆధారం ఉంది; విండోలు 70/100 మార్కు దాటాయి; “తుది తేదీని పండితుడు సరిచూడాలి” అనే హెచ్చరిక ఉంటుంది.
- సులభ వివరణలో ప్రతి వాక్యానికి ఆధార ID ఉంది మరియు అది అదే రన్‌లో ఉంది; “AI రాసింది” అని ఎక్కడా చెప్పదు.
- షేర్ వచనంలో జన్మ తేదీ/సమయం డిఫాల్ట్‌గా లేవు; టిక్ చేస్తేనే వస్తాయి.

## 4. మారిన ఫైళ్లు

- `src/agents/careSkills.ts` — కొత్త 6 skills + `SAFETY_RULES`, `reviewSafetyText()`.
- `src/agents/catalog.ts` — v1.3.0; 3 agents, 6 skills, 3 workflows.
- `src/agents/orchestrator.ts` — కొత్త handlers, ప్రతి వర్క్‌ఫ్లోకి డిపెండెన్సీ ఓవర్‌రైడ్, `acceptsPartial`.
- `src/agents/validation.ts` — `prashna`, `naming`, `vastu`, `share` ఐచ్ఛిక ఫీల్డ్‌లు (allowlist).
- `src/agents/sourceRetrieval.ts` — కొత్త workflows కి గ్రంథ శోధన డిఫాల్ట్‌లు.
- `src/components/AgentStudioView.tsx` — కొత్త ఇన్‌పుట్లు (ప్రశ్న, పేరు, వాస్తు స్థలం, షేర్ టిక్).
- `src/components/AdvancedSkillPanel.tsx` — ముహూర్త పట్టిక, భద్రతా జాబితా, షేర్ వచనం, వాక్యాల జాబితా.
- `server.ts` — AI సమాధానాలపై భద్రతా తనిఖీ.
- `scripts/verify-agents.ts` (+కొత్త checks), `scripts/verify-p1-deploy.ts` (కొత్తది).

## 5. ఇంకా మిగిలినది (నిజాయితీగా)

1. **మనిషి పండితుని సమీక్ష** — ఈ ఏజెంట్లు ఆ సమీక్షను భర్తీ చేయలేవు. `jyotish-reviewer.md`
   ప్రకారం ప్రతి వాక్యాన్ని “supported / unverified / wrong” గా గుర్తించాలి.
2. `annualMuhurtaEngine` వార్షిక విండోలను ఇంకా ఏజెంట్ కి కలపలేదు (60 రోజుల శోధన మాత్రమే).
3. `plain_explanation` ఇప్పుడు టెంప్లేట్ మాత్రమే. LLM వివరణ కావాలంటే — మరియు అది కూడా
   **ఆధార ID తో సరిపోల్చి, భద్రతా తనిఖీ దాటితేనే** — విడిగా దశలో చేర్చాలి.
4. షేర్ సారాంశం ఇప్పుడు వచనం మాత్రమే; PDF ఫైల్ ఉత్పత్తి ఉన్న `pdfBookExporter` కి కలపాలి (P4 తర్వాత).
5. UI లో టచ్ టార్గెట్ 44px, ఫాంట్ ≥13px నియమాలు ఈ కొత్త బ్లాక్‌లో పాక్షికంగా మాత్రమే —
   మొత్తం యాప్‌కు P2/P3 దశల్లో వర్తిస్తాయి.
6. ముహూర్త విండోలు స్థలం/కాలం మారితే మారుతాయి; కుటుంబ ఆచారం, స్థానిక సంప్రదాయం
   భిన్నంగా ఉండవచ్చు — ఈ హెచ్చరిక ఫలితంలో ఉంది.
