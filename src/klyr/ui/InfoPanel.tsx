import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useKlyrStore } from '../store';
import { BUSINESS, FLAVORS, PACK, PRODUCT } from '../data';
import { useScramble } from '../useScramble';

const CORNERS = [
'-left-px -top-px border-l border-t',
'-right-px -top-px border-r border-t',
'-left-px -bottom-px border-l border-b',
'-right-px -bottom-px border-r border-b'];

const B = BUSINESS;
const h = 'mb-2.5 mt-6 text-[10px] tracking-[0.2em] text-white/55';
const p = 'mb-3 text-xs leading-[1.9] text-pretty';
const rule = 'my-4 h-px bg-gradient-to-r from-white/40 via-[var(--klyr-accent)]/60 to-transparent';
const tabBtn =
'cursor-pointer touch-manipulation px-2.5 py-1.5 pointer-coarse:py-2.5 font-mono text-[10px] tracking-[0.16em] transition-opacity hover:opacity-70 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white/70';

const POLICIES = [
{
  id: 'privacy',
  label: 'PRIVACY',
  title: 'Privacy Policy',
  body: [
  `${B.legalName} ("KLYR", "we") collects only the information needed to process and deliver your order and to answer your questions: your name, phone number, email, delivery address and order details.`,
  `Payments are processed by our payment partner (${B.paymentGateway}). We never see or store your full card, UPI or bank credentials.`,
  `We share your delivery details only with our courier partner (${B.shipping.courier}) to ship your order. We do not sell your personal data.`,
  `To access, correct or delete your data, email ${B.email}.`]

},
{
  id: 'terms',
  label: 'TERMS',
  title: 'Terms of Use',
  body: [
  `This website is operated by ${B.legalName}, ${B.address}. By using it or placing an order, you agree to these terms.`,
  `All prices are in Indian Rupees and inclusive of GST. Prices and availability may change without notice; the price shown at checkout is the price you pay.`,
  `Products are shown as available only when they can be fulfilled. If an item can't be fulfilled after you order, we'll inform you and refund the amount paid for it.`,
  `KLYR™, the KLYR logo and all site content belong to ${B.legalName} and may not be reused without permission.`]

},
{
  id: 'shipping',
  label: 'SHIPPING',
  title: 'Shipping Policy',
  body: [
  `We ship ${B.shipping.coverage} through ${B.shipping.courier}, dispatching from ${B.address}.`,
  `Shipping charges are calculated automatically at checkout based on your PIN code. Orders above ${B.shipping.freeAbove} ship free.`,
  `Estimated delivery is ${B.shipping.eta} from dispatch. Remote PIN codes may take longer. You'll receive tracking details once your order ships.`]

},
{
  id: 'replacement',
  label: 'CANCEL / REPLACE',
  title: 'Cancellation, Refund & Replacement',
  body: [
  `Damaged orders: if your order arrives damaged, we'll replace it free of charge.`,
  `How to claim: within ${B.replacementWindow} of delivery, email ${B.email} with (1) your order number, (2) clear photos of the damaged product, and (3) a photo of the outer packaging and shipping label.`,
  `Once we verify the claim, we'll dispatch a replacement of the same product. Please keep the damaged item and packaging until the claim is resolved.`,
  `Claims made after ${B.replacementWindow} of delivery, or for products that arrived undamaged, aren't eligible. Since KLYR is a food product, opened bottles can't be returned.`,
  `Cancellations: email us before your order ships and we'll cancel it and refund your payment to the original payment method.`]

}];


function About() {
  return (
    <>
			<p data-ev-id="ev_ip_ab_tag" className="text-[10px] tracking-[0.2em] text-[var(--klyr-accent)]">{B.tagline}</p>
			<div data-ev-id="ev_ip_ab_r1" className={rule} />
			<p data-ev-id="ev_ip_ab_h1" className={h}>{'//// Origin'}</p>
			<p data-ev-id="ev_ip_ab_p1" className={p}>
				KLYR is a functional hydration brand from Jorhat, Assam, in India's northeast, built by {B.legalName}. We started with a simple idea: the drink
				you reach for when you need to lock in should be clear about what it is, and it can come from Assam.
			</p>
			<p data-ev-id="ev_ip_ab_h2" className={h}>{'//// Story'}</p>
			<p data-ev-id="ev_ip_ab_p2" className={p}>
				The name is a nod to clarity. A clear liquid, a clear label, a clear head. KLYR comes in two flavors, {FLAVORS.map((f) => f.name).join(' and ')}, in a {PRODUCT.size}{' '}
				bottle made for the moments you need to lock in.
			</p>
			<p data-ev-id="ev_ip_ab_h3" className={h}>{'//// Mission'}</p>
			<p data-ev-id="ev_ip_ab_p3" className={p}>
				Make functional hydration that's honest about what's inside, priced for every day ({PRODUCT.price} a bottle, {PACK.price} for a pack of four), and delivered
				from Assam to the whole country.
			</p>
			<div data-ev-id="ev_ip_ab_r2" className={rule} />
			<p data-ev-id="ev_ip_ab_h4" className={h}>{'/// Contact'}</p>
			<dl data-ev-id="ev_ip_ab_dl" className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[11px] leading-[1.7]">
				<dt data-ev-id="ev_ip_ab_dt1" className="text-white/50">COMPANY</dt>
				<dd data-ev-id="ev_ip_ab_dd1">{B.legalName}</dd>
				<dt data-ev-id="ev_ip_ab_dt2" className="text-white/50">ADDRESS</dt>
				<dd data-ev-id="ev_ip_ab_dd2">{B.address}</dd>
				<dt data-ev-id="ev_ip_ab_dt3" className="text-white/50">EMAIL</dt>
				<dd data-ev-id="ev_ip_ab_dd3">
					<a data-ev-id="ev_ip_ab_mail" href={`mailto:${B.email}`} className="pointer-events-auto break-all underline decoration-white/30 underline-offset-4 hover:opacity-70">
						{B.email}
					</a>
				</dd>
				<dt data-ev-id="ev_ip_ab_dt4" className="text-white/50">PHONE</dt>
				<dd data-ev-id="ev_ip_ab_dd4" className={B.phone ? '' : 'text-white/45'}>{B.phone || 'Coming soon'}</dd>
				<dt data-ev-id="ev_ip_ab_dt5" className="text-white/50">FSSAI</dt>
				<dd data-ev-id="ev_ip_ab_dd5" className={B.fssai ? '' : 'text-white/45'}>{B.fssai || 'Licence no. pending'}</dd>
			</dl>
		</>);

}

function Policies() {
  const [tab, setTab] = useState(POLICIES[0].id);
  const pol = POLICIES.find((x) => x.id === tab) || POLICIES[0];
  return (
    <>
			<div data-ev-id="ev_ip_po_tabs" className="-mx-2.5 mt-1 flex flex-wrap gap-1" role="tablist">
				{POLICIES.map((x) =>
        <button data-ev-id="ev_ip_po_tab"
        key={x.id}
        type="button"
        role="tab"
        aria-selected={x.id === tab}
        className={`${tabBtn} ${x.id === tab ? 'text-[var(--klyr-accent)]' : 'text-white/60'}`}
        onClick={() => setTab(x.id)}>
          
						[ {x.label} ]
					</button>
        )}
			</div>
			<div data-ev-id="ev_ip_po_r1" className={rule} />
			<p data-ev-id="ev_ip_po_h" className={h}>{`//// ${pol.title}`}</p>
			{pol.body.map((t, i) =>
      <p data-ev-id="ev_ip_po_p" key={i} className={p}>
					{t}
				</p>
      )}
			<div data-ev-id="ev_ip_po_r2" className={rule} />
			<p data-ev-id="ev_ip_po_q" className="text-[10px] leading-[1.8] tracking-[0.1em] text-white/50">
				Questions? Email{' '}
				<a data-ev-id="ev_ip_po_mail" href={`mailto:${B.email}`} className="break-all underline decoration-white/30 underline-offset-4 hover:opacity-70">
					{B.email}
				</a>
			</p>
		</>);

}

/** About KLYR and Policies panels, opened from the HUD. */
export function InfoPanel() {
  const panel = useKlyrStore((st) => st.infoPanel);
  const setStore = useKlyrStore((st) => st.set);
  const close = () => setStore({ infoPanel: null });
  const title = useScramble(panel === 'about' ? 'ABOUT KLYR' : panel === 'policies' ? 'POLICIES' : '');

  useEffect(() => {
    if (!panel) return;
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStore({ infoPanel: null });
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [panel, setStore]);

  return (
    <AnimatePresence>
			{panel &&
      <motion.div data-ev-id="ev_ip_backdrop"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#08070A]/70 backdrop-blur-xl"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={close}>
        
					<motion.div data-ev-id="ev_ip_panel"
        data-lenis-prevent
        className="frost-panel relative max-h-[calc(100dvh-80px-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] w-[min(640px,calc(100vw-32px))] overflow-y-auto overscroll-contain p-[clamp(22px,4vw,44px)] font-mono text-[#E7EBF1]"
        initial={{ y: 26, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 12, opacity: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={panel === 'about' ? 'About KLYR' : 'KLYR policies'}>
          
						{CORNERS.map((c) =>
          <span data-ev-id="ev_ip_corner" key={c} className={`absolute size-3 border-white/60 ${c}`} />
          )}
						<div data-ev-id="ev_ip_head" className="flex items-baseline justify-between gap-3">
							<span data-ev-id="ev_ip_kicker" className="text-[9px] tracking-[0.24em] text-white/55">{panel === 'about' ? 'KLYR™ // ASSAM, INDIA' : 'LEGAL // DRAFT'}</span>
							<button data-ev-id="ev_ip_close"
            type="button"
            className="cursor-pointer touch-manipulation py-1 pointer-coarse:-my-2 pointer-coarse:py-3 pointer-coarse:pl-3 font-mono text-[11px] tracking-[0.14em] text-[#E7EBF1] hover:opacity-60 active:opacity-60 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-white/70"
            onClick={close}
            autoFocus>
              
								[ CLOSE ]
							</button>
						</div>
						<h2 data-ev-id="ev_ip_title" className="ice-text mt-5 mb-1.5 font-display text-[clamp(18px,3vw,26px)] tracking-[0.08em] text-balance">{title}</h2>
						{panel === 'about' ? <About /> : <Policies />}
					</motion.div>
				</motion.div>
      }
		</AnimatePresence>);

}
