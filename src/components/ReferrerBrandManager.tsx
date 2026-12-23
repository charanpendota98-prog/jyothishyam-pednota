import React, { useEffect, useRef, useState } from 'react';
import { UserRoundPlus, Trash2, CheckCircle2, ImagePlus, Stamp } from 'lucide-react';
import {
  ACTIVE_REFERRER_KEY,
  REFERRER_LIMITS,
  activeReferrerOf,
  loadActiveReferrerId,
  loadStoredReferrers,
  newReferrerId,
  saveActiveReferrerId,
  saveStoredReferrers,
  sanitizeReferrer,
  type ReferrerBrand,
  type StoredReferrer,
} from '../engine/referrerBook.ts';

interface ReferrerBrandManagerProps {
  /** ఎంచుకున్న పండిట్ (ఉంటే) — PDF పుస్తకం ముద్ర కోసం తల్లి కాంపోనెంట్‌కు తెలియజేస్తాం. */
  onActiveBrandChange: (brand: ReferrerBrand | null) => void;
}

const emptyForm = { name: '', phone: '', titleTe: '', placeTe: '', storyTe: '', photoDataUrl: '' };

/** ఫోటోను చిన్న data-URLగా కుదించు (గరిష్ఠం 300px, JPEG) — localStorage & PDF రెండింటికీ తేలిక. */
async function downscalePhoto(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/')) return null;
  const dataUrl = await new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
  if (!dataUrl) return null;
  try {
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = dataUrl;
    });
    if (!img) return null;
    const maxSide = 300;
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.82);
  } catch {
    return null;
  }
}

/**
 * పండిట్ / రిఫరర్ ముద్ర నిర్వాహకం —
 * పండిట్ గారి ఫోటో, పేరు, ఫోన్, కథ భద్రపరచుకోండి; ఎంచుకుంటే ప్రతి పుస్తకంలో
 * ప్రతి పుట అడుగున వారి ముద్ర, మొదటి పుటలో పెద్ద ఫోటోతో పరిచయం ముద్రించబడతాయి.
 */
export const ReferrerBrandManager: React.FC<ReferrerBrandManagerProps> = ({ onActiveBrandChange }) => {
  const [referrers, setReferrers] = useState<StoredReferrer[]>(() => {
    try {
      return loadStoredReferrers(window.localStorage);
    } catch {
      return [];
    }
  });
  const [activeId, setActiveId] = useState<string | null>(() => {
    try {
      return loadActiveReferrerId(window.localStorage);
    } catch {
      return null;
    }
  });
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [errorTe, setErrorTe] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // సక్రియ ఎంపిక మారినప్పుడల్లా తల్లికి తెలియజేయి + భద్రపరచు
  useEffect(() => {
    try {
      saveActiveReferrerId(window.localStorage, activeId);
    } catch {
      // storage నిషేధితం — ఈ సెషన్‌లో మాత్రమే
    }
    const brand = activeReferrerOf(referrers, activeId);
    onActiveBrandChange(brand ? sanitizeReferrer(brand) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, referrers]);

  const persistList = (list: StoredReferrer[]) => {
    setReferrers(list);
    try {
      saveStoredReferrers(window.localStorage, list);
    } catch {
      // storage నిషేధితం
    }
  };

  const startEdit = (r: StoredReferrer) => {
    setEditingId(r.id);
    setForm({
      name: r.name,
      phone: r.phone,
      titleTe: r.titleTe ?? '',
      placeTe: r.placeTe ?? '',
      storyTe: r.storyTe ?? '',
      photoDataUrl: r.photoDataUrl ?? '',
    });
    setErrorTe(null);
    setIsOpen(true);
  };

  const clearForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setErrorTe(null);
  };

  const handleSave = () => {
    const brand = sanitizeReferrer(form);
    if (!brand) {
      setErrorTe('దయచేసి పేరు మరియు సరైన ఫోన్ నంబర్ (కనీసం 6 అంకెలు) నమోదు చేయండి.');
      return;
    }
    if (editingId) {
      persistList(referrers.map((r) => (r.id === editingId ? { ...brand, id: editingId, createdAt: r.createdAt } : r)));
    } else {
      const rec: StoredReferrer = { ...brand, id: newReferrerId(), createdAt: new Date().toISOString() };
      persistList([...referrers, rec]);
      setActiveId(rec.id); // కొత్తగా భద్రపరిచిన వారినే వెంటనే ముద్రగా ఎంచుకుంటాం
    }
    clearForm();
  };

  const handleDelete = (id: string) => {
    persistList(referrers.filter((r) => r.id !== id));
    if (activeId === id) setActiveId(null);
    if (editingId === id) clearForm();
  };

  const handlePhotoChosen: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = await downscalePhoto(file);
    if (!url) {
      setErrorTe('ఫోటో చదవలేకపోయాం — దయచేసి JPG/PNG చిత్రం ఎంచుకోండి.');
      return;
    }
    if (url.length > REFERRER_LIMITS.photoDataUrl) {
      setErrorTe('ఫోటో చాలా పెద్దది — చిన్న చిత్రం ఎంచుకోండి.');
      return;
    }
    setForm((f) => ({ ...f, photoDataUrl: url }));
    setErrorTe(null);
  };

  const active = activeReferrerOf(referrers, activeId);

  return (
    <div className="no-print bg-[#0F1326] border-2 border-[#5BBFB5]/40 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-3 cursor-pointer hover:bg-[#141932] transition-colors"
      >
        <span className="flex items-center gap-2.5 text-left">
          <Stamp className="w-5 h-5 text-[#5BBFB5] shrink-0" />
          <span>
            <span className="block text-sm font-bold text-[#5BBFB5]">
              పండిట్ / రిఫరర్ ముద్ర — మీ పేరుతో జాతక గ్రంథం (Co-branded Book)
            </span>
            <span className="block text-[11px] text-[#EDE8E0]/70 mt-0.5">
              {active
                ? `ప్రస్తుత ముద్ర: ${active.titleTe ? `${active.titleTe} ` : ''}${active.name} · ${active.phone} — ప్రతి పుట అడుగున & మొదటి పుటలో ముద్రించబడుతుంది`
                : 'పండిట్ గారి ఫోటో, పేరు, ఫోన్, కథ భద్రపరచుకోండి — ప్రతి పుట కింద వారి ముద్ర, మొదటి పుటలో పెద్ద ఫోటోతో పరిచయం అచ్చవుతాయి'}
            </span>
          </span>
        </span>
        <span className="text-[11px] font-bold text-[#C9A96E] border border-[#C9A96E]/50 rounded px-2.5 py-1">
          {isOpen ? 'మూసివేయి ▲' : referrers.length > 0 ? `నిర్వహణ ▼ (${referrers.length} మంది)` : 'కొత్త పండిట్‌ను జోడించండి ▼'}
        </span>
      </button>

      {isOpen && (
        <div className="px-4 pb-4 space-y-4 border-t border-white/10 pt-3.5">
          {/* భద్రపరిచిన పండిట్లు */}
          {referrers.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#C9A96E]">భద్రపరిచిన పండిట్లు — ముద్రగా ఎవరిని వాడాలి?</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {referrers.map((r) => {
                  const isActive = r.id === activeId;
                  return (
                    <div
                      key={r.id}
                      className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 cursor-pointer transition-colors ${
                        isActive ? 'border-[#5BBFB5] bg-[#5BBFB5]/10' : 'border-white/15 bg-[#090C18]/70 hover:border-[#C9A96E]/60'
                      }`}
                      onClick={() => setActiveId(isActive ? null : r.id)}
                    >
                      {r.photoDataUrl ? (
                        <img src={r.photoDataUrl} alt={r.name} className="w-10 h-10 rounded-full object-cover border border-[#C9A96E] shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#141932] border border-[#C9A96E]/50 flex items-center justify-center text-[#C9A96E] font-bold shrink-0">
                          {r.name.slice(0, 1)}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#EDE8E0] truncate">
                          {r.titleTe ? `${r.titleTe} ` : ''}{r.name}
                        </div>
                        <div className="text-[10.5px] text-[#EDE8E0]/60 truncate">{r.phone}{r.placeTe ? ` · ${r.placeTe}` : ''}</div>
                      </div>
                      {isActive && <CheckCircle2 className="w-4 h-4 text-[#5BBFB5] shrink-0" />}
                      <button
                        type="button"
                        title="సవరించు"
                        onClick={(e) => { e.stopPropagation(); startEdit(r); }}
                        className="text-[10.5px] text-[#C9A96E] border border-[#C9A96E]/40 rounded px-1.5 py-0.5 cursor-pointer hover:bg-[#141932]"
                      >
                        సవరించు
                      </button>
                      <button
                        type="button"
                        title="తీసివేయి"
                        aria-label={`${r.name} ను తీసివేయి`}
                        onClick={(e) => { e.stopPropagation(); handleDelete(r.id); }}
                        className="text-[#D46B5E] cursor-pointer hover:text-[#e88a7d]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
              {active && (
                <button
                  type="button"
                  onClick={() => setActiveId(null)}
                  className="text-[11px] text-[#EDE8E0]/70 underline cursor-pointer hover:text-[#EDE8E0]"
                >
                  ప్రస్తుతం “{active.name}” ముద్ర ఎంపికైంది — ముద్ర లేకుండా పుస్తకం కావాలంటే ఇక్కడ నొక్కండి
                </button>
              )}
            </div>
          )}

          {/* కొత్త / సవరణ ఫారం */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-[#C9A96E] flex items-center gap-1.5">
              <UserRoundPlus className="w-4 h-4" />
              {editingId ? 'పండిట్ వివరాలు సవరించండి' : 'కొత్త పండిట్ / రిఫరర్ వివరాలు'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <label className="text-[11px] text-[#EDE8E0]/75 space-y-1">
                <span className="font-semibold">పేరు *</span>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  maxLength={REFERRER_LIMITS.name}
                  placeholder="ఉదా. శ్రీ వేంకటరమణ శాస్త్రి"
                  className="w-full rounded bg-[#090C18] border border-white/20 focus:border-[#5BBFB5] outline-none px-2.5 py-2 text-xs text-[#EDE8E0]"
                />
              </label>
              <label className="text-[11px] text-[#EDE8E0]/75 space-y-1">
                <span className="font-semibold">ఫోన్ నంబర్ *</span>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  maxLength={REFERRER_LIMITS.phone}
                  inputMode="tel"
                  placeholder="ఉదా. 98480 12345"
                  className="w-full rounded bg-[#090C18] border border-white/20 focus:border-[#5BBFB5] outline-none px-2.5 py-2 text-xs text-[#EDE8E0]"
                />
              </label>
              <label className="text-[11px] text-[#EDE8E0]/75 space-y-1">
                <span className="font-semibold">బిరుదా / హోదా</span>
                <input
                  value={form.titleTe}
                  onChange={(e) => setForm((f) => ({ ...f, titleTe: e.target.value }))}
                  maxLength={REFERRER_LIMITS.titleTe}
                  placeholder="ఉదా. జ్యోతిష పండితులు"
                  className="w-full rounded bg-[#090C18] border border-white/20 focus:border-[#5BBFB5] outline-none px-2.5 py-2 text-xs text-[#EDE8E0]"
                />
              </label>
              <label className="text-[11px] text-[#EDE8E0]/75 space-y-1">
                <span className="font-semibold">ఊరు / కేంద్రం</span>
                <input
                  value={form.placeTe}
                  onChange={(e) => setForm((f) => ({ ...f, placeTe: e.target.value }))}
                  maxLength={REFERRER_LIMITS.placeTe}
                  placeholder="ఉదా. కామారెడ్డి, తెలంగాణ"
                  className="w-full rounded bg-[#090C18] border border-white/20 focus:border-[#5BBFB5] outline-none px-2.5 py-2 text-xs text-[#EDE8E0]"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-start gap-3">
              <div className="space-y-1">
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChosen} className="hidden" />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#090C18] text-[#5BBFB5] border border-[#5BBFB5]/50 text-xs font-bold cursor-pointer hover:bg-[#141932]"
                >
                  <ImagePlus className="w-4 h-4" />
                  {form.photoDataUrl ? 'ఫోటో మార్చుకోండి' : 'పండిట్ ఫోటో ఎంచుకోండి'}
                </button>
                {form.photoDataUrl && (
                  <img src={form.photoDataUrl} alt="ఫోటో ప్రివ్యూ" className="w-16 h-16 rounded object-cover border-2 border-[#C9A96E] mt-1" />
                )}
              </div>
              <label className="flex-1 min-w-[240px] text-[11px] text-[#EDE8E0]/75 space-y-1 block">
                <span className="font-semibold">
                  పండిట్ గారి కథ / పరిచయం — మొదటి పుటలో పెద్దగా అచ్చవుతుంది ({form.storyTe.length}/{REFERRER_LIMITS.storyTe})
                </span>
                <textarea
                  value={form.storyTe}
                  onChange={(e) => setForm((f) => ({ ...f, storyTe: e.target.value }))}
                  maxLength={REFERRER_LIMITS.storyTe}
                  rows={4}
                  placeholder="గురువు గారి వంశం, జ్యోతిష సేవ, అనుభవం, విశేషాలు… మీ మాటల్లో రాసుకోండి."
                  className="w-full rounded bg-[#090C18] border border-white/20 focus:border-[#5BBFB5] outline-none px-2.5 py-2 text-xs text-[#EDE8E0] leading-relaxed"
                />
              </label>
            </div>
            {errorTe && <div className="text-[11px] text-[#D46B5E] font-semibold">{errorTe}</div>}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#5BBFB5] text-[#090C18] text-xs font-bold cursor-pointer hover:bg-[#6fd0c6] transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                {editingId ? 'మార్పులు భద్రపరచు' : 'భద్రపరచు & ముద్రగా ఎంచుకో'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={clearForm}
                  className="px-3.5 py-2.5 rounded-lg bg-[#090C18] text-[#EDE8E0] border border-white/20 text-xs font-semibold cursor-pointer hover:border-[#C9A96E]"
                >
                  రద్దు
                </button>
              )}
              <span className="text-[10.5px] text-[#EDE8E0]/50">
                వివరాలు మీ పరికరంలోనే భద్రపడతాయి (local storage) — ఎప్పుడైనా మార్చుకోవచ్చు.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
