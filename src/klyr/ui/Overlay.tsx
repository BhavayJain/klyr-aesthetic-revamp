import { AnimatePresence, motion } from 'framer-motion';
import { useKlyrStore } from '../store';
import { INGREDIENTS } from '../data';
import { moleculeDataURL } from '../molecules';
import { useScramble } from '../useScramble';

const CORNERS = [
'-left-px -top-px border-l border-t',
'-right-px -top-px border-r border-t',
'-left-px -bottom-px border-l border-b',
'-right-px -bottom-px border-r border-b'];


export function Overlay({ onClose }: {onClose: () => void;}) {
  const slug = useKlyrStore((st) => st.overlaySlug);
  const ing = INGREDIENTS.find((i) => i.slug === slug);
  const idx = ing ? INGREDIENTS.indexOf(ing) : 0;
  const name = useScramble(ing ? ing.name : '');

  return (
    <AnimatePresence>
			{ing &&
      <motion.div data-ev-id="ev_a63eb0b8e8"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#08070A]/70 backdrop-blur-xl"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={onClose}>
        
					<motion.div data-ev-id="ev_a417b96454"
        data-lenis-prevent
        className="frost-panel relative max-h-[calc(100dvh-80px-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] w-[min(640px,calc(100vw-32px))] overflow-y-auto overscroll-contain p-[clamp(22px,4vw,44px)] font-mono text-[#E7EBF1]"
        initial={{ y: 26, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 12, opacity: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={`${ing.name} ingredient summary`}>
          
						{CORNERS.map((c) =>
          <span data-ev-id="ev_929440542b" key={c} className={`absolute size-3 border-white/60 ${c}`} />
          )}
						<div data-ev-id="ev_570b75bba4" className="flex items-baseline justify-between gap-3">
							<span data-ev-id="ev_48eaf6a4cf" className="text-[9px] tracking-[0.24em] text-white/55">{ing.tag}</span>
							<span data-ev-id="ev_4853e43a64" className="text-[9px] tracking-[0.2em] text-white/55">{String(idx + 1).padStart(2, '0')} / 07</span>
							<button data-ev-id="ev_c62cfafe87"
            type="button"
            className="cursor-pointer touch-manipulation py-1 pointer-coarse:-my-2 pointer-coarse:py-3 pointer-coarse:pl-3 font-mono text-[11px] tracking-[0.14em] text-[#E7EBF1] hover:opacity-60 active:opacity-60 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-white/70"
            onClick={onClose}
            autoFocus>
              
								[ CLOSE ]
							</button>
						</div>
						<h2 data-ev-id="ev_7ba9806914" className="ice-text mt-5 mb-1.5 font-display text-[clamp(18px,3vw,26px)] tracking-[0.08em] text-balance">{name}</h2>
						<div data-ev-id="ev_86b6f437b4" className="text-[10px] tracking-[0.2em] text-[var(--klyr-accent)]">{ing.readout}</div>
						<div data-ev-id="ev_81938f2533" className="relative my-5 size-[150px]">
							<div data-ev-id="ev_c7e4f192a5" className="absolute inset-4 rounded-full bg-[var(--klyr-accent)] opacity-15 blur-2xl" />
							<img data-ev-id="ev_c8bb22d3a2" src={moleculeDataURL(ing.molecule)} alt={`${ing.name} molecule, line diagram`} width={150} height={150} loading="lazy" decoding="async" className="relative size-full" />
						</div>
						<div data-ev-id="ev_db562641a1" className="my-2 h-px bg-gradient-to-r from-white/40 via-[var(--klyr-accent)]/60 to-transparent" />
						<p data-ev-id="ev_263144f617" className="mb-2.5 text-[10px] tracking-[0.2em] text-white/55">{'//// Summary'}</p>
						<p data-ev-id="ev_24d1155d2b" className="mb-3 text-xs leading-[1.9] text-pretty">{ing.summary[0]}</p>
						<p data-ev-id="ev_2e1e35448c" className="mb-5 text-xs leading-[1.9] text-pretty">{ing.summary[1]}</p>
						<p data-ev-id="ev_3d3d799075" className="mb-2.5 text-[10px] tracking-[0.2em] text-white/55">{'/// Discover'}</p>
						<div data-ev-id="ev_25abbe408c" className="flex flex-wrap gap-2">
							{ing.discover.map((d) =>
            <span data-ev-id="ev_7475111d9a" key={d} className="frost-chip px-2.5 py-1 text-[9px] tracking-[0.18em]">
									{d}
								</span>
            )}
						</div>
						<div data-ev-id="ev_0330ebcf94" className="my-4 h-px bg-gradient-to-r from-white/40 via-[var(--klyr-accent)]/60 to-transparent" />
						<p data-ev-id="ev_2ec15d1464" className="text-[9px] tracking-[0.16em] text-white/40">
							<span data-ev-id="ev_ov_esc_hint" className="pointer-coarse:hidden">ESC TO CLOSE — </span>/ingredient/{ing.slug} — {ing.code}
						</p>
					</motion.div>
				</motion.div>
      }
		</AnimatePresence>);

}