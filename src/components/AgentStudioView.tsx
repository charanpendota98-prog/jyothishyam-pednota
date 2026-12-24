import { AdvancedSkillPanel } from './AdvancedSkillPanel.tsx';
import React, { useEffect, useRef, useState } from 'react';
import { Bot, Play, Download, ShieldCheck, GitBranch, Search, Loader2, X, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { AGENT_CATALOG, AGENTS, SKILLS, WORKFLOWS, type WorkflowId } from '../agents/catalog.ts';
import type { AgentRun } from '../agents/orchestrator.ts';
import type { BirthInput, ZodiacTradition } from '../engine/ephemeris.ts';
import type { AppLanguage } from '../engine/teluguJathakam.ts';

interface Props { input: BirthInput; savedProfiles: BirthInput[]; tradition: ZodiacTradition; lang: AppLanguage }
const panel = 'rounded-xl border border-white/10 bg-[#0F1326]';
const field = 'w-full rounded-lg border border-white/15 bg-[#090C18] px-3 py-2.5 text-sm text-[#EDE8E0] outline-none focus:border-[#C9A96E]';

export function AgentStudioView({ input, savedProfiles, tradition, lang }: Props) {
  const t = (en: string, te: string) => lang === 'te' ? te : en;
  const [workflow, setWorkflow] = useState<WorkflowId>('complete');
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState('');
  const [partnerKey, setPartnerKey] = useState('');
  // కొత్త సాధనాలకు అవసరమైన ఇన్‌పుట్లు — ఖాళీగా ఉంటే పంపము (skill ఊహించదు).
  const [shareBirth, setShareBirth] = useState(false);
  const [prashnaQuestion, setPrashnaQuestion] = useState('');
  const [prashnaNumber, setPrashnaNumber] = useState('');
  const [babyName, setBabyName] = useState('');
  const [babyGender, setBabyGender] = useState<'male' | 'female'>('male');
  const [vastuName, setVastuName] = useState('');
  const [vastuLat, setVastuLat] = useState('');
  const [vastuLng, setVastuLng] = useState('');
  const [query, setQuery] = useState('');
  const [run, setRun] = useState<AgentRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const partners = savedProfiles.filter((p) => p !== input && (!p.id || p.id !== input.id));
  const profileKey = (p: BirthInput) => JSON.stringify([p.id, p.name, p.date, p.time, p.lat, p.lng]);
  const partner = partners.find((p) => profileKey(p) === partnerKey);
  const selected = WORKFLOWS.find((w) => w.id === workflow)!;
  const plan = ['chart', ...selected.skills, 'synthesis', 'review'];
  const isMuhurta = workflow === 'muhurta';
  const isGuidance = workflow === 'guidance';
  const isExplain = workflow === 'explain';
  const hasShare = isGuidance || isExplain;
  const vastuReady = vastuName.trim().length > 0 && Number.isFinite(Number(vastuLat)) && Number.isFinite(Number(vastuLng)) && vastuLat.trim() !== '' && vastuLng.trim() !== '';
  const extras = {
    ...(hasShare ? { share: { includeBirthDetails: shareBirth } } : {}),
    ...(isGuidance && prashnaQuestion.trim() ? {
      prashna: {
        question: prashnaQuestion.trim(),
        ...(prashnaNumber.trim() && Number(prashnaNumber) >= 1 && Number(prashnaNumber) <= 249 ? { number: Math.round(Number(prashnaNumber)) } : {}),
      },
    } : {}),
    ...(isGuidance ? { naming: { gender: babyGender, ...(babyName.trim() ? { name: babyName.trim() } : {}) } } : {}),
    ...(isGuidance && vastuReady ? { vastu: { placeName: vastuName.trim(), lat: Number(vastuLat), lng: Number(vastuLng) } } : {}),
  };
  const fingerprint = JSON.stringify({ input, workflow, tradition, lang, asOf, topic, extras, partner: workflow === 'relationship' ? partner : undefined });

  useEffect(() => {
    generation.current++;
    controller.current?.abort();
    setBusy(false);
    setRun(null);
    setError('');
    return () => { generation.current++; controller.current?.abort(); };
  }, [fingerprint]);

  async function execute() {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    const ticket = ++generation.current;
    setBusy(true); setError(''); setRun(null);
    const timeout = window.setTimeout(() => abort.abort(), 45_000);
    try {
      const response = await fetch('/api/agents/run', {
        method: 'POST', signal: abort.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, workflow, tradition, lang, asOf, topic, ...extras, ...(workflow === 'relationship' ? { partner } : {}) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t('Workflow failed. Please retry.', 'Workflow విఫలమైంది. మళ్లీ ప్రయత్నించండి.'));
      if (ticket === generation.current) setRun(data);
    } catch (e) {
      if (ticket === generation.current) setError(abort.signal.aborted ? t('The request timed out. Please retry.', 'అభ్యర్థన సమయం మించిపోయింది. మళ్లీ ప్రయత్నించండి.') : e instanceof Error ? e.message : t('Unable to reach the server.', 'సర్వర్‌ను చేరుకోలేకపోయాము.'));
    } finally {
      window.clearTimeout(timeout);
      if (ticket === generation.current) setBusy(false);
    }
  }
  function cancel() { generation.current++; controller.current?.abort(); setBusy(false); }
  function download() {
    if (!run) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(run, null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = `jyothishya-agents-${run.workflow}-${run.context.asOf}.json`;
    anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const invalidRelationship = workflow === 'relationship' && (!partner || tradition !== 'vedic');
  const visibleSkills = SKILLS.filter((s) => `${s.id} ${s.name.en} ${s.name.te} ${s.description.en} ${s.description.te} ${s.agent}`.toLowerCase().includes(query.toLowerCase()));
  const evidenceCount = run?.steps.reduce((n, s) => n + (s.output?.evidence.length ?? 0), 0) ?? 0;

  return <div className="space-y-6 text-[#EDE8E0]">
    <section className={`${panel} overflow-hidden`}>
      <div className="bg-gradient-to-br from-[#C9A96E]/15 via-transparent to-[#5BBFB5]/10 p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#5BBFB5]"><span className="h-1.5 w-1.5 rounded-full bg-[#5BBFB5]" />{t('Engine-powered • No API key needed', 'గణన ఇంజిన్ ఆధారితం • API key అవసరం లేదు')}</div>
            <h2 className="flex items-center gap-3 text-2xl font-display font-bold md:text-3xl"><Bot className="h-7 w-7 text-[#C9A96E]" />{t('Agent Studio', 'ఏజెంట్ స్టూడియో')}</h2>
            <p className="mt-3 text-sm leading-6 text-[#EDE8E0]/65">{t('Specialist agents. Reusable skills. One transparent evidence trail. Coordinate your existing astrology engines into a reviewable workflow.', 'ప్రత్యేక ఏజెంట్లు, పునర్వినియోగ skills, స్పష్టమైన ఆధారాలు. జ్యోతిష్య గణన ఇంజిన్లను ఒకే workflowలో సమన్వయం చేసి పరిశీలించండి.')}</p>
          </div>
          <span className="rounded-full border border-[#C9A96E]/30 bg-[#090C18]/50 px-3 py-1.5 text-xs text-[#C9A96E]">{t('Deterministic', 'గణన ఆధారితం')} · v{AGENT_CATALOG.version}</span>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
          {[[AGENTS.length, t('Specialist agents', 'ప్రత్యేక ఏజెంట్లు')], [SKILLS.length, t('Registered skills', 'నమోదైన skills')], [WORKFLOWS.length, t('Workflows', 'వర్క్‌ఫ్లోలు')]].map(([value, label]) => <div key={label}><div className="text-2xl font-semibold text-[#C9A96E]">{value}</div><div className="mt-1 text-xs text-white/55">{label}</div></div>)}
        </div>
      </div>
    </section>

    <section className="rounded-xl border border-[#5BBFB5]/20 bg-[#5BBFB5]/5 p-4 text-xs leading-6 text-white/65" aria-label={t('Advanced skills and quality policy', 'Advanced skills, నాణ్యత విధానం')}>
      <strong className="text-[#5BBFB5]">{t('New: precision, strength and transit laboratories.', 'కొత్తవి: సమయ, బల, గోచార పరిశోధన విధానాలు.')}</strong>{' '}{t('Inspect structured calculations and evidence, not a fabricated certainty score. Birth-time sampling is not rectification; automated quality tests cannot establish predictive truth.', 'నిర్మిత ఖచ్చితత్వ శాతాలకు బదులు గణన పట్టికలు, ఆధారాలు పరిశీలించండి. జన్మసమయ నమూనాలు శుద్ధి కాదు; ఆటోమేటిక్ పరీక్షలు భవిష్యవాణులను నిజమని నిరూపించవు.')}
    </section>

    <section className={`${panel} p-5 md:p-6`}>
      <h3 className="text-lg font-semibold">{t('01 / Choose your council', '01 / పరిశీలన విధానం ఎంచుకోండి')}</h3>
      <p className="mt-1 text-xs text-white/50">{t('The coordinator selects only the skills needed for your workflow.', 'ఎంచుకున్న విధానానికి అవసరమైన skills మాత్రమే నడుస్తాయి.')}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {WORKFLOWS.map((w) => <button key={w.id} type="button" aria-pressed={workflow === w.id} onClick={() => setWorkflow(w.id)} className={`rounded-xl border p-4 text-left transition-colors ${workflow === w.id ? 'border-[#C9A96E]/70 bg-[#C9A96E]/10' : 'border-white/10 bg-[#090C18]/50 hover:border-white/30'}`}>
          <div className="mb-3 flex items-center justify-between"><GitBranch className={`h-4 w-4 ${workflow === w.id ? 'text-[#C9A96E]' : 'text-white/40'}`} /><span className="text-[10px] text-white/40">{w.skills.length + 3} skills</span></div>
          <div className={`text-sm font-semibold ${workflow === w.id ? 'text-[#C9A96E]' : ''}`}>{w.name[lang]}</div>
          <p className="mt-2 text-xs leading-5 text-white/55">{w.description[lang]}</p>
        </button>)}
      </div>
      <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); if (!busy && !invalidRelationship) void execute(); }}>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className="mb-2 block text-xs text-white/65" htmlFor="agent-date">{t('Analysis date · evaluated at 12:00 UTC', 'విశ్లేషణ తేదీ · మధ్యాహ్నం 12:00 UTC')}</label><input id="agent-date" className={field} type="date" min="1800-01-01" max="2200-12-31" required value={asOf} onChange={(e) => setAsOf(e.target.value)} /></div>
          <div><div className="mb-2 text-xs text-white/65">{t('Active birth profile', 'ఎంచుకున్న జన్మ వివరాలు')}</div><div className={`${field} border-dashed text-white/65`}>{input.name}<div className="mt-1 text-[11px] text-white/40">{input.date} · {input.time} · {tradition} · {input.ayanamsa}</div></div></div>
        </div>
        {workflow === 'relationship' && <div><label htmlFor="agent-partner" className="mb-2 block text-xs text-white/65">{t('Compare with an explicitly selected profile', 'పోలిక కోసం భాగస్వామి జాతకం ఎంచుకోండి')}</label><select id="agent-partner" className={field} required value={partnerKey} onChange={(e) => setPartnerKey(e.target.value)}><option value="">{t('Select partner…', 'భాగస్వామిని ఎంచుకోండి…')}</option>{partners.map((p) => <option key={profileKey(p)} value={profileKey(p)}>{p.name} · {p.date}</option>)}</select>{tradition !== 'vedic' && <p className="mt-2 text-xs text-amber-300" role="alert">{t('Select the Vedic tradition in the workspace to use Ashta Koota.', 'అష్టకూట పొందిక కోసం workspaceలో వైదిక సంప్రదాయాన్ని ఎంచుకోండి.')}</p>}</div>}
        {(selected.skills.includes('sources') || isMuhurta || isGuidance) && <div><label className="mb-2 block text-xs text-white/65" htmlFor="agent-topic">{isMuhurta ? t('Purpose (e.g. marriage, house warming, business)', 'కార్యం (ఉదా: వివాహం, గృహప్రవేశం, వ్యాపారం)') : isGuidance ? t('Optional focus words', 'ఐచ్ఛిక అంశం పదాలు') : t('Optional source-search keywords (not an AI chat prompt)', 'ఐచ్ఛిక గ్రంథ శోధన పదాలు (AI chat ప్రశ్న కాదు)')}</label><input id="agent-topic" className={field} maxLength={400} placeholder={t('e.g. Jupiter, Navamsa, Career', 'ఉదా: Jupiter, Navamsa, Career')} value={topic} onChange={(e) => setTopic(e.target.value)} /><p className="mt-1.5 text-[11px] text-white/40">{t('English keywords and common Telugu terms are supported. Unmatched searches return no references, not unrelated defaults.', 'English పదాలు, సాధారణ తెలుగు పదాలు ఉపయోగించవచ్చు. సరిపోలకపోతే సంబంధం లేని సూచనలు చూపించబడవు.')}</p></div>}
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#090C18] p-3 text-[10px] text-white/50" aria-label={t('Execution plan', 'అమలు ప్రణాళిక')}><GitBranch className="mr-1 h-3.5 w-3.5 text-[#5BBFB5]" />{plan.map((id, i) => <React.Fragment key={id}>{i > 0 && <ArrowRight className="h-3 w-3 opacity-40" />}<span>{SKILLS.find((s) => s.id === id)?.name[lang]}</span></React.Fragment>)}</div>
        <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
          <button type="submit" disabled={busy || invalidRelationship} className="inline-flex items-center gap-2 rounded-lg bg-[#C9A96E] px-5 py-2.5 text-sm font-semibold text-[#090C18] disabled:opacity-40 hover:enabled:bg-[#ddbf89]">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}{busy ? t('Running council…', 'పరిశీలన జరుగుతోంది…') : t('Run agent workflow', 'ఏజెంట్ workflow నడపండి')}</button>
          {busy && <button type="button" onClick={cancel} className="flex items-center gap-1 px-3 py-2 text-xs text-white/60"><X className="h-3 w-3" />{t('Cancel request', 'అభ్యర్థన రద్దు')}</button>}
          <span className="text-[11px] text-white/40">{t('No external AI calls. Runs are not saved by this feature.', 'బాహ్య AI కాల్స్ లేవు. ఈ feature ఫలితాలను నిల్వ చేయదు.')}</span>
        </div>
      </form>
      {busy && <p role="status" className="mt-4 text-xs text-[#5BBFB5]">{t('Executing dependency-aware skills. The complete trace appears when the run finishes.', 'Skills అమలవుతున్నాయి. పూర్తయిన తర్వాత execution trace కనిపిస్తుంది.')}</p>}
      {error && <div role="alert" className="mt-4 rounded-lg border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{error}</div>}
    </section>

    {run && <section className={`${panel} p-5 md:p-6`} aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div><h3 className="text-lg font-semibold">{t('02 / Council findings', '02 / మండలి పరిశీలన')}</h3><p className="mt-1 text-xs text-white/50">{run.status} · {run.durationMs} ms · {evidenceCount} {t('evidence records', 'ఆధారాలు')} · {run.context.asOf} (12:00 UTC)</p></div>
        <button onClick={download} className="flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs hover:bg-white/5"><Download className="h-3.5 w-3.5" />{t('Export JSON', 'JSON ఎగుమతి')}</button>
      </div>
      <p className="mt-4 text-xs text-white/55">{t('Data coverage', 'సమాచార లభ్యత')}: {run.coverage.available} {t('available', 'అందుబాటులో')} · {run.coverage.unavailable} {t('unavailable', 'అందుబాటులో లేనివి')} · {run.coverage.notApplicable} {t('not applicable', 'వర్తించనివి')}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">{run.checks.map((c) => <div key={c.name} className={`flex items-center gap-2 rounded-lg border p-3 text-xs ${c.ok ? 'border-[#5BBFB5]/20 bg-[#5BBFB5]/5 text-[#5BBFB5]' : 'border-amber-300/20 bg-amber-300/5 text-amber-200'}`}>{c.ok ? <ShieldCheck className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}{c.name}</div>)}</div>
      <p className="mt-3 text-[11px] text-white/40">{t('Checks assess internal integrity, not predictive accuracy or independent source verification.', 'తనిఖీలు అంతర్గత సమగ్రతకు మాత్రమే; ఫలితాల ఖచ్చితత్వానికి లేదా మూల గ్రంథ ధృవీకరణకు కాదు.')}</p>
      <div className="mt-5 grid gap-3 md:grid-cols-2">{run.steps.filter((s) => !['synthesis', 'review', 'sources'].includes(s.id)).flatMap((s) => s.output?.findings.slice(0, 1) ?? []).map((f) => <div key={f.title} className="rounded-lg border border-[#C9A96E]/15 bg-[#C9A96E]/[0.03] p-4"><h4 className="text-sm font-semibold text-[#C9A96E]">{f.title}</h4><p className="mt-2 text-xs leading-6 text-white/65">{f.detail}</p><p className="mt-2 text-[10px] text-white/35">{t('Calculation evidence in the steps below', 'గణన ఆధారాలు కింది దశల్లో ఉన్నాయి')}</p></div>)}</div>
      <h4 className="mt-6 text-xs font-semibold uppercase tracking-wider text-white/45">{t('Execution trace & evidence', 'అమలు దశలు & ఆధారాలు')}</h4>
      <div className="mt-3 space-y-3">{run.steps.map((step, i) => {
        const meta = SKILLS.find((s) => s.id === step.id);
        const agent = AGENTS.find((a) => a.id === step.agent);
        return <details key={step.id} data-skill-id={step.id} className="group min-w-0 rounded-lg border border-white/10 bg-[#090C18]/60" open={step.status !== 'completed' || step.output?.coverage !== 'available' ? true : undefined}>
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-4 hover:bg-white/[0.02]"><span className="text-[11px] tabular-nums text-white/30">{String(i + 1).padStart(2, '0')}</span>{step.status === 'completed' && step.output?.coverage === 'available' ? <CheckCircle2 className="h-4 w-4 text-[#5BBFB5]" /> : <AlertTriangle className="h-4 w-4 text-amber-300" />}<span className="flex-1 text-sm font-medium">{meta?.name[lang] ?? step.id}<span className="mt-1 block text-[10px] font-normal text-white/40">{agent?.name[lang]} · {step.durationMs} ms · {step.status} · {step.output?.coverage}</span></span><span className="text-xs text-[#C9A96E] group-open:rotate-90">›</span></summary>
          <div className="min-w-0 space-y-4 border-t border-white/5 p-4">
            {step.error && <p className="text-sm text-amber-200">{step.error}</p>}
            {step.output && <><p className="text-xs leading-6 text-white/60">{step.output.summary}</p>{step.output.data && <AdvancedSkillPanel data={step.output.data} lang={lang} />}<div className="space-y-3">{step.output.findings.map((f, idx) => <div key={`${idx}-${f.title}`} className="border-l-2 border-[#C9A96E]/40 pl-3"><h4 className="text-sm font-medium text-[#C9A96E]">{f.title}</h4><p className="mt-1 break-words text-xs leading-6 text-white/70">{f.detail}</p><div className="mt-1 break-words text-[10px] text-[#5BBFB5]/70">{f.evidenceIds.join(' · ')}</div></div>)}</div>
              {step.output.evidence.length > 0 && <div className="space-y-2"><h4 className="text-xs font-semibold text-white/50">{t('Evidence records', 'ఆధార వివరాలు')}</h4>{step.output.evidence.map((e) => <div key={e.id} className="rounded-md border border-white/5 bg-[#0F1326] p-3 text-xs"><div className="flex flex-wrap justify-between gap-2"><span className="font-medium text-[#5BBFB5]">{e.label}</span><span className="text-[10px] text-white/35">{e.kind}</span></div><p className="mt-1.5 break-words leading-6 text-white/70">{e.value}</p><p className="mt-1 break-all font-mono text-[10px] text-white/30">{e.id} · {e.source}</p></div>)}</div>}
            </>}
          </div>
        </details>;
      })}</div>
      <div className="mt-5 rounded-lg border border-amber-200/10 bg-amber-200/5 p-4"><h4 className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#C9A96E]"><AlertTriangle className="h-3.5 w-3.5" />{t('Limitations & responsible use', 'పరిమితులు & బాధ్యతాయుత వినియోగం')}</h4><ul className="list-disc space-y-2 pl-4 text-xs leading-6 text-white/55">{run.warnings.map((w) => <li key={w}>{w}</li>)}</ul></div>
    </section>}

    <section className={`${panel} p-5 md:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-semibold">{t('Skill registry', 'Skill రిజిస్ట్రీ')}</h3><div className="relative"><Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-white/35" /><input aria-label={t('Search skills', 'Skills వెతకండి')} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Search skills…', 'Skills వెతకండి…')} className="rounded-lg border border-white/10 bg-[#090C18] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#C9A96E]" /></div></div>
      <div className="mt-4 grid gap-3 md:grid-cols-3">{visibleSkills.map((s) => <div key={s.id} className={`rounded-lg border p-4 ${plan.includes(s.id) ? 'border-[#C9A96E]/25 bg-[#C9A96E]/[0.03]' : 'border-white/5'}`}><div className="flex justify-between gap-2"><h4 className="text-sm font-medium">{s.name[lang]}</h4>{plan.includes(s.id) && <span className="text-[10px] text-[#C9A96E]">{t('in plan', 'ప్రణాళికలో')}</span>}</div><p className="mt-2 text-xs leading-5 text-white/50">{s.description[lang]}</p><div className="mt-3 text-[10px] text-[#5BBFB5]/70">{s.id} · {s.agent}</div></div>)}</div>
      {!visibleSkills.length && <p className="py-6 text-center text-sm text-white/50">{t('No matching skills.', 'సరిపోలే skills లేవు.')}</p>}
      <div className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2 lg:grid-cols-3">{AGENTS.map((a) => <div key={a.id} className="flex gap-3"><Bot className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A96E]/60" /><div><h4 className="text-xs font-semibold text-white/75">{a.name[lang]}</h4><p className="mt-1 text-[11px] leading-5 text-white/40">{a.role[lang]}</p></div></div>)}</div>
    </section>
  </div>;
}
