# సర్వర్‌లో నడపడం — 10 నిమిషాల్లో (2026-12-22)

రెండు మార్గాలు ఉన్నాయి.

**ఇక్కడ ఏమి పరీక్షించాము:** `HOST=0.0.0.0 PORT=3123 npm start` → `/` 200, `/health` → `{"status":"ok"}`
(Mac/Linux సర్వర్‌లో అదే ఆదేశం పనిచేస్తుంది). **Docker ఇమేజ్ బిల్డ్ ఇక్కడ పరీక్షించలేదు** — ఈ శాండ్‌బాక్స్‌లో
docker లేదు; మీ సర్వర్‌లో `docker compose up -d --build` ఒకసారి నడిపి `/health` చూసుకోండి.

## 1) Docker (సిఫారసు)
```bash
cp .env.example .env        # APP_URL, (ఐచ్ఛికం) పాస్‌వర్డ్ సరిచేయండి
docker compose up -d --build
curl http://localhost:3000/health      # {"status":"ok",...}
```
- పోర్ట్ 3000 → బయటికి; వెనుక nginx/Caddy ఉంచి HTTPS ఇవ్వండి.
- `jyothishyam-data` వాల్యూమ్‌లో ప్రొఫైల్‌లు — కాంటైనర్ మళ్లీ బిల్డ్ చేసినా పోవు.
- **బ్యాకప్:** `docker run --rm -v jyothishyam-data:/d -v $PWD:/b alpine tar czf /b/data-$(date +%F).tgz -C /d .`

## 2) నేరుగా సర్వర్‌లో (PM2 / systemd)
```bash
npm ci
npm run lint && npm run build
npm run verify:production     # లాంచ్ ముందు తప్పక
APP_URL=https://your-domain.com HOST=127.0.0.1 PORT=3000 node server.ts
# nginx వెనుక 127.0.0.1 సరిపోతుంది (బయటికి తెరుచుకోదు). nginx లేకుండా నేరుగా
# తెరవాలంటే HOST=0.0.0.0 పెట్టి, ఫైర్‌వాల్‌లో 3000 తప్ప మిగతావి మూసేయండి.
```
`systemd` ఉదాహరణ (`/etc/systemd/system/jyothishyam.service`):
```ini
[Unit]
Description=Jyotishyam
After=network.target

[Service]
WorkingDirectory=/opt/jyothishyam
Environment=NODE_ENV=production
Environment=HOST=127.0.0.1   # nginx వెనుక
Environment=PORT=3000
Environment=APP_URL=https://your-domain.com
Environment=JYOTHISHYA_DATA_DIR=/var/lib/jyothishyam
ExecStart=/usr/bin/node server.ts
Restart=always
User=jyotishyam

[Install]
WantedBy=multi-user.target
```

## HTTPS (nginx)
```nginx
server {
  listen 443 ssl http2;
  server_name your-domain.com;
  client_max_body_size 8m;          # పండితుడి ఫోటో అప్‌లోడ్ కోసం
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

## 3) A4 ముద్రణ — సరిగ్గా రిఫరెన్స్ PDF లాగా
1. యాప్‌లో జాతకం తెరిచి **“PDF డౌన్‌లోడ్”** నొక్కండి (61 ఆకులు, ఒక్క క్లిక్).
2. లేదా బ్రౌజర్ ముద్రణ: **Ctrl/⌘+P** → Destination *Save as PDF* → Paper **A4** →
   Margins **Default** → **Background graphics ON** → Scale **100%**.
3. పుట అంచు 7mm/8mm, పుట వెడల్పు 194mm, ప్రతి పుట కొత్త ఆకులో — ఇవి
   `verify:print-a4` (16 తనిఖీలు) తో లాక్ చేయబడ్డాయి; ఒక్కటి మారినా గేట్ విఫలమవుతుంది.
4. ఇంక్ వేస్ట్ తక్కువ కావాలంటే “Draft” నాణ్యత పెట్టండి — రంగులు ముద్రితమవుతాయి.

## తర్వాత ఏమి చేయాలి
1. `APP_URL` సరిగా ఉందా → `/robots.txt`, `/sitemap.xml` తెరిచి చూడండి.
2. పండితుడి పేరు/ఫోన్/ఫోటో యాప్‌లో ఒకసారి నింపండి (పుస్తకమంతా ముద్రితమవుతుంది).
3. మొబైల్‌లో 360px వెడల్పులో తెరిచి చూడండి; 61 పుటలు ఒకసారి ప్రింట్ చేసి A4 ప్రూఫ్ చూడండి.
