export type LocalizedText = { en: string; te: string };
export type WorkflowId = 'complete' | 'career' | 'relationship' | 'timing' | 'research';
export type SkillId = 'chart' | 'houses' | 'dasha' | 'varga' | 'yoga' | 'sources' | 'synastry' | 'jathaka' | 'synthesis' | 'review';
export type AgentId = 'coordinator' | 'calculator' | 'timing' | 'scholar' | 'relationship' | 'reviewer';

export const AGENTS: { id: AgentId; name: LocalizedText; role: LocalizedText }[] = [
  { id: 'coordinator', name: { en: 'Synthesis coordinator', te: 'సమన్వయ ఏజెంట్' }, role: { en: 'Plans dependencies and assembles evidence, without inventing predictions.', te: 'Skills క్రమాన్ని నిర్ణయించి ఆధారాలను సమన్వయం చేస్తుంది.' } },
  { id: 'calculator', name: { en: 'Chart analyst', te: 'కుండలి విశ్లేషకుడు' }, role: { en: 'Calculates chart facts, house lords, vargas and yogas.', te: 'గ్రహ స్థితులు, భావాధిపతులు, వర్గాలు, యోగాలు పరిశీలిస్తుంది.' } },
  { id: 'timing', name: { en: 'Dasha specialist', te: 'దశా నిపుణుడు' }, role: { en: 'Resolves periods against your explicit analysis date.', te: 'ఎంచుకున్న తేదీకి దశా కాలాలను పరిశీలిస్తుంది.' } },
  { id: 'scholar', name: { en: 'Source researcher', te: 'గ్రంథ పరిశోధకుడు' }, role: { en: 'Retrieves relevant entries from the bundled classical corpus.', te: 'అంతర్గత గ్రంథ సూచికలో సంబంధిత అంశాలను వెతుకుతుంది.' } },
  { id: 'relationship', name: { en: 'Compatibility analyst', te: 'పొందిక విశ్లేషకుడు' }, role: { en: 'Uses two explicit profiles for traditional Ashta Koota comparison.', te: 'ఎంచుకున్న రెండు జాతకాల అష్టకూట గుణాలను పోలుస్తుంది.' } },
  { id: 'reviewer', name: { en: 'Evidence reviewer', te: 'ఆధార సమీక్షకుడు' }, role: { en: 'Checks evidence links, numerical integrity and limitations.', te: 'ఆధార లింకులు, గణన సమగ్రత, పరిమితులను తనిఖీ చేస్తుంది.' } },
];

export const SKILLS: { id: SkillId; agent: AgentId; name: LocalizedText; description: LocalizedText; dependencies: SkillId[] }[] = [
  { id: 'chart', agent: 'calculator', name: { en: 'Chart foundation', te: 'కుండలి పునాది' }, description: { en: 'Birth-time resolution, Lagna and planetary coordinates.', te: 'జనన సమయం, లగ్నం, గ్రహ స్ఫుటాల గణన.' }, dependencies: [] },
  { id: 'houses', agent: 'calculator', name: { en: 'House & strength evidence', te: 'భావాలు & బలం' }, description: { en: 'Focus-specific house lords and computed Shadbala ratios.', te: 'ఎంచుకున్న భావాధిపతులు, షడ్బల నిష్పత్తులు.' }, dependencies: ['chart'] },
  { id: 'dasha', agent: 'timing', name: { en: 'Date-aware dasha', te: 'తేదీ ఆధారిత దశలు' }, description: { en: 'Mahadasha and Antardasha at a specified date, not a cached current flag.', te: 'ఎంచుకున్న తేదీకి మహాదశ, అంతర్దశ గుర్తింపు.' }, dependencies: ['chart'] },
  { id: 'varga', agent: 'calculator', name: { en: 'D9 / D10 cross-check', te: 'నవాంశ / దశాంశ పరిశీలన' }, description: { en: 'D1, D9 and D10 placements and Vargottama comparison.', te: 'D1, D9, D10 స్థానాలు, వర్గోత్తమ పోలిక.' }, dependencies: ['chart'] },
  { id: 'yoga', agent: 'calculator', name: { en: 'Yoga evidence', te: 'యోగ ఆధారాలు' }, description: { en: 'Reports only yogas detected by the existing calculation engine.', te: 'గణన ఇంజిన్ గుర్తించిన యోగాలను మాత్రమే చూపుతుంది.' }, dependencies: ['chart'] },
  { id: 'sources', agent: 'scholar', name: { en: 'Classical retrieval', te: 'గ్రంథ సూచిక శోధన' }, description: { en: 'Tradition-aware topic retrieval with corpus IDs and references.', te: 'సంప్రదాయం, అంశం ఆధారంగా గ్రంథ సూచనలు.' }, dependencies: ['chart'] },
  { id: 'synastry', agent: 'relationship', name: { en: 'Two-profile compatibility', te: 'రెండు జాతకాల పొందిక' }, description: { en: 'Ashta Koota score and individual matching factors.', te: 'అష్టకూట గుణాలు, ప్రతి కూటం వివరాలు.' }, dependencies: ['chart'] },
  { id: 'jathaka', agent: 'reviewer', name: { en: 'Core Jathakam text audit', te: 'జాతక మూల పాఠ్య తనిఖీ' }, description: { en: 'Checks recognized placement claims in the generated core report against the chart. Whole-sign Vedic only; not every appendix.', te: 'మూల నివేదికలో గుర్తించిన స్థాన వాక్యాలను చక్రంతో పోలుస్తుంది. వైదిక whole-sign మాత్రమే; అన్ని అనుబంధాలకు కాదు.' }, dependencies: ['chart'] },
  { id: 'synthesis', agent: 'coordinator', name: { en: 'Evidence synthesis', te: 'ఆధారాల సమన్వయం' }, description: { en: 'Combines successful findings and explicitly reports missing skills.', te: 'పూర్తయిన ఫలితాలను కలిపి, లోటు ఉన్న skills చూపుతుంది.' }, dependencies: ['chart'] },
  { id: 'review', agent: 'reviewer', name: { en: 'Integrity review', te: 'సమగ్రత సమీక్ష' }, description: { en: 'Validates result provenance, coordinates and execution completeness.', te: 'ఫలితాల మూలాలు, స్ఫుటాలు, అమలు స్థితి తనిఖీ.' }, dependencies: ['synthesis'] },
];

export const WORKFLOWS: { id: WorkflowId; name: LocalizedText; description: LocalizedText; skills: SkillId[] }[] = [
  { id: 'complete', name: { en: 'Complete chart council', te: 'సంపూర్ణ జాతక మండలి' }, description: { en: 'A coordinated review of chart, periods, vargas, yogas and sources.', te: 'కుండలి, దశలు, వర్గాలు, యోగాలు, గ్రంథ సూచనల సమగ్ర పరిశీలన.' }, skills: ['houses', 'dasha', 'varga', 'yoga', 'sources', 'jathaka'] },
  { id: 'career', name: { en: 'Career research', te: 'వృత్తి పరిశీలన' }, description: { en: 'Houses 2, 6, 9, 10 and 11, D10 and dasha context.', te: '2, 6, 9, 10, 11 భావాలు, దశాంశం, దశా సందర్భం.' }, skills: ['houses', 'dasha', 'varga', 'sources'] },
  { id: 'relationship', name: { en: 'Relationship comparison', te: 'వివాహ పొందిక పరిశీలన' }, description: { en: 'Explicit partner comparison, D9 and relevant house evidence.', te: 'ఎంచుకున్న భాగస్వామి జాతకంతో పొందిక, నవాంశ పరిశీలన.' }, skills: ['houses', 'varga', 'synastry', 'sources'] },
  { id: 'timing', name: { en: 'Period explorer', te: 'దశా కాల పరిశోధన' }, description: { en: 'Inspect date-specific periods with planetary strength context.', te: 'నిర్దిష్ట తేదీకి దశలు, గ్రహ బలం పరిశీలన.' }, skills: ['dasha', 'houses', 'sources'] },
  { id: 'research', name: { en: 'Classical evidence audit', te: 'గ్రంథాధార పరిశీలన' }, description: { en: 'Detected yoga conditions and topic-ranked corpus references.', te: 'గుర్తించిన యోగాలు, అంశానికి సంబంధించిన గ్రంథ సూచనలు.' }, skills: ['yoga', 'sources'] },
];

export const AGENT_CATALOG = { version: '1.1.0', mode: 'deterministic-engine-agents', agents: AGENTS, skills: SKILLS, workflows: WORKFLOWS };
