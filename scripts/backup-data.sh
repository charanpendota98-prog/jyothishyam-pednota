#!/usr/bin/env bash
# జ్యోతిష్యం — డేటా బ్యాకప్ (ఎన్‌క్రిప్టెడ్ · 3-2-1 నియమం)
#
#   bash scripts/backup-data.sh                 # డిఫాల్ట్: ./backups లో ఎన్‌క్రిప్టెడ్ కాపీ
#   OUT=/media/usb/jy bash scripts/backup-data.sh   # USB డ్రైవ్‌కి
#   bash scripts/backup-data.sh --restore backups/jy-2026-12-22.tgz.age
#
# ఏమి చేస్తుంది:
#   1. data/ ఫోల్డరును tar చేస్తుంది
#   2. `age` ఉంటే ఎన్‌క్రిప్ట్ చేస్తుంది (కీ లేకుండా ఎవరూ తెరవలేరు) — లేకపోతే gzip మాత్రమే + హెచ్చరిక
#   3. 30 రోజుల కంటే పాత కాపీలను తొలగిస్తుంది
#
# కీ: ~/.jyotishyam-backup.key (మొదటిసారి తయారవుతుంది) — **దాన్ని ప్రింట్ చేసి లాకర్‌లో పెట్టండి.**
# కీ పోతే బ్యాకప్ తెరవలేరు. Oracle/బయటి స్థలానికి కాపీ చేయాలంటే:
#   rclone copy backups/ oci:jyotishyam-backup/daily/
set -euo pipefail
set +o history 2>/dev/null || true

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA_DIR="${DATA_DIR:-$ROOT/data}"
OUT="${OUT:-$ROOT/backups}"
KEY="${BACKUP_KEY:-$HOME/.jyotishyam-backup.key}"
STAMP="$(date +%F-%H%M)"
KEEP_DAYS="${KEEP_DAYS:-30}"

if [[ "${1:-}" == "--restore" ]]; then
  ARCHIVE="${2:?వాడకం: backup-data.sh --restore <ఫైలు>}"
  DEST="${3:-$ROOT/data-restored}"
  mkdir -p "$DEST"
  if [[ "$ARCHIVE" == *.age ]]; then
    command -v age >/dev/null || { echo "❌ age లేదు — దాన్ని ఇన్‌స్టాల్ చేయండి" >&2; exit 1; }
    age -d -i "$KEY" "$ARCHIVE" | tar -xzf - -C "$DEST"
  else
    tar -xzf "$ARCHIVE" -C "$DEST"
  fi
  echo "✓ తిరిగి తెచ్చుకున్నాం → $DEST (యాప్ ఆపి, ఈ ఫోల్డర్‌ను data/ గా మార్చండి)"
  exit 0
fi

if [[ ! -d "$DATA_DIR" ]]; then
  echo "❌ data ఫోల్డర్ లేదు: $DATA_DIR" >&2
  exit 1
fi

mkdir -p "$OUT"
ARCHIVE="$OUT/jy-$STAMP.tgz"

tar -czf "$ARCHIVE" -C "$DATA_DIR" .

if command -v age >/dev/null 2>&1; then
  if [[ ! -f "$KEY" ]]; then
    age-keygen -o "$KEY" >/dev/null 2>&1
    chmod 600 "$KEY"
    echo "🔑 కొత్త బ్యాకప్ కీ తయారైంది: $KEY — దీన్ని ప్రింట్ చేసి లాకర్‌లో పెట్టండి!"
  fi
  RECIPIENT="$(age-keygen -y "$KEY")"
  age -r "$RECIPIENT" -o "$ARCHIVE.age" "$ARCHIVE"
  shred -u "$ARCHIVE" 2>/dev/null || rm -f "$ARCHIVE"
  echo "✓ ఎన్‌క్రిప్టెడ్ బ్యాకప్: $ARCHIVE.age ($(du -h "$ARCHIVE.age" | cut -f1))"
else
  echo "⚠️ age లేదు — ఎన్‌క్రిప్షన్ లేకుండా కాపీ: $ARCHIVE"
  echo "   ఇన్‌స్టాల్: sudo apt install age  (లేదా brew install age)"
fi

# పాత కాపీలు
find "$OUT" -maxdepth 1 -name 'jy-*.tgz*' -mtime "+$KEEP_DAYS" -print -delete 2>/dev/null | sed 's/^/  పాతది తొలగించాం: /' || true

echo
echo "తర్వాత (ఆఫ్‌సైట్ కాపీ — Oracle Object Storage):"
echo "  rclone copy \"$OUT\" oci:jyotishyam-backup/daily/"
