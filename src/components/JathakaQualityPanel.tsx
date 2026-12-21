import React, { useMemo } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import type { CompleteChartResult } from '../engine/ephemeris.ts';
import type { AppLanguage, CompleteTeluguJathakamReport } from '../engine/teluguJathakam.ts';
import { auditJathakaQuality } from '../engine/jathakaQuality.ts';

export function JathakaQualityPanel({ chart, report, lang = 'te' }: { chart: CompleteChartResult; report: CompleteTeluguJathakamReport; lang?: AppLanguage }) {
  const quality = useMemo(() => auditJathakaQuality(chart, report), [chart, report]);
  const t = (en: string, te: string) => lang === 'te' ? te : en;
  const passed = quality.chartChecks.filter((c) => c.ok).length;
  const audit = quality.textAudit;
  return <section className={`rounded-xl border p-4 sm:p-5 ${quality.ok ? 'border-[#5BBFB5]/30 bg-[#5BBFB5]/5' : 'border-amber-300/30 bg-amber-300/5'}`} aria-label={t('Jathakam calculation and text checks', 'జాతక గణన, పాఠ్య తనిఖీలు')}>
    <div className="flex items-start gap-3">
      {quality.ok ? <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-[#5BBFB5]" /> : <AlertTriangle className="mt-1 h-5 w-5 shrink-0 text-amber-200" />}
      <div className="min-w-0 flex-1"><h2 className="text-base font-semibold text-[#EDE8E0]">{t('Live calculation & core-report audit', 'గణన & మూల జాతక నివేదిక ప్రత్యక్ష తనిఖీ')}</h2>
        <p className="mt-2 text-xs leading-6 text-[#EDE8E0]/70">{passed}/{quality.chartChecks.length} {t('arithmetic/representation checks passed', 'గణిత/స్థాన తనిఖీలు సరిపోయాయి')}{audit ? ` · ${audit.checked} ${t('recognized placement statements', 'గుర్తించిన స్థాన వాక్యాలు')} · ${audit.failed} ${t('mismatches', 'తేడాలు')} · ${audit.skipped} ${t('ambiguous/skipped', 'అస్పష్టం/పరిశీలించనివి')}` : ''}</p>
        {!audit && <p className="mt-2 text-xs leading-6 text-amber-200">{t('The prose audit currently supports only Vedic whole-sign reports. No text verification is claimed for this convention.', 'పాఠ్య తనిఖీ ప్రస్తుతం వైదిక whole-sign నివేదికలకు మాత్రమే ఉంది. ఈ పద్ధతికి పాఠ్యం ధృవీకరించబడిందని చెప్పడం లేదు.')}</p>}
        <p className="mt-2 text-[11px] leading-5 text-[#EDE8E0]/50">{t('Checks cover coordinates, subdivision arithmetic and recognized placement claims in the core report—not every appendix, source edition or prediction. Passing is not a guarantee of future events.', 'తనిఖీలు స్ఫుటాలు, వర్గ విభజన గణితం, మూల నివేదికలో గుర్తించిన స్థాన వాక్యాలకు మాత్రమే. అన్ని అనుబంధాలు, గ్రంథ మూలాలు, భవిష్యవాణులు తనిఖీ కాలేదు. ఇవి భవిష్యత్తు సంఘటనలకు హామీ కాదు.')}</p>
        <details className="mt-3"><summary className="cursor-pointer text-xs font-medium text-[#C9A96E]">{t('Inspect checks and scope', 'తనిఖీలు, పరిధి చూడండి')}</summary><ul className="mt-3 grid gap-2 text-xs sm:grid-cols-2">{quality.chartChecks.map((check) => <li key={check.id} className={check.ok ? 'text-[#5BBFB5]' : 'text-amber-200'}>{check.ok ? '✓' : '!'} {lang === 'te' ? check.nameTe : check.name}</li>)}</ul>
          {audit && audit.failed > 0 && <ul className="mt-4 space-y-3 text-xs text-amber-200">{audit.checks.filter((c) => !c.ok).slice(0, 12).map((check, i) => <li key={`${check.path}-${i}`} className="break-words">{check.path}: {check.claimTe}<br />{t('Expected', 'ఆశించినది')}: {check.expectedTe} · {t('Actual', 'లభించినది')}: {check.actualTe}</li>)}</ul>}
          <p className="mt-3 break-all text-[10px] text-[#EDE8E0]/40">UTC: {chart.utcIso} · {chart.input.ayanamsa} · {chart.input.houseSystem} · {chart.calculationMethod} · {chart.nodeSphuta.convention} node</p>
        </details>
      </div>
    </div>
  </section>;
}
