import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X, ArrowLeft, Heart, ChevronRight, CameraOff, RotateCcw, Sparkles, CheckCircle2 } from 'lucide-react';
import { Product, ProductCategory, ShadeOption, SkinConcern } from '../types';
import { displayTitle } from '../utils/display';
import { readFace, DEFAULT_RGB, Audience, FaceRead } from '../utils/faceRead';

interface VirtualTryOnModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  initialProduct?: Product | null;
  initialShade?: ShadeOption | null;
  onSelectProduct?: (product: Product) => void;
  onToggleWishlist?: (productId: string) => void;
  isWishlisted?: (productId: string) => boolean;
}

interface Step { label: string; category: ProductCategory; concern?: SkinConcern }
interface Look { name: string; mood: string; palette: string[]; steps: Step[] }

const LOOKS: Record<Exclude<Audience, 'all'>, Look[]> = {
  women: [
    { name: 'Everyday Nude', mood: 'Soft, skin-first and effortless', palette: ['#e9c9b4', '#c99683', '#a8665a', '#7a4339'],
      steps: [{ label: 'Prep', category: 'Skincare', concern: 'Hydration & Dryness' }, { label: 'Base', category: 'Makeup' }, { label: 'Lips', category: 'Lipsticks' }] },
    { name: 'Office Polish', mood: 'Matte, sharp and long-wearing', palette: ['#f1ddd0', '#b9776a', '#8c3f43', '#3d2a2a'],
      steps: [{ label: 'Treat', category: 'Serums', concern: 'Oil Control & Pores' }, { label: 'Base', category: 'Makeup' }, { label: 'Lips', category: 'Lipsticks' }] },
    { name: 'Festive Glam', mood: 'Wedding and Diwali-ready, bold and luminous', palette: ['#f4d8a6', '#c8963e', '#9b1b30', '#4a0e1c'],
      steps: [{ label: 'Glow', category: 'Serums', concern: 'Dullness & Glow' }, { label: 'Base', category: 'Makeup' }, { label: 'Lips', category: 'Lipsticks' }] },
    { name: 'Glass Skin', mood: 'Dewy, plump and barely-there', palette: ['#fbeee6', '#f3cfc3', '#e3a99b', '#c2786b'],
      steps: [{ label: 'Hydrate', category: 'Serums', concern: 'Hydration & Dryness' }, { label: 'Seal', category: 'Skincare', concern: 'Barrier Repair' }, { label: 'Protect', category: 'Skincare', concern: 'Sun Protection' }] },
  ],
  men: [
    { name: 'Clean Groomed', mood: 'Fresh, sharp and low-effort', palette: ['#e7e2d9', '#9aa39a', '#4f5d56', '#1f2a27'],
      steps: [{ label: 'Wash', category: 'Personal Hygiene' }, { label: 'Moisturise', category: 'Skincare' }, { label: 'Protect', category: 'Skincare', concern: 'Sun Protection' }] },
    { name: 'Oil-Free Office', mood: 'Matte through a long workday', palette: ['#e6e8e6', '#a7b4bd', '#5b6d7a', '#22303a'],
      steps: [{ label: 'Control', category: 'Serums', concern: 'Oil Control & Pores' }, { label: 'Moisturise', category: 'Skincare', concern: 'Oil Control & Pores' }, { label: 'Protect', category: 'Skincare', concern: 'Sun Protection' }] },
    { name: 'Clear Skin Reset', mood: 'Calm breakouts and even out tone', palette: ['#ece4da', '#b8a48c', '#7a6650', '#3b3026'],
      steps: [{ label: 'Treat', category: 'Serums', concern: 'Acne & Blemishes' }, { label: 'Fade marks', category: 'Serums', concern: 'Pigmentation & Dark Spots' }, { label: 'Repair', category: 'Skincare', concern: 'Barrier Repair' }] },
    { name: 'Weekend Fresh', mood: 'Hair, body and skin sorted', palette: ['#efe9dc', '#c9b48a', '#8a7445', '#3f3420'],
      steps: [{ label: 'Hair', category: 'Haircare' }, { label: 'Body', category: 'Personal Hygiene' }, { label: 'Glow', category: 'Skincare', concern: 'Dullness & Glow' }] },
  ],
};

const AUDIENCES: { id: Audience; title: string; sub: string }[] = [
  { id: 'women', title: 'Women', sub: 'Lips, base and glow' },
  { id: 'men', title: 'Men', sub: 'Grooming and skincare' },
  { id: 'all', title: 'Prefer not to say', sub: 'Show me every look' },
];
const SCAN_STEPS = ['Finding your face', 'Reading skin tone', 'Checking undertone', 'Mapping face shape', 'Matching products'];
const STEP_MS = 600;
const EASE = [0.22, 1, 0.36, 1] as const;

const lowest = (p: Product) => {
  const inStock = p.offers.filter((o) => o.inStock);
  return (inStock.length ? inStock : p.offers).reduce((m, o) => (o.price < m.price ? o : m));
};

// Best catalog product per step: matching category, then concern, then rating.
function fillLook(look: Look, products: Product[]) {
  const used = new Set<string>();
  return look.steps.flatMap((step) => {
    const best = products
      .filter((p) => p.category === step.category && p.offers?.length && !used.has(p.id))
      .sort((a, b) =>
        Number(!!step.concern && b.concerns?.includes(step.concern)) - Number(!!step.concern && a.concerns?.includes(step.concern)) ||
        (b.rating ?? 0) - (a.rating ?? 0))[0];
    if (!best) return [];
    used.add(best.id);
    return [{ step, product: best }];
  });
}

// Average colour of the centre of the face area, plus a mirrored snapshot for the result card.
function captureFrame(video: HTMLVideoElement): { rgb: [number, number, number]; snapshot: string } | null {
  const w = video.videoWidth, h = video.videoHeight;
  if (!w || !h) return null;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  c.width = 16; c.height = 16;
  ctx.drawImage(video, w * 0.42, h * 0.4, w * 0.16, h * 0.16, 0, 0, 16, 16);
  const d = ctx.getImageData(0, 0, 16, 16).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  const n = d.length / 4;
  c.width = 360; c.height = Math.round((360 * h) / w);
  ctx.setTransform(-1, 0, 0, 1, c.width, 0);
  ctx.drawImage(video, 0, 0, c.width, c.height);
  return { rgb: [r / n, g / n, b / n], snapshot: c.toDataURL('image/jpeg', 0.8) };
}

export const VirtualTryOnModal: React.FC<VirtualTryOnModalProps> = ({
  isOpen, onClose, products, initialProduct, initialShade, onSelectProduct, onToggleWishlist, isWishlisted,
}) => {
  const reduce = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [cam, setCam] = useState<'starting' | 'live' | 'off'>('starting');
  const [audience, setAudience] = useState<Audience | null>(null);
  const [phase, setPhase] = useState<'ask' | 'ready' | 'scanning' | 'result'>('ask');
  const [step, setStep] = useState(0);
  const [face, setFace] = useState<(FaceRead & { snapshot?: string }) | null>(null);
  const [lookIndex, setLookIndex] = useState(0);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  // Start the camera when the studio opens; always release it on close.
  useEffect(() => {
    if (!isOpen) return;
    setAudience(null); setPhase('ask'); setFace(null); setLookIndex(0); setCam('starting');
    let cancelled = false;
    if (!navigator.mediaDevices?.getUserMedia) { setCam('off'); return; }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })
      .then((stream) => {
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setCam('live');
      })
      .catch(() => !cancelled && setCam('off'));
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);
    return () => { cancelled = true; stopCamera(); window.removeEventListener('keydown', onKey); };
  }, [isOpen, stopCamera]);

  const looks = audience ? (audience === 'all' ? [...LOOKS.women, ...LOOKS.men] : LOOKS[audience]) : [];

  // Scan steps tick through, then the frame is read once at the end.
  useEffect(() => {
    if (phase !== 'scanning' || !audience) return;
    if (step < SCAN_STEPS.length) {
      const t = setTimeout(() => setStep((s) => s + 1), reduce ? 120 : STEP_MS);
      return () => clearTimeout(t);
    }
    const shot = cam === 'live' && videoRef.current ? captureFrame(videoRef.current) : null;
    const read = readFace(shot?.rgb ?? DEFAULT_RGB, audience, looks.length);
    setFace({ ...read, snapshot: shot?.snapshot });
    setLookIndex(read.bestLook);
    setPhase('result');
  }, [phase, step, audience, cam, reduce, looks.length]);

  const look = looks[lookIndex];
  const items = useMemo(() => (look ? fillLook(look, products) : []), [look, products]);
  const total = items.reduce((s, x) => s + lowest(x.product).price, 0);

  if (!isOpen) return null;

  const rise = (i: number) => ({
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.45, delay: reduce ? 0 : i * 0.07, ease: EASE },
  });
  const open = (p: Product) => { onSelectProduct?.(p); onClose(); };
  const scan = () => { setStep(0); setPhase('scanning'); };
  const pinned = initialProduct && initialProduct.offers?.length ? initialProduct : null;
  const scanning = phase === 'scanning';

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex items-center justify-center sm:p-6" onClick={onClose}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Skinora Face Studio"
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: EASE }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl h-full sm:h-[88vh] bg-stone-50 sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row"
      >
        {/* Camera */}
        <div className="relative md:w-[46%] h-[42vh] md:h-auto bg-stone-950 shrink-0 overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover -scale-x-100 transition-opacity duration-700 ${cam === 'live' ? 'opacity-100' : 'opacity-0'}`}
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(12,10,9,0.55)_100%)] pointer-events-none" />

          {cam === 'starting' && (
            <div className="absolute inset-0 flex items-center justify-center text-xs tracking-[0.25em] uppercase text-stone-400 animate-pulse">Starting camera</div>
          )}
          {cam === 'off' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center px-8 text-stone-400">
              <CameraOff className="w-7 h-7" />
              <p className="text-sm">Camera unavailable</p>
              <p className="text-xs text-stone-500">Allow camera access in your browser, or continue without it. We'll use a typical tone.</p>
            </div>
          )}

          {/* Face guide: oval plus corner marks, nothing drawn on the face */}
          {cam === 'live' && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="scanline" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
                <clipPath id="oval"><ellipse cx="50" cy="47" rx="24" ry="33" /></clipPath>
              </defs>
              <motion.ellipse
                cx="50" cy="47" rx="24" ry="33" fill="none" stroke="#fff" strokeWidth="0.35" vectorEffect="non-scaling-stroke"
                strokeDasharray={scanning ? '0' : '1.2 1.2'}
                animate={{ opacity: scanning ? [0.5, 1, 0.5] : phase === 'result' ? 0.35 : 0.75 }}
                transition={scanning ? { duration: 1.2, repeat: Infinity } : { duration: 0.4 }}
              />
              {scanning && !reduce && (
                <g clipPath="url(#oval)">
                  <motion.rect x="20" width="60" height="10" fill="url(#scanline)" initial={{ y: 12 }} animate={{ y: [12, 72, 12] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }} />
                </g>
              )}
              {[[8, 8, 1, 1], [92, 8, -1, 1], [8, 92, 1, -1], [92, 92, -1, -1]].map(([x, y, dx, dy]) => (
                <path key={`${x}-${y}`} d={`M${x} ${y + 6 * dy} V${y} H${x + 6 * dx}`} fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.4" vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
          )}

          <div className="absolute left-0 right-0 bottom-5 flex justify-center pointer-events-none">
            <AnimatePresence mode="wait">
              <motion.span
                key={scanning ? SCAN_STEPS[Math.min(step, SCAN_STEPS.length - 1)] : phase}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="px-3.5 py-1.5 rounded-full bg-black/45 backdrop-blur text-[11px] tracking-wide text-white"
              >
                {scanning ? `${SCAN_STEPS[Math.min(step, SCAN_STEPS.length - 1)]}…` : phase === 'result' ? 'Analysis complete' : cam === 'live' ? 'Centre your face in the frame' : 'Face Studio'}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>

        {/* Panel */}
        <div className="flex-1 flex flex-col min-h-0">
          <header className="flex items-center justify-between px-6 sm:px-8 pt-5 pb-3">
            {audience && !scanning ? (
              <button onClick={() => { setAudience(null); setPhase('ask'); setFace(null); }} className="flex items-center gap-1.5 text-xs text-stone-500 hover:text-stone-900">
                <ArrowLeft className="w-4 h-4" /> Start over
              </button>
            ) : <span className="text-[11px] uppercase tracking-[0.3em] text-stone-500">Skinora</span>}
            <span className="font-editorial italic text-stone-800">Face Studio</span>
            <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-full text-stone-500 hover:text-stone-900 hover:bg-stone-200/60">
              <X className="w-5 h-5" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-6 sm:px-8 pb-6">
            <AnimatePresence mode="wait">
              {phase === 'ask' && (
                <motion.section key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-4 sm:py-8">
                  <motion.h2 {...rise(0)} className="font-editorial text-3xl sm:text-4xl text-stone-900 leading-tight">Who are we styling today?</motion.h2>
                  <motion.p {...rise(1)} className="text-sm text-stone-500 mt-2">We'll read your face and match looks and products to you.</motion.p>
                  {pinned && (
                    <motion.p {...rise(1)} className="text-xs text-stone-500 mt-2">
                      Styling around <span className="text-stone-800 font-medium">{displayTitle(pinned.title)}</span>{initialShade ? ` in ${initialShade.name}` : ''}
                    </motion.p>
                  )}
                  <div className="mt-8 divide-y divide-stone-200 border-y border-stone-200">
                    {AUDIENCES.map((a, i) => (
                      <motion.button
                        key={a.id}
                        {...rise(i + 2)}
                        onClick={() => { setAudience(a.id); setPhase('ready'); }}
                        className="group w-full flex items-center justify-between py-5 text-left"
                      >
                        <span>
                          <span className="block font-editorial text-2xl text-stone-900 group-hover:translate-x-1 transition-transform duration-300">{a.title}</span>
                          <span className="block text-xs text-stone-500 mt-0.5">{a.sub}</span>
                        </span>
                        <ChevronRight className="w-5 h-5 text-stone-400 group-hover:text-stone-900 group-hover:translate-x-1 transition-[color,transform] duration-300" />
                      </motion.button>
                    ))}
                  </div>
                </motion.section>
              )}

              {(phase === 'ready' || scanning) && (
                <motion.section key="ready" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-4 sm:py-8">
                  <motion.h2 {...rise(0)} className="font-editorial text-3xl text-stone-900">Let's read your face</motion.h2>
                  <motion.p {...rise(1)} className="text-sm text-stone-500 mt-2">
                    Face a window or soft light and remove glasses if you can. Nothing is uploaded; the analysis happens on your device.
                  </motion.p>
                  <ol className="mt-8 space-y-3" aria-live="polite">
                    {SCAN_STEPS.map((s, i) => (
                      <motion.li key={s} {...rise(i + 2)} className={`flex items-center gap-3 text-sm transition-opacity duration-300 ${!scanning || i <= step ? 'opacity-100' : 'opacity-35'}`}>
                        {scanning && i < step ? <CheckCircle2 className="w-4 h-4 text-rose-600" /> : (
                          <span className={`w-4 h-4 rounded-full border ${scanning && i === step ? 'border-stone-900 border-t-transparent animate-spin' : 'border-stone-300'}`} />
                        )}
                        <span className="text-stone-700">{s}</span>
                      </motion.li>
                    ))}
                  </ol>
                </motion.section>
              )}

              {phase === 'result' && face && (
                <motion.section key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6 pt-2">
                  <motion.div {...rise(0)} className="flex items-center gap-4">
                    <div className="relative w-20 h-20 rounded-full overflow-hidden ring-1 ring-stone-300 shrink-0" style={{ background: face.hex }}>
                      {face.snapshot && <img src={face.snapshot} alt="Your snapshot" className="w-full h-full object-cover" />}
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.25em] text-stone-400">Your face reading</p>
                      <p className="font-editorial text-2xl text-stone-900 leading-tight">{face.depth}, {face.undertone.toLowerCase()} undertone</p>
                      <p className="text-xs text-stone-500 mt-0.5 flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-full ring-1 ring-stone-300" style={{ background: face.hex }} /> {face.shape} face shape
                      </p>
                    </div>
                  </motion.div>

                  <motion.p {...rise(1)} className="text-sm text-stone-700 border-l-2 border-stone-900 pl-3">{face.shapeTip}</motion.p>

                  {audience !== 'men' && (
                    <motion.div {...rise(2)}>
                      <p className="text-[10px] uppercase tracking-[0.25em] text-stone-400 mb-2">Lip shades for your undertone</p>
                      <div className="flex gap-4">
                        {face.shades.map((s, i) => (
                          <div key={s.name} className="flex items-center gap-2">
                            <motion.span
                              className="w-7 h-7 rounded-full ring-1 ring-black/10"
                              style={{ background: s.hex }}
                              initial={{ scale: reduce ? 1 : 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring', stiffness: 400, damping: 22, delay: reduce ? 0 : 0.25 + i * 0.08 }}
                            />
                            <span className="text-xs text-stone-700">{s.name}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  <motion.ul {...rise(3)} className="space-y-1.5">
                    {face.tips.map((t) => (
                      <li key={t} className="text-xs text-stone-600 flex gap-2"><Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />{t}</li>
                    ))}
                  </motion.ul>

                  <motion.nav {...rise(4)} className="flex gap-5 overflow-x-auto border-b border-stone-200" aria-label="Looks">
                    {looks.map((l, i) => (
                      <button
                        key={l.name}
                        onClick={() => setLookIndex(i)}
                        className={`relative shrink-0 pb-2.5 text-sm transition-colors ${i === lookIndex ? 'text-stone-900' : 'text-stone-400 hover:text-stone-700'}`}
                      >
                        {l.name}
                        {i === face.bestLook && <span className="ml-1.5 text-[9px] uppercase tracking-wider text-emerald-700">Best for you</span>}
                        {i === lookIndex && <motion.span layoutId="look-underline" className="absolute left-0 right-0 -bottom-px h-0.5 bg-stone-900" />}
                      </button>
                    ))}
                  </motion.nav>

                  {look && (
                    <AnimatePresence mode="wait">
                      <motion.div key={look.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
                        <div className="flex items-end gap-4">
                          <div className="flex h-12 w-28 rounded-lg overflow-hidden shrink-0">
                            {look.palette.map((c, i) => (
                              <motion.div key={c} className="flex-1 origin-bottom" style={{ background: c }} initial={{ scaleY: reduce ? 1 : 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.5, delay: reduce ? 0 : i * 0.06, ease: EASE }} />
                            ))}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm text-stone-600">{look.mood}</p>
                            {items.length > 0 && <p className="text-sm text-stone-900">Complete look from <span className="font-mono font-semibold">₹{total}</span></p>}
                          </div>
                        </div>
                        <ol className="space-y-2.5">
                          {pinned && (
                            <ProductRow i={0} rise={rise} label="Your pick" product={pinned} shade={initialShade} onOpen={open} onToggleWishlist={onToggleWishlist} isWishlisted={isWishlisted} />
                          )}
                          {items.map(({ step: s, product }, i) => (
                            <ProductRow key={product.id} i={i + 1} rise={rise} label={`${i + 1}. ${s.label}`} product={product} onOpen={open} onToggleWishlist={onToggleWishlist} isWishlisted={isWishlisted} />
                          ))}
                          {items.length === 0 && <p className="text-sm text-stone-500">Products for this look are still loading. Try another look.</p>}
                        </ol>
                      </motion.div>
                    </AnimatePresence>
                  )}
                  <p className="text-[10px] text-stone-400">For fun and guidance only. Lighting affects the tone reading.</p>
                </motion.section>
              )}
            </AnimatePresence>
          </div>

          {(phase === 'ready' || scanning || phase === 'result') && (
            <footer className="px-6 sm:px-8 py-4 border-t border-stone-200">
              {phase === 'result' ? (
                <button onClick={scan} className="w-full py-3 rounded-full border border-stone-900 text-stone-900 text-sm hover:bg-stone-900 hover:text-white transition-colors flex items-center justify-center gap-2">
                  <RotateCcw className="w-4 h-4" /> Scan again
                </button>
              ) : (
                <button
                  onClick={scan}
                  disabled={scanning || cam === 'starting'}
                  className="w-full py-3 rounded-full bg-stone-900 text-white text-sm hover:bg-stone-800 disabled:opacity-60 transition-[background-color,transform] active:scale-[0.98]"
                >
                  {scanning ? 'Analysing…' : cam === 'live' ? 'Analyse my face' : 'Continue without camera'}
                </button>
              )}
            </footer>
          )}
        </div>
      </motion.div>
    </div>
  );
};

function ProductRow({ i, rise, label, product, shade, onOpen, onToggleWishlist, isWishlisted }: {
  i: number;
  rise: (i: number) => object;
  label: string;
  product: Product;
  shade?: ShadeOption | null;
  onOpen: (p: Product) => void;
  onToggleWishlist?: (id: string) => void;
  isWishlisted?: (id: string) => boolean;
}) {
  const offer = lowest(product);
  const saved = isWishlisted?.(product.id) ?? false;
  return (
    <motion.li {...rise(i + 1)} className="flex items-center gap-3 bg-white rounded-2xl border border-stone-200 p-3 hover:border-stone-400 transition-colors">
      <button onClick={() => onOpen(product)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
        <img src={product.imageURL} alt="" referrerPolicy="no-referrer" className="w-14 h-14 object-contain rounded-xl bg-[#f4efe9] p-1.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] uppercase tracking-[0.2em] text-stone-400">{label}</p>
          <p className="text-sm text-stone-900 line-clamp-1">{displayTitle(product.title)}</p>
          <p className="text-xs text-stone-500 mt-0.5 flex items-center gap-1.5">
            {shade && <span className="w-3 h-3 rounded-full ring-1 ring-stone-200" style={{ background: shade.hex }} />}
            <span className="font-mono text-stone-800">₹{offer.price}</span> on {offer.storeName}
          </p>
        </div>
      </button>
      {onToggleWishlist && (
        <button
          onClick={() => onToggleWishlist(product.id)}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-pressed={saved}
          className="p-2 rounded-full text-stone-400 hover:text-rose-600 hover:bg-rose-50"
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-rose-600 text-rose-600' : ''}`} />
        </button>
      )}
    </motion.li>
  );
}
