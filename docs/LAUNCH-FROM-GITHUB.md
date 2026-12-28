# GitHub నుంచి లాంచ్ — ఏ మార్గం ఏ పనికి (2026-12-22)

**ముందు ఒక్క మాట:** GitHub నుంచి లాంచ్ చేయడం సాధ్యం — కానీ **రిపో private కాకపోతే అది భద్రత కాదు.**
ఇప్పుడు రిపో public గా ఉంది; మొదటి ఆదేశం:

```bash
gh repo edit charanpendota98-prog/jyothishyam-pednota --visibility private --accept-visibility-change-consequences
```

---

## మూడు మార్గాలు — పోలిక

| మార్గం | ఎలా | లింక్ ఎవరికి తెరుచుకుంటుంది | మనకు సరిపోతుందా |
|---|---|---|---|
| **A. Actions → మన సర్వర్** (GHCR ఇమేజ్) | GitHub లో “Run workflow” → ఇమేజ్ తయారు → సర్వర్ `docker compose pull` | మనం ఇచ్చిన వాళ్లకే (పాస్‌వర్డ్/2FA ఉంటే) | ✅ **సిఫారసు** |
| **B. Actions → ల్యాప్‌టాప్ జిప్** | “Run workflow → laptop” → machine-locked జిప్ artifact | లింకే ఉండదు (`127.0.0.1`) | ✅ ల్యాప్‌టాప్‌లకు |
| **C. GitHub Pages** | static build ను pages లో పెట్టడం | **ప్రపంచానికి** (లాగిన్ లేదు) | ❌ మన భద్రతకు విరుద్ధం |

### C ఎందుకు వద్దు (నిజం)
- Pages లో లాగిన్ పెట్టలేం — URL తెలిసిన వాళ్లందరూ యాప్ తెరవగలరు.
- Pages static మాత్రమే: `/api/*` (ప్రొఫైల్ నిల్వ, AI) పనిచేయవు.
- కోడ్ అంతా బ్రౌజర్‌కు డౌన్‌లోడ్ అవుతుంది — private కాదు.
👉 **మన పనికి A (సర్వర్) లేదా B (ల్యాప్‌టాప్) మాత్రమే.**

---

## A. GitHub → మన సర్వర్ (GHCR ఇమేజ్) — 4 అడుగులు

**1) ఒకసారి (GitHub లో):** Actions టాబ్ → *Launch package* → **Run workflow** → target `image` → Run.
ఫలితం: `ghcr.io/charanpendota98-prog/jyothishyam-pednota:latest` (+ commit SHA ట్యాగ్).
(ఇమేజ్ ప్రైవేట్ — రిపో private అయితే డౌన్‌లోడ్‌కు GitHub టోకెన్ కావాలి.)

**2) సర్వర్‌లో ఒకసారి లాగిన్:**
```bash
echo "$GITHUB_TOKEN" | docker login ghcr.io -u <మీ-github-యూజర్> --password-stdin
```

**3) ఇమేజ్ తీసుకోవడం + నడపడం:**
```bash
docker compose pull        # కొత్త ఇమేజ్
docker compose up -d      # మార్చుకోవడం (డేటా వాల్యూమ్‌లో ఉంటుంది)
curl -s localhost:3000/health   # {"status":"ok"}
```

**4) అప్‌డేట్:** GitHub లో మళ్లీ “Run workflow” → సర్వర్‌లో `docker compose pull && docker compose up -d`.
లింక్ **ప్రైవేట్‌గా** ఉండాలంటే: `.env` లో `JYOTHISHYA_AUTH="pandit:…"` పెట్టండి, లేదా `docs/SECURITY-PLAN.md`
లో చెప్పిన Tailscale / Cloudflare Access వెనుక ఉంచండి.

---

## B. GitHub → ల్యాప్‌టాప్ జిప్ (machine-locked)

**1) ఒకసారి:** GitHub → Settings → Secrets and variables → Actions → **New secret**
పేరు `JYOTHISHYA_LICENSE_PRIVATE_KEY`, విలువ `~/.jyothishyam-license/private.pem` ఫైల్ కంటెంట్.
(ఈ సీక్రెట్ ఉన్నవారు లైసెన్స్‌లు ఇవ్వగలరు — ఖాతాకు 2FA తప్పనిసరి.)

**2) ఆ ల్యాప్‌టాప్‌లో:** `npm run machine:id` → `JY-EA97…` కాపీ చేయండి.

**3) GitHub → Actions → Launch package → Run workflow**
- target: `laptop`
- label: `చరణ్ — ల్యాప్‌టాప్ 1`
- machine: `JY-EA97…`
- days: `3650`

**4) Artifact డౌన్‌లోడ్** → ఆ ఫోల్డర్‌లో `license.json` (ఆ మెషీన్‌కే సంకేతం) ఉంటుంది.
పంపే ముందు AES-256 జిప్ చేయండి → `docs/LOCAL-LAUNCH.md`.

---

## CI ఇప్పుడు ప్రతి గేట్ నడుపుతుంది (మిస్టేక్‌లు ఆగుతాయి)

మునుపు `npm run verify` ఒక చేతి జాబితా — కొత్త గేట్ జోడిస్తే CI దాన్ని నడిపేది కాదు.
ఇప్పుడు `scripts/run-all-gates.ts` **package.json లో ఉన్న ప్రతి `verify:*` గేట్** నడుపుతుంది:

```bash
npm run verify                 # 48 గేట్లు
npm run verify -- print        # పేరులో “print” ఉన్నవి మాత్రమే
```
కొత్త గేట్ జోడిస్తే — CI లో ఆటోమేటిక్‌గా నడుస్తుంది. మర్చిపోవడం అసాధ్యం.

---

## భద్రతా గుర్తులు

1. రిపో **private** + ఖాతాకు **2FA** (ఇది లేకుండా మిగతావన్నీ వ్యర్థం).
2. Actions సీక్రెట్ (ప్రైవేట్ కీ) → 90 రోజులకోసారి రొటేట్; ఎవరైనా టీమ్ నుంచి వెళ్తే వెంటనే తీసేయండి.
3. GHCR ఇమేజ్‌ను ఎవరు లాగాలో పరిమితం చేయండి (private package).
4. `docker compose` లో పోర్ట్‌ను ఇంటర్నెట్‌కు నేరుగా తెరవకండి — nginx/Tailscale వెనుక.
5. ప్రతి రిలీజ్ ముందు: `npm run verify` (48 గేట్లు) + `npm run audit` లాంటి లోతైన తనిఖీలు.
