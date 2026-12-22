import React, { useEffect, useState } from 'react';
import { resolveLocalCivilTime } from '../engine/localCivilTime.ts';
import { WORLD_CITIES, type BirthInput, type ZodiacTradition } from '../engine/ephemeris.ts';
import { STATE_DISTRICT_ATLAS } from '../engine/teluguJathakam.ts';
import { parseAgentRequest } from '../agents/validation.ts';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { SearchInput } from './ui/SearchInput';
import { SectionCard } from './ui/SectionCard';
import { Compass, Calendar, Clock, MapPin, Home, Save, Search, User } from 'lucide-react';

const places = [
  ...WORLD_CITIES.map((p) => ({ key: `world-${p.id}`, name: p.name, country: p.country, lat: p.lat, lng: p.lng, offset: p.tzOffsetHours, zone: p.tzName })),
  ...STATE_DISTRICT_ATLAS.filter((state) => state.countryTe === 'భారతదేశం').flatMap((state) => state.districts.map((p) => ({ key: `${state.id}-${p.id}`, name: `${p.nameTe} (${p.nameEn})`, country: state.countryTe, lat: p.lat, lng: p.lng, offset: p.tzOffsetHours, zone: 'Asia/Kolkata' }))),
];

export function ReaderBirthDetails({ input, tradition, lang, onApply, onCancel }: { input: BirthInput; tradition: ZodiacTradition; lang: 'te' | 'en'; onApply: (input: BirthInput, tradition: ZodiacTradition) => void; onCancel: () => void }) {
  const t = (en: string, te: string) => lang === 'te' ? te : en;
  const [draft, setDraft] = useState(input);
  const [mode, setMode] = useState(tradition);
  const [error, setError] = useState('');
  const [offsetConfirmed, setOffsetConfirmed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => { setDraft(input); setMode(tradition); setError(''); }, [input, tradition]);
  useEffect(() => setOffsetConfirmed(false), [draft.date, draft.time, draft.timezone, draft.tzOffsetHours]);

  const handleApply = () => {
    try {
      const parsed = parseAgentRequest({ input: draft, tradition: mode, lang });
      if (parsed.input.timezone && resolveLocalCivilTime(parsed.input.date, parsed.input.time, parsed.input.timezone, parsed.input.tzOffsetHours).candidates.length > 1 && !offsetConfirmed) {
        throw new Error(t('This clock time occurs twice. Open location settings and explicitly confirm the recorded UTC offset; a city default is not birth-record evidence.', 'ఈ గడియార సమయం రెండుసార్లు వస్తుంది. స్థలం అమరికలు తెరిచి జన్మ రికార్డులోని UTC offsetను ధృవీకరించండి; స్థలం default offset రికార్డుకు రుజువు కాదు.'));
      }
      onApply({ ...draft, ...parsed.input, timezone: parsed.input.timezone }, parsed.tradition);
    } catch (e: any) {
      setError(e instanceof Error ? e.message : t('Please check the details.', 'వివరాలు సరిచేయండి.'));
    }
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    handleApply();
  }

  return (
    <div className="reader-workspace space-y-6">
      {/* Header Section */}
      <section className="reader-section bg-[#0F1326] border border-[#C9A96E]/35 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <Compass className="w-6 h-6 text-[#C9A96E]" />
              <div>
                <h1 className="text-2xl font-display font-bold text-[#F4F0E8]">{t('Birth Details', 'జన్మ వివరాలు')}</h1>
                <p className="text-[#EDE8E0]/60 text-sm">{t('Check the recorded date, time and place, then open the horoscope.', 'నమోదైన తేదీ, సమయం, స్థలం సరిచూసి జాతకం తెరవండి.')}</p>
              </div>
            </div>
            <p className="text-[#EDE8E0]/50 text-xs">{t('Changes apply only when you submit.', 'కింది బటన్ నొక్కినప్పుడే మార్పులు వర్తిస్తాయి.')}</p>
          </div>
          <div className="flex gap-3">
            <Button variant="primary" size="lg" icon={<Save className="w-4 h-4" />} onClick={handleApply}>
              {t('Open horoscope', 'జాతకం చూడండి')}
            </Button>
            <Button variant="ghost" size="lg" icon={<Home className="w-4 h-4" />} onClick={() => onCancel()}>
              {t('Cancel', 'రద్దు')}
            </Button>
          </div>
        </div>
      </section>

      {/* Name Section */}
      <SectionCard title={t('Name', 'పేరు')} icon={<User className="w-5 h-5 text-[#5BBFB5]" />}>
        <Input
          label={t('Full Name', 'పూర్తి పేరు')}
          value={draft.name}
          onChange={(v) => setDraft({ ...draft, name: v })}
          required
          placeholder={t('Enter full name', 'పూర్తి పేరు నమోదు చేయండి')}
        />
      </SectionCard>

      {/* Date & Time Section */}
      <SectionCard title={t('Date & Time', 'తేదీ & సమయం')} icon={<Calendar className="w-5 h-5 text-[#9B8FD4]" />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label={t('Birth Date', 'జన్మ తేదీ')}
            type="date"
            value={draft.date}
            onChange={(v) => setDraft({ ...draft, date: v })}
            required
          />
          <Input
            label={t('Birth Time', 'జన్మ సమయం')}
            type="time"
            step={1}
            value={draft.time}
            onChange={(v) => setDraft({ ...draft, time: v })}
            required
          />
        </div>
      </SectionCard>

      {/* Place Selection Section */}
      <SectionCard title={t('Birth Place', 'జన్మ స్థలం')} icon={<MapPin className="w-5 h-5 text-[#F4A261]" />}>
        <Select
          label={t('Select Place', 'స్థలం ఎంచుకోండి')}
          value=""
          onChange={(key) => {
            const p = places.find((p) => p.key === key);
            if (p) setDraft({ ...draft, city: p.name, country: p.country, lat: p.lat, lng: p.lng, timezone: p.zone, tzOffsetHours: p.offset });
          }}
          options={[{ value: '', label: draft.city }, ...places.map((p) => ({ value: p.key, label: `${p.name} · ${p.country}` }))]}
          required
        />
        <p className="text-[#EDE8E0]/50 text-xs mt-2">{t('Selecting a listed place updates coordinates and timezone together.', 'జాబితాలో స్థలం ఎంచుకుంటే అక్షాంశం, రేఖాంశం, timezone కలిసి మారుతాయి.')}</p>
      </SectionCard>

      {/* Location Settings Section */}
      <SectionCard title={t('Location Settings', 'స్థల సెట్టింగ్స్')} icon={<Home className="w-5 h-5 text-[#C9A96E]" />}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label={t('Place Name', 'స్థలం పేరు')}
            value={draft.city}
            onChange={(v) => setDraft({ ...draft, city: v })}
            required
          />
          <Input
            label={t('Latitude', 'అక్షాంశం')}
            type="number"
            step="any"
            min={-90}
            max={90}
            value={draft.lat}
            onChange={(v) => setDraft({ ...draft, lat: Number(v) })}
            required
          />
          <Input
            label={t('Longitude', 'రేఖాంశం')}
            type="number"
            step="any"
            min={-180}
            max={180}
            value={draft.lng}
            onChange={(v) => setDraft({ ...draft, lng: Number(v) })}
            required
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <Input
            label={t('UTC Offset', 'UTC Offset (గంటలు)')}
            type="number"
            step="any"
            min={-14}
            max={14}
            value={draft.tzOffsetHours}
            onChange={(v) => setDraft({ ...draft, tzOffsetHours: Number(v) })}
            required
          />
          <Select
            label={t('Tradition', 'పద్ధతి')}
            value={mode}
            onChange={(v) => setMode(v as ZodiacTradition)}
            options={[
              { value: 'vedic', label: t('Vedic · Telugu', 'వైదిక · తెలుగు') },
              { value: 'western', label: 'Western' },
              { value: 'hybrid', label: 'Hybrid' },
            ]}
          />
        </div>
        <label className="flex items-center gap-2 mt-3 cursor-pointer">
          <input type="checkbox" checked={offsetConfirmed} onChange={(e) => setOffsetConfirmed(e.target.checked)} />
          <span className="text-xs text-[#EDE8E0]/80">{t('I verified this UTC offset against the birth record', 'ఈ UTC offsetను జన్మ రికార్డుతో సరిచూశాను')}</span>
        </label>
      </SectionCard>

      {error && (
        <div className="bg-[#D47B7B]/20 border border-[#D47B7B]/40 rounded-xl p-4">
          <p className="text-[#D47B7B] text-sm font-medium">{error}</p>
        </div>
      )}
    </div>
  );
}