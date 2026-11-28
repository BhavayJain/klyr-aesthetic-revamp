import { useEffect, useState } from 'react';
import { useKlyrStore } from '../store';

const CELLS = 26;

export function Loader() {
  const ready = useKlyrStore((st) => st.ready);
  const [pct, setPct] = useState(0);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      setPct((p) => Math.min(100, p + (ready ? 20 + Math.random() * 10 : 3)));
    }, 70);
    return () => clearInterval(id);
  }, [ready]);

  const done = pct >= 100 && ready;

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setGone(true), 500);
    return () => clearTimeout(t);
  }, [done]);

  if (gone) return null;

  return (
    <div data-ev-id="ev_a671673519"
    className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-7 bg-[radial-gradient(ellipse_at_50%_30%,#1C1A22_0%,#08070A_65%)] font-mono transition-opacity duration-500 ${done ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    role="status"
    aria-label="Loading KLYR experience">
      
			<div data-ev-id="ev_b59357bf8a" className="size-16 rounded-full bg-[radial-gradient(circle_at_40%_40%,#F6F1E2_0%,#DCD5C0_60%,#BDB6A2_100%)] shadow-[0_0_60px_10px_#F1EADB33]" />
			<div data-ev-id="ev_081d132308" className="ice-text font-display text-[34px] tracking-[0.12em]">KLYR</div>
			<div data-ev-id="ev_8d4457a62d" className="flex gap-1">
				{Array.from({ length: CELLS }, (_, i) =>
        <span data-ev-id="ev_b59365a334"
        key={i}
        className={`size-2.5 transition-colors duration-100 ${i / CELLS < pct / 100 ? 'bg-[#F1EADB] shadow-[0_0_10px_#E8B57A88]' : 'bg-[#F1EADB14]'}`} />

        )}
			</div>
			<div data-ev-id="ev_b23240d222" className="text-[10px] tracking-[0.08em] text-[#F1EADB]">{String(Math.floor(pct)).padStart(3, '0')} %</div>
			<div data-ev-id="ev_e924e7c6ba" className="text-[10px] tracking-[0.2em] text-[#E6D6B8]/50">HYDRATE. FOCUS. PERFORM.</div>
		</div>);

}