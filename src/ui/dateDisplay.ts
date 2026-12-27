/**
 * తెరపై తేదీలు ఎప్పుడూ **రోజు-నెల-సంవత్సరం** (DD-MM-YYYY).
 *
 * ఇంజిన్ లోపల తేదీలు ISO (YYYY-MM-DD) రూపంలోనే ఉంటాయి — పోలికలు, క్రమం,
 * లెక్కలు ఆ రూపం మీద ఆధారపడతాయి. కానీ ఏ కాంపొనెంట్ ఏ రూపంలో రాసినా,
 * వాడుకరికి కనిపించే **వచనంలో** మాత్రమే ISO తేదీ కనిపిస్తే దాన్ని
 * DD-MM-YYYY కి మారుస్తాం. (ఇన్‌పుట్ ఫీల్డ్‌ల విలువలు, కోడ్ బ్లాక్‌లు మారవు.)
 *
 * ఎందుకు ఇలా: 100+ చోట్ల తేదీలు ముద్రితమవుతాయి; ఒక్కో చోట మార్చడం మర్చిపోతే
 * పుస్తకమంతా రెండు రూపాలతో కనిపిస్తుంది. ఇది ఒకే చోట, ఖచ్చితంగా పనిచేసే పొర.
 */
import { formatDatesTe } from '../engine/dateFormat.ts';

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE']);

function shouldSkip(node: Node): boolean {
  let el: Node | null = node;
  while (el) {
    if (el.nodeType === 1) {
      const element = el as HTMLElement;
      if (SKIP_TAGS.has(element.tagName)) return true;
      if (element.hasAttribute?.('data-keep-iso')) return true;
      if (element.isContentEditable) return true;
    }
    el = el.parentNode;
  }
  return false;
}

/** ఒక ఉపవృక్షంలోని వచన నోడ్‌ల తేదీలను మాత్రమే మారుస్తుంది (బదులుగా మార్చిన సంఖ్య ఇస్తుంది). */
export function formatIsoDatesInDom(root: Node): number {
  if (typeof document === 'undefined' || !root) return 0;
  let changed = 0;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const targets: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n as Text;
    if (!text.nodeValue || !/\d{4}-\d{2}-\d{2}/.test(text.nodeValue)) continue;
    if (shouldSkip(text)) continue;
    targets.push(text);
  }
  for (const text of targets) {
    const next = formatDatesTe(text.nodeValue ?? '');
    if (next !== text.nodeValue) {
      text.nodeValue = next;
      changed++;
    }
  }
  return changed;
}

let installed = false;

/** యాప్ మొదట తెరిచినప్పుడు ఒకసారి — తర్వాత కొత్తగా చేరే ప్రతి భాగానికీ వర్తిస్తుంది. */
export function installDateDisplay(): void {
  if (installed || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  installed = true;
  const run = () => formatIsoDatesInDom(document.body);
  if (document.body) run();
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') {
        const target = record.target as Text;
        if (target.nodeValue && /\d{4}-\d{2}-\d{2}/.test(target.nodeValue) && !shouldSkip(target)) {
          const next = formatDatesTe(target.nodeValue);
          if (next !== target.nodeValue) target.nodeValue = next;
        }
      } else {
        record.addedNodes.forEach((node) => {
          if (node.nodeType === 3) {
            const target = node as Text;
            if (target.nodeValue && /\d{4}-\d{2}-\d{2}/.test(target.nodeValue) && !shouldSkip(target)) {
              const next = formatDatesTe(target.nodeValue);
              if (next !== target.nodeValue) target.nodeValue = next;
            }
          } else if (node.nodeType === 1) {
            formatIsoDatesInDom(node);
          }
        });
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
}
