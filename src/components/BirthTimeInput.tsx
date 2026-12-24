import React from 'react';

/**
 * జన్మ సమయం నమోదు — 12 గంటల గడియారం + స్పష్టమైన AM / PM.
 *
 * బ్రౌజర్ యొక్క `<input type="time">` కొన్ని ఫోన్లలో 24 గంటల గడియారంగా మాత్రమే
 * కనిపిస్తుంది — "08:45" అంటే ఉదయమా, సాయంత్రమా అనే సందేహం మిగిలిపోతుంది.
 * ఇక్కడ గంట (1–12), నిమిషం, AM/PM మూడూ విడివిడిగా చూపిస్తాము; లోపలికి మాత్రం
 * ప్రామాణిక 24-గంటల `HH:MM` (లేదా `HH:MM:SS`) రూపంలోనే ఇస్తాము.
 */
export interface BirthTimeInputProps {
  /** 24-గంటల రూపం: "HH:MM" లేదా "HH:MM:SS". */
  value: string;
  /** 24-గంటల రూపంలోనే తిరిగి ఇస్తుంది. */
  onChange: (value24: string) => void;
  /** సెకన్లు కూడా నమోదు చేయాలా (పుట్టిన సమయం సెకన్ల వరకు తెలిస్తే). */
  withSeconds?: boolean;
  /** ఇన్‌పుట్‌లకు వర్తించే క్లాస్ (థీమ్‌కు సరిపోయేలా). */
  inputClassName?: string;
  /** లేబుల్ క్లాస్. */
  labelClassName?: string;
  /** తెలుగులో చూపాలా (డిఫాల్ట్ అవును). */
  lang?: 'te' | 'en';
  /** దృశ్యమానం కాని లేబుల్ మాత్రమే కావాలా (చుట్టూ ఇప్పటికే లేబుల్ ఉంటే). */
  hideLabel?: boolean;
  /** 24-గంటల రూపాన్ని పక్కన చూపాలా (డిఫాల్ట్: చూపించము — 12 గం. + AM/PM చాలు). */
  show24h?: boolean;
}

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const SECONDS = Array.from({ length: 60 }, (_, i) => i);

export function parseTime24(value: string): { hour12: number; minute: number; second: number; meridiem: 'AM' | 'PM' } {
  const parts = (value || '00:00').split(':').map((p) => Number(p));
  const h24 = Number.isFinite(parts[0]) ? Math.min(23, Math.max(0, Math.trunc(parts[0]))) : 0;
  const minute = Number.isFinite(parts[1]) ? Math.min(59, Math.max(0, Math.trunc(parts[1]))) : 0;
  const second = Number.isFinite(parts[2]) ? Math.min(59, Math.max(0, Math.trunc(parts[2]))) : 0;
  const meridiem: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { hour12, minute, second, meridiem };
}

export function formatTime24(hour12: number, minute: number, meridiem: 'AM' | 'PM', second = 0, withSeconds = false): string {
  const base = hour12 % 12;
  const h24 = meridiem === 'PM' ? base + 12 : base;
  const pad = (n: number) => String(n).padStart(2, '0');
  return withSeconds ? `${pad(h24)}:${pad(minute)}:${pad(second)}` : `${pad(h24)}:${pad(minute)}`;
}

/** "02:02 AM" లాంటి స్పష్టమైన మానవ-పఠన రూపం. */
export function humanTime12(value: string): string {
  const { hour12, minute, second, meridiem } = parseTime24(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  const secPart = value.split(':').length > 2 ? `:${pad(second)}` : '';
  return `${pad(hour12)}:${pad(minute)}${secPart} ${meridiem}`;
}

const BirthTimeInput: React.FC<BirthTimeInputProps> = ({
  value,
  onChange,
  withSeconds = false,
  inputClassName = 'birth-input',
  labelClassName,
  lang = 'te',
  hideLabel = false,
  show24h = false,
}) => {
  const { hour12, minute, second, meridiem } = parseTime24(value);
  const emit = (nextHour: number, nextMinute: number, nextMeridiem: 'AM' | 'PM', nextSecond = second) =>
    onChange(formatTime24(nextHour, nextMinute, nextMeridiem, nextSecond, withSeconds));

  const t = (te: string, en: string) => (lang === 'te' ? te : en);
  const groupLabel = t('జన్మ సమయం — గంట, నిమిషం, ఉదయం/సాయంత్రం ఎంచుకోండి', 'Birth time — pick hour, minute and AM/PM');

  return (
    <div className="w-full">
      {!hideLabel && (
        <span className={`block mb-1 text-xs font-semibold ${labelClassName ?? ''}`}>
          {t('పుట్టిన సమయం', 'Birth time')}
        </span>
      )}
      <div className="birth-time-group flex flex-wrap items-center gap-1.5" role="group" aria-label={groupLabel}>
        <select
          aria-label={t('గంట (1–12)', 'Hour (1–12)')}
          className={inputClassName}
          style={{ width: 'auto', minWidth: 62, flex: '0 0 auto' }}
          value={hour12}
          onChange={(e) => emit(Number(e.target.value), minute, meridiem)}
        >
          {HOURS.map((h) => (
            <option key={h} value={h}>{String(h).padStart(2, '0')}</option>
          ))}
        </select>
        <span className="text-[#C9A96E] font-bold shrink-0">:</span>
        <select
          aria-label={t('నిమిషం', 'Minute')}
          className={inputClassName}
          style={{ width: 'auto', minWidth: 62, flex: '0 0 auto' }}
          value={minute}
          onChange={(e) => emit(hour12, Number(e.target.value), meridiem)}
        >
          {MINUTES.map((m) => (
            <option key={m} value={m}>{String(m).padStart(2, '0')}</option>
          ))}
        </select>
{withSeconds && (
          <>
            <span className="text-[#C9A96E] font-bold shrink-0">:</span>
            <select
              aria-label={t('సెకను', 'Second')}
              className={inputClassName}
              style={{ width: 'auto', minWidth: 58, flex: '0 0 auto' }}
              value={second}
              onChange={(e) => emit(hour12, minute, meridiem, Number(e.target.value))}
            >
              {SECONDS.map((s) => (
                <option key={s} value={s}>{String(s).padStart(2, '0')}</option>
              ))}
            </select>
          </>
        )}
        <div className="inline-flex overflow-hidden rounded-lg border border-[#C9A96E]/60 shrink-0" role="group" aria-label={t('ఉదయం లేదా సాయంత్రం', 'AM or PM')}>
          {(['AM', 'PM'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={meridiem === m}
              aria-label={m === 'AM' ? t('ఉదయం (AM)', 'AM (morning)') : t('సాయంత్రం (PM)', 'PM (evening)')}
              title={m === 'AM' ? t('ఉదయం (AM)', 'AM (morning)') : t('సాయంత్రం (PM)', 'PM (evening)')}
              onClick={() => emit(hour12, minute, m)}
              className={`px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer min-w-[38px] ${
                meridiem === m ? 'bg-[#C9A96E] text-[#090C18]' : 'bg-transparent text-[#C9A96E] hover:bg-[#C9A96E]/15'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        {show24h && <span className="text-[11px] text-[#C9A96E]/80 font-mono-tabular whitespace-nowrap" title={t('లోపలికి నిల్వ అయ్యే 24-గంటల రూపం', 'Stored 24-hour value')}>
          ({withSeconds ? (value || '--:--:--').slice(0, 8) : (value || '--:--').slice(0, 5)})
        </span>}
      </div>
    </div>
  );
};

export default BirthTimeInput;
