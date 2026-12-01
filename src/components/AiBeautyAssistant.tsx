import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Sparkles, X, CheckCircle2, Sun, Moon, ChevronRight, RefreshCw, ArrowLeft, Ban, Lightbulb } from 'lucide-react';
import { Product, SkinType, SkinConcern } from '../types';
import { skinMatch, SCAN_STEPS, CLIMATES, UNDERTONES, Climate, Undertone } from '../utils/skinMatch';
import { displayTitle } from '../utils/display';

interface AiBeautyAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onSelectProduct: (product: Product) => void;
}

const SKIN_TYPES: SkinType[] = ['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal', 'Acne-Prone'];
const CONCERNS: SkinConcern[] = [
  'Acne & Blemishes', 'Hydration & Dryness', 'Dullness & Glow', 'Pigmentation & Dark Spots',
  'Barrier Repair', 'Oil Control & Pores', 'Sun Protection',
];
const UNDERTONE_SWATCH: Record<Undertone, string> = { Warm: '#c68863', Olive: '#a88b5c', Neutral: '#b07b5e', Deep: '#6b4530' };
const STEP_MS = 650;

const chip = (on: boolean) =>
  `py-2 px-2.5 rounded-lg text-xs font-medium border text-center transition-colors ${
    on ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-stone-700 border-rose-100 hover:bg-rose-50'
  }`;

export const AiBeautyAssistant: React.FC<AiBeautyAssistantProps> = ({ isOpen, onClose, products, onSelectProduct }) => {
  const reduce = useReducedMotion();
  const [skinType, setSkinType] = useState<SkinType>('Combination');
  const [concerns, setConcerns] = useState<SkinConcern[]>(['Pigmentation & Dark Spots', 'Sun Protection']);
  const [climate, setClimate] = useState<Climate>('Hot plains');
  const [undertone, setUndertone] = useState<Undertone>('Warm');
  const [prompt, setPrompt] = useState('');
  const [phase, setPhase] = useState<'form' | 'scanning' | 'result'>('form');
  const [step, setStep] = useState(0);
  const [shuffle, setShuffle] = useState(0);
  const [tab, setTab] = useState<'picks' | 'routine'>('picks');

  const result = useMemo(
    () => skinMatch({ skinType, concerns, climate, undertone, prompt, shuffle }, products),
    [skinType, concerns, climate, undertone, prompt, shuffle, products]
  );

  useEffect(() => {
    if (phase !== 'scanning') return;
    if (step >= SCAN_STEPS.length) { setPhase('result'); return; }
    const t = setTimeout(() => setStep((s) => s + 1), reduce ? 120 : STEP_MS);
    return () => clearTimeout(t);
  }, [phase, step, reduce]);

  const scan = () => { setStep(0); setTab('picks'); setPhase('scanning'); };
  const reshuffle = () => { setShuffle((s) => s + 1); scan(); };
  const toggleConcern = (c: SkinConcern) =>
    setConcerns((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  const open = (p: Product) => { onSelectProduct(p); onClose(); };
  const price = (p: Product) => {
    const inStock = p.offers.filter((o) => o.inStock);
    return (inStock.length ? inStock : p.offers).reduce((m, o) => (o.price < m.price ? o : m));
  };

  if (!isOpen) return null;

  const fade = (i = 0) => ({
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.35, delay: reduce ? 0 : i * 0.07, ease: [0.22, 1, 0.36, 1] as const },
  });

  const routine = [
    { when: 'AM', icon: Sun, label: 'Cleanse and treat', p: result.picks[0] },
    { when: 'AM', icon: Sun, label: 'Moisturise and SPF', p: result.picks[1] },
    { when: 'PM', icon: Moon, label: 'Night active', p: result.picks[2] },
    { when: 'PM', icon: Moon, label: 'Repair and seal', p: result.picks[3] },
  ].filter((x) => x.p);

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/50 flex justify-end" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Skinora skin match"
        className="w-full max-w-lg bg-white h-full shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-rose-100 bg-rose-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-base text-stone-900">Skinora Skin Match</h2>
              <p className="text-[11px] text-stone-500">Made for Indian skin, weather and budgets</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1.5 text-stone-400 hover:text-stone-700 rounded-full hover:bg-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <AnimatePresence mode="wait">
            {phase === 'form' && (
              <motion.div key="form" className="space-y-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <section className="space-y-2">
                  <h3 className="text-xs font-bold text-stone-800">1. How does your skin feel by afternoon?</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {SKIN_TYPES.map((t) => (
                      <button key={t} onClick={() => setSkinType(t)} className={chip(skinType === t)}>{t}</button>
                    ))}
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-xs font-bold text-stone-800">2. Your undertone</h3>
                  <div className="grid grid-cols-4 gap-2">
                    {UNDERTONES.map((u) => (
                      <button key={u} onClick={() => setUndertone(u)} className={`${chip(undertone === u)} flex flex-col items-center gap-1`}>
                        <span className="w-5 h-5 rounded-full border border-white/60" style={{ background: UNDERTONE_SWATCH[u] }} />
                        {u}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-xs font-bold text-stone-800">3. Where do you live?</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {CLIMATES.map((c) => (
                      <button key={c} onClick={() => setClimate(c)} className={chip(climate === c)}>{c}</button>
                    ))}
                  </div>
                </section>

                <section className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <h3 className="font-bold text-stone-800">4. What bothers you most?</h3>
                    <span className="text-[11px] text-stone-400">{concerns.length} selected</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CONCERNS.map((c) => (
                      <button
                        key={c}
                        onClick={() => toggleConcern(c)}
                        className={`py-1.5 px-3 rounded-lg text-xs font-medium border transition-colors ${
                          concerns.includes(c) ? 'bg-rose-100 text-rose-900 border-rose-300' : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="space-y-1.5">
                  <label htmlFor="sm-prompt" className="text-xs font-bold text-stone-800 block">5. Anything else? (optional)</label>
                  <input
                    id="sm-prompt"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && scan()}
                    maxLength={120}
                    placeholder="e.g. under ₹600, or sunscreen"
                    className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl py-2.5 px-3 focus:outline-none focus:ring-1 focus:ring-rose-500 focus:bg-white"
                  />
                </section>
              </motion.div>
            )}

            {phase === 'scanning' && (
              <motion.div key="scan" className="h-full flex flex-col items-center justify-center gap-8 py-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="relative w-36 h-36">
                  {!reduce && [0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="absolute inset-0 rounded-full border-2 border-rose-300"
                      initial={{ scale: 0.6, opacity: 0.8 }}
                      animate={{ scale: 1.3, opacity: 0 }}
                      transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.6, ease: 'easeOut' }}
                    />
                  ))}
                  <div className="absolute inset-4 rounded-full overflow-hidden" style={{ background: UNDERTONE_SWATCH[undertone] }}>
                    {!reduce && (
                      <motion.div
                        className="absolute inset-x-0 h-8 bg-gradient-to-b from-transparent via-white/70 to-transparent"
                        animate={{ y: ['-40%', '380%'] }}
                        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut', repeatType: 'reverse' }}
                      />
                    )}
                  </div>
                </div>
                <div className="w-full max-w-xs space-y-2" aria-live="polite">
                  {SCAN_STEPS.map((s, i) => (
                    <div key={s} className={`flex items-center gap-2 text-xs transition-opacity duration-300 ${i <= step ? 'opacity-100' : 'opacity-30'}`}>
                      {i < step ? <CheckCircle2 className="w-4 h-4 text-rose-600 shrink-0" /> : (
                        <span className={`w-4 h-4 rounded-full border-2 shrink-0 ${i === step ? 'border-rose-500 border-t-transparent animate-spin' : 'border-stone-300'}`} />
                      )}
                      <span className="text-stone-700">{s}</span>
                    </div>
                  ))}
                  <div className="h-1.5 bg-rose-100 rounded-full overflow-hidden mt-3">
                    <div className="h-full bg-rose-600 transition-[width] duration-500 ease-out" style={{ width: `${(step / SCAN_STEPS.length) * 100}%` }} />
                  </div>
                </div>
              </motion.div>
            )}

            {phase === 'result' && (
              <motion.div key="result" className="space-y-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <motion.div {...fade(0)} className="rounded-2xl p-4 text-white bg-gradient-to-br from-rose-600 to-rose-800">
                  <p className="text-[11px] uppercase tracking-wider text-rose-100">Your skin profile</p>
                  <h3 className="font-editorial text-3xl leading-tight mt-0.5">{result.profileName}</h3>
                  <p className="text-xs text-rose-100 mt-1">
                    {skinType} · {undertone} undertone · Fitzpatrick {result.fitzpatrick} · {climate}
                  </p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 mt-4">
                    {result.stats.map((s, i) => (
                      <div key={s.label}>
                        <div className="flex justify-between text-[11px]"><span>{s.label}</span><span className="font-mono">{s.value}%</span></div>
                        <div className="h-1.5 bg-white/20 rounded-full overflow-hidden mt-1">
                          <motion.div
                            className="h-full bg-white rounded-full origin-left"
                            style={{ width: `${s.value}%` }}
                            initial={{ scaleX: reduce ? 1 : 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 0.8, delay: 0.2 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>

                <motion.div {...fade(1)} className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <p className="font-bold text-emerald-900 mb-1.5 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Look for</p>
                    {result.heroIngredients.map((x) => <p key={x} className="text-emerald-800">{x}</p>)}
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-stone-100 p-3">
                    <p className="font-bold text-stone-900 mb-1.5 flex items-center gap-1"><Ban className="w-3.5 h-3.5" /> Go easy on</p>
                    {result.avoid.map((x) => <p key={x} className="text-stone-700">{x}</p>)}
                  </div>
                </motion.div>

                <motion.div {...fade(2)} className="flex gap-4 text-xs font-semibold border-b border-rose-100">
                  {(['picks', 'routine'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTab(t)}
                      className={`pb-2 border-b-2 transition-colors ${tab === t ? 'border-rose-600 text-rose-700' : 'border-transparent text-stone-500 hover:text-stone-800'}`}
                    >
                      {t === 'picks' ? 'Your picks' : 'AM / PM routine'}
                    </button>
                  ))}
                </motion.div>

                {result.picks.length === 0 && <p className="text-xs text-stone-500">Products are still loading. Try again in a moment.</p>}

                {tab === 'picks' ? (
                  <div className="space-y-2.5">
                    {result.picks.map(({ product, score, reason }, i) => (
                      <motion.button
                        key={`${shuffle}-${product.id}`}
                        {...fade(i + 3)}
                        onClick={() => open(product)}
                        className="w-full text-left bg-white rounded-xl border border-rose-100 p-3 flex gap-3 items-center hover:border-rose-300 hover:shadow-sm transition-[border-color,box-shadow]"
                      >
                        <img
                          src={product.imageURL}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 object-contain bg-stone-50 rounded-lg p-1 border border-stone-100 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-rose-800 truncate">{product.brand}</span>
                            <span className="font-mono font-bold text-rose-700 bg-rose-50 px-1.5 rounded shrink-0">{score}% match</span>
                          </div>
                          <p className="font-semibold text-xs text-stone-900 line-clamp-1">{displayTitle(product.title)}</p>
                          <p className="text-[11px] text-stone-500 flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3 h-3 text-rose-600 shrink-0" /> {reason}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono font-bold text-xs text-stone-900">₹{price(product).price}</p>
                          <p className="text-[10px] text-stone-400">{price(product).storeName}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-stone-300 shrink-0" />
                      </motion.button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {routine.map(({ when, icon: Icon, label, p }, i) => (
                      <motion.button
                        key={label}
                        {...fade(i + 3)}
                        onClick={() => open(p!.product)}
                        className={`w-full text-left p-3 rounded-lg border flex items-center gap-3 text-xs ${when === 'AM' ? 'bg-rose-50 border-rose-200' : 'bg-stone-50 border-stone-200'}`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${when === 'AM' ? 'text-rose-700' : 'text-rose-500'}`} />
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] text-stone-500 font-semibold block">{when} · Step {i % 2 + 1}: {label}</span>
                          <span className="font-semibold text-stone-800 line-clamp-1">{displayTitle(p!.product.title)}</span>
                        </div>
                        <span className="text-rose-600 font-semibold">₹{price(p!.product).price} →</span>
                      </motion.button>
                    ))}
                  </div>
                )}

                <motion.div {...fade(9)} className="rounded-xl bg-stone-50 border border-stone-200 p-3 text-xs space-y-1.5">
                  <p className="font-bold text-stone-800 flex items-center gap-1"><Lightbulb className="w-3.5 h-3.5 text-emerald-500" /> Tips for you</p>
                  {result.tips.map((t) => <p key={t} className="text-stone-600">{t}</p>)}
                </motion.div>
                <p className="text-[10px] text-stone-400">For guidance only, not medical advice. Patch-test new products.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="p-4 border-t border-rose-100 bg-stone-50/80 flex items-center gap-2 text-xs">
          {phase === 'result' ? (
            <>
              <button onClick={() => setPhase('form')} className="px-3 py-2 rounded-lg text-stone-600 hover:bg-stone-100 flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Edit answers
              </button>
              <button onClick={reshuffle} className="ml-auto px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" /> Show me more
              </button>
            </>
          ) : (
            <button
              onClick={scan}
              disabled={phase === 'scanning'}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white rounded-lg font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
            >
              <Sparkles className="w-4 h-4" /> {phase === 'scanning' ? 'Analysing your skin…' : 'Find my skin match'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
