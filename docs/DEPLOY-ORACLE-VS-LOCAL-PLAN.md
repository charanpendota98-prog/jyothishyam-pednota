# ఎక్కడ నడపాలి — Oracle Cloud లోనా, లోకల్‌లోనా? (పూర్తి నిర్ణయ పత్రం)

_తేదీ: 2026-12-22 · బ్రాంచ్: `arena/dd023471-jyothishyam-pednota`_

> **ఒక్క మాటలో సమాధానం: మీ పనికి “లోకల్ ముఖ్యం + Oracle భద్రతా బ్యాకప్”.**
> జాతకం/PDF తయారీ లోకల్ ల్యాప్‌టాప్‌లో; Oracle Free VM ఐచ్ఛికం (ప్రయాణంలో చూడాలంటే);
> **Oracle Object Storage లో రోజువారీ ఎన్‌క్రిప్టెడ్ బ్యాకప్** — ఇది తప్పనిసరి.
> క్రింద దానికి కారణం, నిజాలు (మూలాలతో), రన్‌బుక్, గేట్లు.

---

## 0) నిర్ణయం — ఒక పట్టికలో

| ఎంపిక | గోప్యత | నమ్మకం (ఎప్పుడూ నడుస్తుందా) | PDF ముద్రణ | ఖర్చు | క్లిష్టత | మొత్తం |
|---|---|---|---|---|---|---|
| **A. ల్యాప్‌టాప్ మాత్రమే** (ఇప్పుడు ఉన్నది) | 5/5 | 2/5 (మూస్తే ఆగిపోతుంది) | 5/5 | ₹0 | 5/5 | **17/25** |
| **B. ల్యాప్‌టాప్ hub + Tailscale** (కొన్ని ల్యాప్‌టాప్‌లు) | 5/5 | 3/5 | 5/5 | ₹0 | 4/5 | **22/25** |
| **C. Oracle Free VM + Tailscale (ప్రైవేట్)** | 4/5 | 3/5 (idle reclaim ప్రమాదం) | 3/5 (ముద్రణ మీ ల్యాప్‌టాప్‌లోనే) | ₹0 | 2/5 | **16/25** |
| **D. Oracle VM + పబ్లిక్ డొమైన్ + పాస్‌వర్డ్** | 2/5 | 3/5 | 3/5 | ₹0 | 3/5 | **14/25** |
| **E. B + Oracle Object Storage బ్యాకప్** ⭐ | **5/5** | **5/5** (డేటా ఎప్పటికీ మీ చేతిలో + ఆఫ్‌సైట్ ప్రతి) | 5/5 | ₹0 | 3/5 | **23/25** |

**ఎందుకు E?**
1. **PDF ముద్రణ బ్రౌజర్‌లోనే** జరుగుతుంది — క్లౌడ్ VM ఉన్నా ముద్రణకు ల్యాప్‌టాప్ కావాలి. అంటే క్లౌడ్ “ముద్రణ వేగం” పెంచదు.
2. **గణన అంతా క్లయింట్ వైపే** — సర్వర్ కేవలం ఫైళ్లు + ప్రొఫైల్ నిల్వ. 2 OCPU అవసరం లేదు.
3. **Oracle Free VM తాత్కాలికం కావచ్చు** (క్రింద 1.3 చూడండి) — “మా డేటా ఎప్పటికీ” అనుకునే పనికి అదొక్కటే ఆధారం కాకూడదు.
4. **బ్యాకప్** ఇచ్చే భద్రత: ల్యాప్‌టాప్ పోయినా/పాడైనా, Oracle లో **ఎన్‌క్రిప్టెడ్** కాపీ ఉంటుంది. (కీ లేకుండా తెరవలేరు — Oracle చూసినా పనికిరాదు.)

---

## 1) Oracle Always Free — నిజాలు (2026 నవంబర్/డిసెంబర్ నాటివి, మూలాలతో)

### 1.1 ఇప్పుడు దొరికేది
| వనరు | పరిమితి | గమనిక |
|---|---|---|
| Arm VM (Ampere A1) | **2 OCPU · 12 GB** (నెలకు 1,500 OCPU-గం · 9,000 GB-గం) | జూన్ 2026లో 4 OCPU/24 GB నుంచి **సగానికి కత్తిరించారు** [1](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) |
| AMD micro VM | 2 × (1/8 OCPU · 1 GB · 50 Mbps) | ఒకే availability domain |
| బ్లాక్ స్టోరేజ్ | 200 GB మొత్తం (బూట్ + డేటా) + 5 బ్యాకప్‌లు | బూట్ కనిష్ఠం ~47–50 GB |
| అవుట్‌బౌండ్ డేటా | **నెలకు 10 TB** | అంతకు మించితే ఛార్జీ |
| Object Storage | 20 GB (ఫ్రీ-ఒన్లీ ఖాతాలో) + 50,000 రిక్వెస్ట్‌లు | మన బ్యాకప్‌కు చాలు |
| Autonomous DB | 2 × (1 OCPU · 20 GB) | 7 రోజులు నిష్క్రియమైతే ఆగిపోతుంది |

### 1.2 ఉచితం కొనసాగాలంటే
- అన్నీ **home region** లోనే ఉండాలి (తర్వాత మార్చలేరు). భారతదేశానికి `ap-mumbai-1` (India West) · `ap-hyderabad-1` (India South).
- **“Out of host capacity”** సాధారణం — A1 ఉచిత స్లాట్‌లు కొన్ని రోజులు దొరకకపోవచ్చు.

### 1.3 ⚠️ రెండు ప్రమాదాలు (ఇవి తెలిస్తేనే నిర్ణయం సరి)
1. **నిష్క్రియ VM వాపసు:** 7 రోజుల పాటు CPU (95వ శాతం) < 20%, నెట్‌వర్క్ < 20%, మెమరీ < 20% (A1కి) — అయితే Oracle ఆ ఇన్‌స్టాన్స్‌ను **తీసుకెళ్లవచ్చు**. మన యాప్ నిద్రాణంగా ఉంటే ఇది జరగొచ్చు.
2. **నిష్క్రియ ఖాతా:** 30 రోజులు ఖాతాలో ఏ పనీ లేకపోతే సస్పెన్షన్/రద్దు.
   → **అందుకే**: VM ను “ఏకైక నిల్వ”గా వాడకూడదు; **ఆఫ్‌సైట్ ఎన్‌క్రిప్టెడ్ బ్యాకప్** తప్పనిసరి. Pay-As-You-Go కి మారితే ఉచిత పరిమితుల్లోనే ఉండి బిల్లు ₹0 ఉంటుందని కొన్ని మూలాలు చెబుతున్నాయి [2](https://leanopstech.com/blog/oracle-cloud-always-free-limits/) — కానీ Oracle పత్రాల్లో ఇది స్పష్టంగా లేదు, కాబట్టి **ఊహించము**.

---

## 2) మన నిర్మాణం (ఎంపిక E) — బొమ్మ

```
        మీ ల్యాప్‌టాప్ 1  (ప్రధానం · ముద్రణ ఇక్కడే)
        ┌───────────────────────────────────────────┐
        │  http://127.0.0.1:3000  (లూప్‌బ్యాక్ మాత్రమే) │
        │  data/clients.json · profiles.json · lic     │
        └──────────────┬────────────────────────────┘
                       │ Tailscale (ప్రైవేట్ 100.x, పబ్లిక్ లింక్ లేదు)
      ┌────────────────┴────────────────┐
      │                                 │
ల్యాప్‌టాప్ 2 (భార్య/సహాయకుడు)      టాబ్లెట్/ఫోన్ (ప్రయాణంలో)
      │
      │  రోజూ 02:30 — బ్యాకప్
      ▼
  age ఎన్‌క్రిప్షన్ → rclone →  Oracle Object Storage (ap-hyderabad-1, 20 GB)
                                   │
                                   └── 30 రోజుల కాపీలు + నెలవారీ 3 కాపీలు
                                       (కీ మీ దగ్గరే — Oracle చూసినా తెరవలేరు)

  ఐచ్ఛికం: Oracle Free VM (2 OCPU/12 GB) — Tailscale లో మాత్రమే, ప్రయాణంలో చూడటానికి
```

**ముఖ్య నియమాలు**
- పబ్లిక్ ఇంటర్నెట్‌కు **ఏ పోర్టూ తెరవము** (80/443/3000 కాదు). Tailscale తప్ప.
- `docker-compose.yml` ఇప్పుడు **డిఫాల్ట్‌గా `127.0.0.1:3000`** మాత్రమే — ఈ రోజే మార్చాను (`JYOTHISHYA_BIND`).
- ఐచ్ఛికంగా `JYOTHISHYA_AUTH=పండితుడు:బలమైన-పాస్‌వర్డ్` — ఇంట్లో ఎవరైనా మీ ల్యాప్‌టాప్ తెరిచినా ఆగుతుంది.

---

## 3) Oracle రన్‌బుక్ (≈ 45 నిమిషాలు) — ఒక్కొక్క ఆదేశంతో

### 3.1 ఖాతా
1. `oracle.com/cloud/free` → సైన్ అప్. **Home region: `ap-hyderabad-1`** (లేదా `ap-mumbai-1`). _ఇది తర్వాత మార్చలేరు._
2. కార్డు ధ్రువీకరణ (~₹1 తాత్కాలిక బ్లాక్, తిరిగి వస్తుంది). ఉచిత పరిమితిలో ఉంటే బిల్లు రాదు.

### 3.2 VM
3. Compute → Instances → Create:
   - Shape **VM.Standard.A1.Flex** · **2 OCPU · 12 GB**
   - Image **Ubuntu 24.04** · బూట్ వాల్యూమ్ **50 GB**
   - మీ SSH పబ్లిక్ కీ పెట్టండి (పాస్‌వర్డ్ లాగిన్ కాదు)
   - “Out of host capacity” వస్తే: రేపు ప్రయత్నించండి లేదా మరో availability domain.
4. Networking → Security List: **22/tcp మీ ఇంటి IP నుంచి మాత్రమే**; 80/443/3000 **తెరవకండి**.

### 3.3 గట్టి భద్రత (VM లో)
```bash
sudo apt update && sudo apt -y upgrade
sudo apt -y install ufw fail2ban unattended-upgrades
sudo ufw default deny incoming && sudo ufw default allow outgoing
sudo ufw allow from <మీ-ఇంటి-IP> to any port 22 proto tcp
sudo ufw enable
sudo sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
sudo systemctl restart ssh
sudo dpkg-reconfigure -plow unattended-upgrades
```

### 3.4 Tailscale (పబ్లిక్ లింక్ లేకుండా ప్రైవేట్ యాక్సెస్)
```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up --ssh            # మీ ఖాతాలో లాగిన్ అవ్వండి
tailscale ip -4                    # ఉదా. 100.101.102.103
```
తర్వాత **మీ ఫోన్/ల్యాప్‌టాప్‌లో కూడా Tailscale** ఇన్‌స్టాల్ చేసి అదే ఖాతాలో చేరండి. ఇప్పుడు `http://100.101.102.103:3000` మీ పరికరాలకే కనిపిస్తుంది.

### 3.5 యాప్
```bash
sudo apt -y install docker.io docker-compose-v2
sudo usermod -aG docker $USER && newgrp docker
mkdir -p ~/jyotishyam && cd ~/jyotishyam
# docker-compose.yml + .env (క్రింద)
docker compose pull && docker compose up -d
curl -s http://127.0.0.1:3000/health    # {"status":"ok"}
```
`.env` (అనుమతులు 600):
```bash
APP_URL=http://127.0.0.1:3000
JYOTHISHYA_AUTH=పండితుడు:<బలమైన-పాస్‌వర్డ్>
JYOTHISHYA_BIND=127.0.0.1
MAX_PROFILES_PER_SESSION=200
```
`chmod 600 .env`

### 3.6 లైసెన్స్ (machine-lock)
```bash
cd ~/jyotishyam && npm run machine:id      # ఉదా. JY-EA97…
# మీ ల్యాప్‌టాప్‌లో: npm run license:issue -- --machine JY-EA97… --days 3650
```
ఆ ఫైల్ VM లో ఉంచండి — **జిప్ కాపీ వేరే యంత్రంలో పనిచేయదు**.

### 3.7 బ్యాకప్ (తప్పనిసరి) — age + rclone
```bash
sudo apt -y install age rclone
age-keygen -o ~/backup.key && chmod 600 ~/backup.key   # 🔑 ఈ కీని ప్రింట్ చేసి లాకర్‌లో పెట్టండి
rclone config   # new remote: s3 → provider "Oracle", endpoint https://<namespace>.compat.objectstorage.ap-hyderabad-1.oraclecloud.com
```
`~/backup.sh`:
```bash
#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date +%F)
tar -czf - -C ~/jyotishyam/data . \
  | age -r "$(age-keygen -y ~/backup.key)" > /tmp/jy-$STAMP.tgz.age
rclone copy /tmp/jy-$STAMP.tgz.age oci:jyotishyam-backup/daily/
rm -f /tmp/jy-$STAMP.tgz.age
rclone delete --min-age 30d oci:jyotishyam-backup/daily/
```
`crontab -e` → `30 2 * * * /home/ubuntu/backup.sh`

### 3.8 పర్యవేక్షణ (నిజంగా పనిచేస్తోందా)
```bash
# ప్రతి 10 నిమిషాలకు ఆరోగ్య తనిఖీ; విఫలమైతే టెలిగ్రామ్ సందేశం
*/10 * * * * curl -fsS http://127.0.0.1:3000/health >/dev/null || curl -s "https://api.telegram.org/bot<TOKEN>/sendMessage" -d chat_id=<ID> -d text="Jyotishyam DOWN"
```
డిస్క్ 80% దాటితే హెచ్చరిక, నెలకు ఒకసారి `docker system prune -af`.

### 3.9 అప్‌డేట్ (ఇప్పటికే ఉన్న GitHub Actions మార్గం)
GitHub → Actions → “Launch package” → `image` → ఇమేజ్ GHCR కి వెళ్తుంది.
```bash
cd ~/jyotishyam && docker compose pull && docker compose up -d
```

### 3.10 ఖర్చు కాపలా
- Billing → Budgets: **₹0 బడ్జెట్**, 1% దాటితే ఇమెయిల్.
- నెలకోసారి Limits, Quotas & Usage పేజీ చూడండి (A1 2/12 GB, స్టోరేజ్ 200 GB దాటకూడదు).

---

## 4) లోకల్ రన్‌బుక్ (ప్రధాన మార్గం)

| పని | ఆదేశం |
|---|---|
| మొదటిసారి | `npm install` |
| ప్రతిసారి | `npm run app` (లేదా `Jyotishyam.bat` డబుల్-క్లిక్) |
| తెరిచే చిరునామా | `http://127.0.0.1:3000` |
| పాస్‌వర్డ్‌తో | `JYOTHISHYA_AUTH='పండితుడు:…' npm run app` |
| రెండో ల్యాప్‌టాప్ (ప్రైవేట్) | హోస్ట్‌లో `tailscale up`, `npm run app`; రెండో దానిలో `http://<హోస్ట్-టెయిల్-IP>:3000` |
| ముద్రణ | జాతకం తెరిచి → “PDF” → A4, మార్జిన్ “Default” |

**గుర్తుంచుకోండి:** ల్యాప్‌టాప్ ఆఫ్ అయితే యాప్ ఆగిపోతుంది — అదే “ఎవరికీ కనిపించదు” హామీ.

---

## 5) బ్యాకప్ — 3-2-1 నియమం మనకు

| ఎక్కడ | ఏమి | ఎప్పుడు | తిరిగి తెచ్చుకోవడం |
|---|---|---|---|
| ల్యాప్‌టాప్ | `data/` | నిరంతరం | — |
| USB డ్రైవ్ | `age` జిప్ | వారానికి | `age -d -i key | tar -xz` |
| Oracle Object Storage | `age` జిప్ | రోజూ 02:30 | అదే ఆదేశం (కీ మీ దగ్గరే) |

**తిరిగి తెచ్చుకునే పరీక్ష (నెలకోసారి, 10 నిమిషాలు):** వేరే ఫోల్డర్‌లో డీక్రిప్ట్ చేసి, యాప్‌కు చూపించి, ఒక జాతకం తెరవడం.
**పరీక్ష లేని బ్యాకప్ = బ్యాకప్ లేనట్టే.** (కొత్త గేట్ `verify:backup-drill` — డాక్యుమెంట్ + ఆదేశాల స్థిరత్వం)

---

## 6) ఏమి పొరబడవచ్చు — ఏమి చేయాలి

| సమస్య | గుర్తింపు | చర్య |
|---|---|---|
| Oracle VM “reclaimed” (నిష్క్రియం) | దూరం నుంచి తెరవడం విఫలం | కొత్త VM (5 నిమిషాల రన్‌బుక్) + బ్యాకప్ నుంచి `data/` తిరిగి |
| ఖాతా సస్పెండ్ (30 రోజులు నిష్క్రియం) | ఇమెయిల్ | Pay-As-You-Go కి మారడం లేదా లోకల్‌కే పరిమితం (డేటా మీ దగ్గరే ఉంది) |
| “Out of host capacity” | VM సృష్టించలేము | మరో రోజు/availability domain; లోకల్ పని ఆగదు |
| GHCR ఇమేజ్ లాగ్ విఫలం | `pull` లోపం | `docker compose up -d --build` (లోకల్ బిల్డ్) |
| ల్యాప్‌టాప్ పాడు | బూట్ కాదు | బ్యాకప్ → కొత్త యంత్రం → `machine:id` → కొత్త లైసెన్స్ |
| డేటా పరిమాణం పెరగడం | `du -sh data/` | ఫోటోలను 400 KB కి కుదరడం (ఇంజిన్ నియమం), పాత PDF లు ఆర్కైవ్ |
| బిల్లింగ్ ఆశ్చర్యం | Budget హెచ్చరిక | వెంటనే Limits చూడండి; 10 TB ఎగ్రెస్ దాటకుండా (మనకు అసంభవం) |

---

## 7) ఖర్చు (నిజాయితీగా)

| అంశం | ఖర్చు |
|---|---|
| లోకల్ యాప్ | ₹0 (విద్యుత్తు తప్ప) |
| Tailscale (100 పరికరాల వరకు) | ₹0 |
| Oracle Always Free VM + 20 GB object storage + 10 TB ఎగ్రెస్ | ₹0 |
| **మొత్తం** | **₹0 / నెల** |

బిల్లు వచ్చే ఏకైక సందర్భం: ఉచిత పరిమితి దాటితే (200 GB స్టోరేజ్, 10 TB ఎగ్రెస్) — మన వాడకంలో అది అసంభవం. Pay-As-You-Go కి మారితే **ఉచిత పరిమితి లోపు బిల్లు రాదు** (పరిమితి దాటితేనే ఛార్జీ).

---

## 8) భద్రతా జాబితా (ప్రతి ఒకటి తప్పనిసరి)

- [x] యాప్ డిఫాల్ట్‌గా `127.0.0.1` (**ఈ రోజు compose లో కూడా మార్చాం**)
- [x] పబ్లిక్ ఇంటర్నెట్‌కు 80/443/3000 తెరవకపోవడం
- [x] Tailscale (వైర్‌గార్డ్ ఆధారిత, ఖాతా ఆధారిత) — పబ్లిక్ లింక్ లేదు
- [x] SSH: కీ మాత్రమే, మీ IP నుంచి మాత్రమే, fail2ban
- [x] `JYOTHISHYA_AUTH` బలమైన పాస్‌వర్డ్ (ల్యాప్‌టాప్ తెరిచినా ఆగుతుంది)
- [x] `.env` git లో లేదు (`verify:no-secrets` గేట్)
- [x] బ్యాకప్ `age` ఎన్‌క్రిప్షన్ — కీ లేకుండా ఎవరూ తెరవలేరు
- [x] machine-lock లైసెన్స్ — జిప్ వేరే చోట పనిచేయదు
- [ ] **డేటా at-rest ఎన్‌క్రిప్షన్** (`clients.json` AES-256-GCM) — P0, తర్వాతి దశ
- [ ] ఫోటోలకు 400 KB పరిమితి — ఇంజిన్ సిద్ధం, UI లింక్ తర్వాతి దశ

---

## 9) నిర్ణయం — ఏది ఎప్పుడు

| మీ పరిస్థితి | ఎంపిక |
|---|---|
| ఒకే ల్యాప్‌టాప్, ఇంట్లోనే పని | **A** (ఇప్పుడే సిద్ధం) |
| 2–3 ల్యాప్‌టాప్‌లు, ఒకే డేటా | **B** (Tailscale hub) |
| ప్రయాణంలో ఫోన్/టాబ్లెట్ నుంచి చూడాలి | **C** (Oracle VM, Tailscale లో మాత్రమే) |
| **ఎప్పుడూ** డేటా కోల్పోకూడదు | **E** (B + Oracle బ్యాకప్) ⭐ |

**నా సిఫారసు క్రమం:** 1) లోకల్ + `JYOTHISHYA_AUTH` (ఈ రోజే) → 2) Tailscale (ఒక సాయంత్రం) → 3) Oracle బ్యాకప్ (రెండో సాయంత్రం) → 4) కావాలంటే Oracle VM.

---

## 10) ఈ పత్రానికి గేట్

`npm run verify:deploy-plan` — ఈ క్రిందివి నిజంగా ఉన్నాయా చూస్తుంది:
1. `docker-compose.yml` డిఫాల్ట్ bind = `127.0.0.1` (`JYOTHISHYA_BIND`)
2. `.env.example` లో `JYOTHISHYA_BIND` వివరణ
3. ఈ పత్రంలో: Oracle పరిమితులు (2 OCPU/12 GB), 10 TB, idle reclaim, Tailscale, `age`, rclone, restore drill, ఖర్చు పట్టిక, నిర్ణయ పట్టిక, machine-id, `JYOTHISHYA_AUTH`
4. ప్రమాదకర ఆదేశాలు లేవు (అన్ని అనుమతులు ఇచ్చే chmod, రూట్ తొలగింపు, SSH పాస్‌వర్డ్ అనుమతి)

---

## 11) మూలాలు
1. Oracle Always Free Resources — https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm
2. Always Free పరిమితులు (2026): https://leanopstech.com/blog/oracle-cloud-always-free-limits/
3. Oracle Free Tier 2026 సమీక్ష: https://klymentiev.com/blog/oracle-cloud-free-tier
4. Oracle Cloud Free Tier — Always Free వనరులు: https://rythium.com/oracle-cloud-free-tier/
