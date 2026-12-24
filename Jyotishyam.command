#!/usr/bin/env bash
# జ్యోతిష్యం — macOS డబుల్-క్లిక్ లాంచర్
cd "$(dirname "$0")" || exit 1
echo ""
echo "  జ్యోతిష్యం — స్థానిక యాప్ / Local app"
echo "  ------------------------------------"
if ! command -v node >/dev/null 2>&1; then
  echo "  Node.js install చేయలేదు. https://nodejs.org (LTS) నుంచి ఇన్‌స్టాల్ చేయండి."
  read -r -p "  Enter నొక్కండి..." _
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "  తొలిసారి: ప్యాకేజీలు ఇన్‌స్టాల్ అవుతున్నాయి (2-3 నిమిషాలు)..."
  npm install || { read -r -p "  Enter నొక్కండి..." _; exit 1; }
fi
npm run app
read -r -p "  Enter నొక్కి మూసేయండి..." _
