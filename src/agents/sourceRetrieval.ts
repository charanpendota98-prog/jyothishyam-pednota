import { CLASSICAL_CORPUS, type ClassicalPassage } from '../engine/classicalCorpus.ts';
import type { AgentRequest } from './validation.ts';

const aliases: Record<string, string> = {
  'గురువు': 'Jupiter', 'గురు': 'Jupiter', 'శని': 'Saturn', 'శుక్రుడు': 'Venus', 'కుజుడు': 'Mars',
  'చంద్రుడు': 'Moon', 'సూర్యుడు': 'Sun', 'బుధుడు': 'Mercury', 'లగ్నం': 'Lagna',
  'వివాహం': 'Marriage', 'వివాహ': 'Marriage', 'ఉద్యోగం': 'Career', 'వృత్తి': 'Career',
  'నవాంశం': 'Navamsa', 'నవాంశ': 'Navamsa', 'దశాంశం': 'D10', 'దశాంశ': 'D10',
  'దశ': 'Dasha', 'దశలు': 'Dasha', 'మహాదశ': 'Mahadasha', 'అంతర్దశ': 'Antardasha', 'యోగాలు': 'Yoga',
};
const defaults: Record<AgentRequest['workflow'], string> = {
  complete: 'Natal Lagna Dasha Navamsa', career: 'Career D10', relationship: 'Marriage Synastry D9', timing: 'Dasha Vimshottari', research: 'Yoga', precision: 'Lagna Navamsa', strength: 'Shadbala Ashtakavarga', transit: 'Transit Dasha',
  muhurta: 'Muhurta Tithi Nakshatra', guidance: 'Remedy Upaya Shanti', explain: 'Lagna Dasha Transit',
};
const tokenize = (s: string) => s.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
/** Whole-token ranking avoids e.g. Mars matching "remarks". Explicit search
 * terms override workflow defaults: no unrelated fallback when nothing matches. */
export function retrieveAgentSources(request: Pick<AgentRequest, 'workflow' | 'topic' | 'tradition'>): ClassicalPassage[] {
  const original = tokenize(request.topic.trim() || defaults[request.workflow]);
  const terms = new Set(original.flatMap((term) => tokenize(aliases[term] ?? term)));
  return CLASSICAL_CORPUS.filter((p) => request.tradition === 'vedic' ? p.tradition === 'Vedic' : request.tradition === 'western' ? p.tradition === 'Western' : true)
    .map((p) => {
      const tags = new Set(p.tags.flatMap(tokenize));
      const words = new Set(tokenize(p.translation));
      return { p, score: [...terms].reduce((score, term) => score + (tags.has(term) ? 3 : words.has(term) ? 1 : 0), 0) };
    })
    .filter(({ score }) => score > 0).sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id))
    .slice(0, 4).map(({ p }) => p);
}
