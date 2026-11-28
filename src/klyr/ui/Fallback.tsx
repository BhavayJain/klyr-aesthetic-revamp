import { INGREDIENTS, MANIFESTO } from '../data';

export function Fallback() {
  return (
    <div data-ev-id="ev_c0cafbb603" className="min-h-dvh bg-[#050A12] px-6 py-10 font-mono text-[#E7EBF1]">
			<div data-ev-id="ev_94ac8ce19c" className="ice-text font-display text-4xl">KLYR</div>
			<p data-ev-id="ev_aa56e5a385" className="mt-2 text-[10px] tracking-[0.1em] text-white/60">{'// Copyright 2026 / KLYR. All Rights Reserved.'}</p>
			<p data-ev-id="ev_7b0d6af766" className="mt-8 max-w-md text-xs leading-relaxed">
				{'////// Manifesto'}
				<br data-ev-id="ev_98f0575719" />
				{MANIFESTO}
			</p>
			<p data-ev-id="ev_514cedf9b6" className="mt-8 text-[10px] tracking-[0.2em] text-white/45">YOUR BROWSER DOES NOT SUPPORT WEBGL — STATIC VERSION</p>
			<ul data-ev-id="ev_1bbfcb19c5" className="mt-6 flex max-w-xl flex-col gap-6">
				{INGREDIENTS.map((i) =>
        <li data-ev-id="ev_9e87458369" key={i.slug} className="frost-panel p-5">
						<div data-ev-id="ev_f9c231c4d4" className="text-[9px] tracking-[0.24em] text-white/55">{i.tag}</div>
						<div data-ev-id="ev_a4744c559a" className="ice-text mt-1 font-display text-sm">{i.name}</div>
						<div data-ev-id="ev_d09f4e217a" className="text-[10px] tracking-[0.16em] text-[var(--klyr-accent)]">{i.readout}</div>
						<p data-ev-id="ev_6acf121a07" className="mt-2 text-xs leading-relaxed text-white/80">{i.summary[0]}</p>
					</li>
        )}
			</ul>
		</div>);

}