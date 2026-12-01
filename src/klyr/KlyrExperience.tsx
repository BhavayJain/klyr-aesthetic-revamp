import '@fontsource/michroma/400.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useNavigate, useParams } from '@tanstack/react-router';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { Scene } from './three/Scene';
import { S } from './shared';
import { useKlyrStore } from './store';
import { INGREDIENTS } from './data';
import { sound } from './sound';
import { HUD } from './ui/HUD';
import { Loader } from './ui/Loader';
import { Overlay } from './ui/Overlay';
import { Fallback } from './ui/Fallback';
import { Chat } from './ui/Chat';

// Pixel budget: keeps 4K/5K monitors from overheating the GPU while every
// laptop, tablet and phone still renders at its full ratio up to the hardware cap.
const MAX_PIXELS = 3_900_000;
function dprCap(hard: number) {
  const budget = Math.sqrt(MAX_PIXELS / Math.max(1, window.innerWidth * window.innerHeight));
  return Math.max(1, Math.min(window.devicePixelRatio || 1, hard, budget));
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function KlyrExperience() {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const navigate = useNavigate();
  const params = useParams({ strict: false }) as {slug?: string;};
  const slug = params.slug;
  const setStore = useKlyrStore((st) => st.set);
  const sceneIndex = useKlyrStore((st) => st.sceneIndex);
  const overlaySlug = useKlyrStore((st) => st.overlaySlug);
  const lit = useKlyrStore((st) => st.lit);
  const [dprMax, setDprMax] = useState(1.75);
  const dprBase = useRef(1.75);
  const lenisRef = useRef<Lenis | null>(null);
  const faderRef = useRef<HTMLDivElement>(null);

  const openIngredient = (s: string) => navigate({ to: '/ingredient/$slug', params: { slug: s }, resetScroll: false });
  const closeIngredient = () => navigate({ to: '/', resetScroll: false });

  useEffect(() => {
    S.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    S.coarse = coarse;
    const hard = window.innerWidth < 768 || coarse && Math.min(window.innerWidth, window.innerHeight) < 820 ? 1.5 : 1.75;
    let t = 0;
    const update = () => {
      S.isMobile = window.innerWidth < 768 || coarse && Math.min(window.innerWidth, window.innerHeight) < 820;
      S.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        dprBase.current = dprCap(hard);
        setDprMax((d) => Math.min(Math.max(1, d), dprBase.current));
      }, 200);
    };
    update();
    // full quality on every device; only the pixel-ratio ceiling follows the hardware
    dprBase.current = dprCap(hard);
    setDprMax(dprBase.current);
    setWebgl(hasWebGL());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  // scroll engine + per-frame DOM sync
  useEffect(() => {
    if (!webgl) return;
    const lenis = new Lenis({ lerp: 0.055, smoothWheel: true, wheelMultiplier: 0.85, touchMultiplier: 1.2 });
    lenisRef.current = lenis;
    if (S.overlayOpen) lenis.stop();
    let raf = 0;
    let lastScene = -1;
    let lastIdx = -1;
    let wrapDecay = 0;
    let wrapping = false;
    let bulbLocked = false;
    // social-section stop + deliberate loop-back
    let lastP = 0;
    let holdUntil = 0;
    let holdAt = 0;
    let endArmedAt = 0;
    let wantWrap = false;
    let lastWheel = 0;
    let touchY = 0;
    const SOCIAL_P = 0.902;
    const canWrap = (now: number) => endArmedAt > 0 && now - endArmedAt > 500 && !S.overlayOpen;
    const onWheel = (e: WheelEvent) => {
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      // only a fresh gesture (not trackpad inertia) loops back
      if (e.deltaY > 0 && gap > 300 && canWrap(now)) wantWrap = true;
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? 0;
      if (touchY - y > 60 && canWrap(performance.now())) wantWrap = true;
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    const loop = (t: number) => {
      // scrolling stays locked until the cord is pulled and the bulb lights up
      if (!S.litOn) {
        if (!S.overlayOpen && !lenis.isStopped) lenis.stop();
        bulbLocked = true;
      } else if (bulbLocked) {
        bulbLocked = false;
        if (!S.overlayOpen) lenis.start();
      }
      lenis.raf(t);
      const limit = lenis.limit || 1;
      const p = THREE.MathUtils.clamp(lenis.scroll / limit, 0, 1);
      S.progress = p;
      const now = performance.now();

      // hard stop on arrival at the social section: a big flick through the ingredients lands here
      if (lastP < 0.9 && p >= 0.9 && !wrapping) {
        holdAt = limit * SOCIAL_P;
        holdUntil = now + 900;
        lenis.scrollTo(holdAt, { immediate: true, force: true });
        lenis.stop();
      }
      if (holdUntil) {
        // release only once the hold time has passed and the current wheel/trackpad gesture has ended
        if (now >= holdUntil && now - lastWheel > 250) {
          holdUntil = 0;
          if (!S.overlayOpen && S.litOn) lenis.start();
        } else if (Math.abs(window.scrollY - holdAt) > 2) {
          // also cancels native touch momentum
          lenis.scrollTo(holdAt, { immediate: true, force: true });
        }
      }
      lastP = p;

      const scene = p < 0.1 ? 0 : p < 0.22 ? 1 : p < 0.82 ? 2 : p < 0.9 ? 3 : 4;
      const idx = Math.min(6, Math.floor(Math.max(0, p - 0.22) / 0.6 * 7));
      if (scene !== lastScene || idx !== lastIdx) {
        lastScene = scene;
        lastIdx = idx;
        setStore({ sceneIndex: scene, ingredientIndex: idx });
        if (scene === 3) sound.whoosh();
        sound.setHum(scene === 4);
      }

      // loop wrap + flash at tunnel exit
      // the page stops at the end; only a new scroll gesture after that loops back
      let fade = 0;
      const atEnd = p >= 0.997;
      if (atEnd && !endArmedAt) endArmedAt = now;
      if (!atEnd) {
        endArmedAt = 0;
        wantWrap = false;
      }
      if (wantWrap && !wrapping) {
        wantWrap = false;
        endArmedAt = 0;
        wrapping = true;
        wrapDecay = 1;
        // land on the bottle and swallow the rest of the gesture so it doesn't carry into the ingredients
        holdAt = 0;
        holdUntil = now + 1200;
        S.progress = 0;
        S.snapCamera = true;
        lenis.scrollTo(0, { immediate: true, force: true });
        lenis.stop();
      }
      if (wrapping) {
        wrapDecay -= 0.016;
        fade = Math.max(fade, wrapDecay);
        if (wrapDecay <= 0) wrapping = false;
      }
      const flash =
      THREE.MathUtils.smoothstep(p, 0.862, 0.885) * (1 - THREE.MathUtils.smoothstep(p, 0.885, 0.908));
      if (faderRef.current) faderRef.current.style.opacity = Math.min(1, Math.max(fade, flash)).toFixed(3);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [webgl, setStore]);

  // URL <-> overlay sync
  useEffect(() => {
    if (slug && INGREDIENTS.some((i) => i.slug === slug)) {
      if (!S.litOn) {
        S.litOn = true;
        S.litStart = -10;
        setStore({ lit: true });
      }
      if (overlaySlug !== slug) {
        setStore({ overlaySlug: slug });
        sound.blip(true);
      }
      S.overlayOpen = true;
      S.forceSpill = false;
      S.dragging = false;
      lenisRef.current?.stop();
    } else {
      if (overlaySlug) {
        setStore({ overlaySlug: null });
        sound.blip(false);
      }
      S.overlayOpen = false;
      lenisRef.current?.start();
    }
  }, [slug, overlaySlug, setStore]);

  // keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && overlaySlug) navigate({ to: '/', resetScroll: false });
      else if (e.key === 'Escape') setStore({ chatOpen: false });
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [overlaySlug, navigate, setStore]);

  // pointer parallax
  useEffect(() => {
    const move = (e: PointerEvent) => {
      // touch drags are scrolling, not parallax
      if (e.pointerType !== 'mouse') return;
      S.mouse.set(e.clientX / window.innerWidth * 2 - 1, e.clientY / window.innerHeight * 2 - 1);
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);

  if (webgl === false) return <Fallback />;

  return (
    <>
			<div data-ev-id="ev_4cfe9b491d" className="klyr-track" aria-hidden="true" />
			<div data-ev-id="ev_52953005c2"
      className="fixed inset-0 z-0 bg-black"
      style={{ touchAction: lit ? 'pan-y' : 'none' }}>
        
				{webgl &&
        <Canvas
          dpr={dprMax}
          gl={{ antialias: !S.isMobile, powerPreference: 'high-performance' }}
          camera={{ fov: 42, near: 0.1, far: 900, position: [0, 2.7, 13.5] }}
          onCreated={() => requestAnimationFrame(() => requestAnimationFrame(() => setStore({ ready: true })))}>
          
						<PerformanceMonitor
            flipflops={3}
            onDecline={() => setDprMax((m) => Math.max(1.25, m - 0.25))}
            onIncline={() => setDprMax((m) => Math.min(dprBase.current, m + 0.25))}>
							<PerformanceMonitor
            flipflops={3}
            onDecline={() => setDprMax((d) => Math.max(1, +(d - 0.25).toFixed(2)))}
            onIncline={() => setDprMax((d) => Math.min(dprBase.current, +(d + 0.25).toFixed(2)))}>
              <Scene onOpenIngredient={openIngredient} />
            </PerformanceMonitor>
						</PerformanceMonitor>
					</Canvas>
        }
				<div data-ev-id="ev_90a5c160f9" ref={faderRef} className="klyr-flash pointer-events-none fixed inset-0 z-30 opacity-0" />
				<HUD />
				<Chat onOpenIngredient={openIngredient} />
				<Overlay onClose={closeIngredient} />
				<Loader />
			</div>
		</>);

}