import { useEffect, useState } from 'react';
import { useKlyrStore } from '../store';
import { useScramble } from '../useScramble';
import { MANIFESTO, SOCIAL_LINKS, INGREDIENTS, FLAVORS } from '../data';
import { S } from '../shared';
import { sound } from '../sound';
import { lightUp } from '../bulb';

const PROMPTS = ['Scroll down to discover', '///', 'Click a drop to explore', '///', 'Scroll to loop back'];

const corner = 'absolute p-[clamp(16px,2.6vw,34px)]';
const small = 'text-[10px] leading-[1.7] tracking-[0.08em] text-[#E7EBF1]/85 2xl:text-[12px]';
const label = 'mb-1.5 text-[10px] tracking-[0.22em] text-white/50 2xl:text-[12px]';
const btn =
'pointer-events-auto cursor-pointer touch-manipulation bg-transparent py-1 pointer-coarse:py-2 font-mono text-[11px] 2xl:text-[13px] tracking-[0.14em] text-[#E7EBF1] transition-opacity hover:opacity-60 active:opacity-60 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-white/70';

export function HUD() {
  const ready = useKlyrStore((st) => st.ready);
  const soundOn = useKlyrStore((st) => st.soundOn);
  const toggleSound = useKlyrStore((st) => st.toggleSound);
  const flavor = useKlyrStore((st) => st.flavor);
  const toggleFlavor = useKlyrStore((st) => st.toggleFlavor);
  const sceneIndex = useKlyrStore((st) => st.sceneIndex);
  const ingredientIndex = useKlyrStore((st) => st.ingredientIndex);
  const overlayOpen = useKlyrStore((st) => !!st.overlaySlug);
  const lit = useKlyrStore((st) => st.lit);
  const chatOpen = useKlyrStore((st) => st.chatOpen);
  const setStore = useKlyrStore((st) => st.set);
  const [linkIdx, setLinkIdx] = useState(0);
  const [touch, setTouch] = useState(false);

  useEffect(() => {
    setTouch(window.matchMedia('(pointer: coarse)').matches);
  }, []);

  const dark = sceneIndex === 0 && !lit;
  const prompt = useScramble(dark ? touch ? 'Pull down the cord to switch on the light' : 'Pull the cord to switch on the light' : (touch ? (PROMPTS[sceneIndex] || '').replace('Click', 'Tap').replace('Scroll', 'Swipe') : PROMPTS[sceneIndex] || ''));
  const manifesto = useScramble(ready ? MANIFESTO : '');
  const counter = useScramble(sceneIndex === 2 ? `${String(ingredientIndex + 1).padStart(2, '0')} / 07` : '');
  const flavorName = FLAVORS[flavor].name;
  const nextFlavor = FLAVORS[(flavor + 1) % FLAVORS.length].name;
  const link = SOCIAL_LINKS[linkIdx];

  useEffect(() => {
    document.documentElement.style.setProperty('--klyr-accent', FLAVORS[flavor].accent);
    S.accentTarget.set(FLAVORS[flavor].accent);
  }, [flavor]);

  useEffect(() => {
    sound.setEnabled(soundOn);
  }, [soundOn]);

  if (!ready) return null;

  return (
    <div data-ev-id="ev_53ce950406"
    className="pointer-events-none fixed inset-0 z-40 font-mono text-[#E7EBF1] transition-opacity duration-500"
    style={{ opacity: overlayOpen ? 0.2 : 1 }}>
      <div data-ev-id="ev_hud_safe01"
      className="absolute"
      style={{ top: 'env(safe-area-inset-top)', right: 'env(safe-area-inset-right)', bottom: 'env(safe-area-inset-bottom)', left: 'env(safe-area-inset-left)' }}>
			<div data-ev-id="ev_1f887d93ee" className={`${corner} left-0 top-0 max-w-[46vw] sm:max-w-none`}>
				<div data-ev-id="ev_99de2d8817" className="ice-text pointer-events-auto select-none font-display text-[clamp(22px,2.6vw,34px)] leading-none tracking-[0.08em]">
					KLYR
				</div>
				<div data-ev-id="ev_e7779a9e12" className={`${small} mt-2.5`}>
					{'// Copyright 2026 / KLYR.'}
					<br data-ev-id="ev_c07fd41e12" />
					{'All Rights Reserved.'}
				</div>
				<div data-ev-id="ev_hud_devtag" className="mt-1.5 text-[8px] tracking-[0.18em] text-white/35 2xl:text-[10px]">
					DEVELOPED BY{' '}
					<a data-ev-id="ev_hud_devlink" href="https://bcdevelopers.online/" target="_blank" rel="noreferrer" className="pointer-events-auto text-white/55 underline decoration-white/20 underline-offset-2 transition-opacity hover:opacity-70">
						B&amp;C DEVELOPERS
					</a>
				</div>
			</div>

			<div data-ev-id="ev_97cc660298" className={`${corner} right-0 top-0 max-w-[min(220px,52vw)] text-right sm:max-w-[320px] 2xl:max-w-[400px]`}>
				<div data-ev-id="ev_9a721cf3fc" className={label}>{'////// Manifesto'}</div>
				<div data-ev-id="ev_19ab197bae" className={`${small} text-pretty`}>{manifesto}</div>
				<div data-ev-id="ev_54157f910f" className="mt-3 ml-auto h-px w-24 bg-gradient-to-l from-white/50 via-[var(--klyr-accent)] to-transparent" />
				<div data-ev-id="ev_77edead1a0" className={`${small} mt-2 text-white/45`}>EST. 2026 — 46.8182° N</div>
			</div>

			<div data-ev-id="ev_71c9c0eddc" className={`${corner} bottom-0 left-0 max-w-[56vw] sm:max-w-none`}>
				<div data-ev-id="ev_39ffba731b" className={`${small} mb-1.5`}>
					{prompt} {sceneIndex === 0 && <span data-ev-id="ev_6da6fb4fbd" aria-hidden>↓</span>}
				</div>
				{dark &&
        <button data-ev-id="ev_7a1c3e5f90" type="button" className={`${btn} mb-1.5 block text-[var(--klyr-accent)]`} onClick={() => lightUp(true)}>
						[ PULL THE CORD ]
					</button>
        }
				{sceneIndex === 0 && lit && <div data-ev-id="ev_2cf7e40862" className={`${small} mb-1.5 text-white/45`}>Say hi to KLYRO, {touch ? 'tap' : 'click'} the robot to chat</div>}
				<div data-ev-id="ev_f59816bdd8" className="my-2 h-px w-24 bg-gradient-to-r from-white/50 via-[var(--klyr-accent)] to-transparent" />
				<button data-ev-id="ev_6f542ff516" type="button" className={`${btn} block`} onClick={toggleSound} aria-pressed={soundOn}>
					[ SOUND: {soundOn ? 'ON' : 'OFF'} ]
				</button>
				<button data-ev-id="ev_hud_about" type="button" className={`${btn} block`} onClick={() => setStore({ infoPanel: 'about', chatOpen: false })}>
					[ ABOUT KLYR ]
				</button>
				{lit &&
        <button data-ev-id="ev_22b4294751" type="button" className={`${btn} block`} onClick={() => setStore({ chatOpen: !chatOpen })}>
						[ {chatOpen ? 'CLOSE CHAT' : 'CHAT WITH KLYRO'} ]
					</button>
        }
			</div>

			<div data-ev-id="ev_bd17510abd" className={`${corner} bottom-0 right-0 max-w-[42vw] text-right sm:max-w-none`}>
				<div data-ev-id="ev_hud_br_row" className="flex flex-col items-end gap-1 sm:flex-row sm:items-end sm:gap-5">
				<button data-ev-id="ev_hud_policies" type="button" className={`${btn} shrink-0`} onClick={() => setStore({ infoPanel: 'policies', chatOpen: false })}>
					[ POLICIES ]
				</button>
				<div data-ev-id="ev_hud_br_info">
				{sceneIndex === 2 ?
        <>
						<div data-ev-id="ev_4c794cf579" className={`${label} text-[var(--klyr-accent)]`}>{INGREDIENTS[ingredientIndex]?.tag || ''}</div>
						<div data-ev-id="ev_a10ebf4bca" className="ice-text font-display text-xl">{counter}</div>
					</> :

        <div data-ev-id="ev_1500ea0ece" className={small}>
						{'46.8182° N / 8.2275° E'}
						<br data-ev-id="ev_18a15d2640" />
						TEMP 04.2°C / ALT 2,041 M
					</div>
        }
				</div>
				</div>
				<div data-ev-id="ev_945f3009cc" className={`${small} mt-2 text-white/60`}>
					FLVR // <span data-ev-id="ev_d65bacb00c" className="text-[var(--klyr-accent)] transition-colors duration-700">{flavorName}</span>
				</div>
			</div>

			{sceneIndex === 4 &&
      <div data-ev-id="ev_1b48f3bbf9" className={`${corner} bottom-[150px] left-1/2 w-max max-w-[calc(100%-16px)] -translate-x-1/2 pb-7 text-center md:bottom-0`}>
					<div data-ev-id="ev_299da68d0c" className="frost-panel pointer-events-auto flex items-center gap-1 px-3 py-1.5">
						<button data-ev-id="ev_9c1efc5b3f"
          type="button"
          className={btn}
          aria-label="Previous link"
          onClick={() => setLinkIdx((linkIdx + SOCIAL_LINKS.length - 1) % SOCIAL_LINKS.length)}>
            
							[ ← ]
						</button>
						<a data-ev-id="ev_cfc3b60591"
          href={link.url || '#'}
          className={`${btn} ice-text mx-3.5 min-w-[96px] font-display tracking-[0.2em] no-underline`}
          target={link.url ? '_blank' : undefined}
          rel="noreferrer"
          onClick={(e) => {
            if (!link.url) e.preventDefault();
          }}>
            
							{link.name}
						</a>
						<button data-ev-id="ev_ca9bddbd41"
          type="button"
          className={btn}
          aria-label="Next link"
          onClick={() => setLinkIdx((linkIdx + 1) % SOCIAL_LINKS.length)}>
            
							[ → ]
						</button>
					</div>
					<button data-ev-id="ev_e530e6948a" type="button" className={`${btn} mt-2.5 text-white/75`} onClick={toggleFlavor}>
						[ SWITCH TO {nextFlavor} ]
					</button>
				</div>
      }
      </div>
		</div>);

}