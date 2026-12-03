import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send, X } from 'lucide-react';
import { useKlyrStore } from '../store';
import { INGREDIENTS, FLAVORS, MANIFESTO, PRODUCT, PACK, BUSINESS } from '../data';

type Msg = {from: 'bot' | 'user';text: string;slug?: string;};

const SUGGESTIONS = ['Price?', 'Pack of 4', "What's inside?", 'Shipping', 'Damaged order?', 'Contact'];

const B = BUSINESS;
const flavorList = FLAVORS.map((f) => f.name).join(' and ');

function reply(input: string): Msg {
  const q = input.toLowerCase();
  if (/(ship|deliver|courier|dispatch|how long|arrive|pin ?code|track)/.test(q)) {
    return {
      from: 'bot',
      text: `We deliver ${B.shipping.coverage} through ${B.shipping.courier}. Shipping is calculated at checkout and is free on orders above ${B.shipping.freeAbove}. Delivery usually takes ${B.shipping.eta}.`
    };
  }
  if (/(damage|broken|leak|crack|return|replace|refund|cancel)/.test(q)) {
    return {
      from: 'bot',
      text: `If your order arrives damaged, we'll send a replacement. Email ${B.email} within ${B.replacementWindow} of delivery with your order number and photos of the damaged bottle and packaging. Full details are under [ POLICIES ] at the bottom right.`
    };
  }
  if (/(pay|razorpay|upi|card|cod|cash on|netbank)/.test(q)) {
    return {
      from: 'bot',
      text: `Payment options are shown at checkout on ${B.storeLabel}. Order there and pay securely online.`
    };
  }
  if (/(contact|e-?mail|mail|phone|call|support|whatsapp|reach|help desk)/.test(q)) {
    return {
      from: 'bot',
      text: `Write to us at ${B.email}. ${B.phone ? `Or call ${B.phone}.` : 'A support phone line is coming soon.'} We're based in ${B.address}.`
    };
  }
  if (/(pack|bundle|combo|four|\b4\b|bulk|offer|discount|deal|save)/.test(q)) {
    return {
      from: 'bot',
      text: `The ${PACK.name.toLowerCase()} is ${PACK.price}, which works out to ${PACK.perBottle} a bottle instead of ${PRODUCT.price}. All prices include GST. Get it at ${B.storeLabel}.`
    };
  }
  if (/(gst|tax|invoice|bill)/.test(q)) {
    return { from: 'bot', text: 'All KLYR prices are inclusive of GST.' };
  }
  if (/(fssai|licen|certif)/.test(q)) {
    return { from: 'bot', text: "Our FSSAI licence details will be published here as soon as they're confirmed." };
  }
  if (/(polic|privacy|terms|condition)/.test(q)) {
    return { from: 'bot', text: 'Our privacy, terms, shipping and replacement policies are under [ POLICIES ] at the bottom right of the screen.' };
  }
  if (/(company|parent|legal|patkai|made by|who makes|manufactur|assam|jorhat|origin|based|where.*from)/.test(q)) {
    return {
      from: 'bot',
      text: `KLYR is made in Assam by ${B.legalName}, ${B.address}. Tap [ ABOUT KLYR ] at the bottom left for our story.`
    };
  }
  if (/(website|site|online|link|store url|developer|built by|b&c|bc developers)/.test(q)) {
    return {
      from: 'bot',
      text: /(developer|built by|b&c|bc developers)/.test(q) ?
      'This site was developed by B&C Developers (bcdevelopers.online).' :
      `Our online store is ${B.storeLabel}. That's where you can order KLYR.`
    };
  }
  if (/(price|cost|how much|rs\b|rupee|₹|\$|mrp)/.test(q)) {
    return {
      from: 'bot',
      text: `A ${PRODUCT.size} bottle is ${PRODUCT.price}, same for ${flavorList}. The ${PACK.name.toLowerCase()} is ${PACK.price} (${PACK.perBottle} per bottle). Prices include GST, and shipping is free above ${B.shipping.freeAbove}. Order at ${B.storeLabel}.`
    };
  }
  if (/(size|ml|volume|how big|litre|liter)/.test(q)) {
    return { from: 'bot', text: `Each bottle holds ${PRODUCT.size}, one serving, for ${PRODUCT.price}.` };
  }
  if (/(calor|kcal|sugar|sweet|diet|keto|nutrition)/.test(q)) {
    return {
      from: 'bot',
      text: `${PRODUCT.sugar} sugar and only ${PRODUCT.calories} per bottle. The light sweetness comes from ${PRODUCT.sweetener}, with no artificial sweeteners.`,
      slug: 'zero-sugar'
    };
  }
  if (/(vegan|plant|gluten|allergen)/.test(q)) {
    return { from: 'bot', text: 'KLYR is vegan. Even the taurine is vegan-synthesised, not animal-derived.' };
  }
  if (/(when|how).*(drink|take|have)|best time|before|workout|gym|study/.test(q)) {
    return {
      from: 'bot',
      text: `Drink it chilled when you need to lock in: before training, a study session or a long work block. With ${PRODUCT.caffeine} caffeine, skip it close to bedtime.`
    };
  }
  if (/(safe|kids|child|pregnan|limit|per day|how many)/.test(q)) {
    return {
      from: 'bot',
      text: `Each bottle has ${PRODUCT.caffeine} caffeine, so it isn't recommended for children or during pregnancy. Most adults keep to 2 bottles a day at most.`
    };
  }
  const ing = INGREDIENTS.find(
    (i) => q.includes(i.slug.replace(/-/g, ' ')) || q.includes(i.slug) || q.includes(i.name.toLowerCase())
  );
  if (ing) {
    return { from: 'bot', text: `${ing.name} — ${ing.readout}. ${ing.summary[0]}`, slug: ing.slug };
  }
  if (/(inside|ingredient|contain|made of|what.*in)/.test(q)) {
    return {
      from: 'bot',
      text: `Every KLYR bottle carries ${INGREDIENTS.length} actives: ${INGREDIENTS.map((i) => `${i.name} (${i.readout.replace(' / SERVING', '')})`).join(', ')}. Ask me about any of them.`
    };
  }
  if (/(flavo|taste)/.test(q)) {
    return { from: 'bot', text: `Two flavors right now: ${FLAVORS.map((f) => f.name).join(' and ')}. You can switch between them at the end of the journey.` };
  }
  if (/(buy|order|shop|store|where|deliver)/.test(q)) {
    return {
      from: 'bot',
      text: `You can order KLYR online at ${B.storeLabel}: ${flavorList} at ${PRODUCT.price} each, or the ${PACK.name.toLowerCase()} for ${PACK.price}, delivered ${B.shipping.coverage}. Shipping is free above ${B.shipping.freeAbove}. Or tap [ BUY ] in the social section at the end of the journey.`
    };
  }
  if (/(what is klyr|about|who|mission|why|story|tagline)/.test(q)) {
    return { from: 'bot', text: `${B.tagline} ${MANIFESTO} Made in Assam.` };
  }
  if (/^(hi|hey|hello|yo|sup)\b/.test(q)) {
    return { from: 'bot', text: "Hey! I'm KLYRO. Ask me about prices, the pack of 4, shipping, replacements, flavors or what's inside." };
  }
  return { from: 'bot', text: `I'm still learning. Try asking about prices, the pack of 4, shipping, damaged orders or flavors. For anything else, email ${B.email}.` };
}

export function Chat({ onOpenIngredient }: {onOpenIngredient: (slug: string) => void;}) {
  const open = useKlyrStore((st) => st.chatOpen);
  const setStore = useKlyrStore((st) => st.set);
  const [msgs, setMsgs] = useState<Msg[]>([
  { from: 'bot', text: "Hi, I'm KLYRO, your KLYR guide. What would you like to know?" }]
  );
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, typing]);

  useEffect(() => {
    // on touch devices don't auto-focus: it would pop the keyboard over the chat on open
    if (open && !window.matchMedia('(pointer: coarse)').matches) inputRef.current?.focus();
  }, [open]);

  const send = (value: string) => {
    const v = value.trim();
    if (!v || typing) return;
    setMsgs((m) => [...m, { from: 'user', text: v }]);
    setText('');
    setTyping(true);
    window.setTimeout(() => {
      setMsgs((m) => [...m, reply(v)]);
      setTyping(false);
    }, 650);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(text);
  };

  if (!open) return null;

  return (
    <div data-ev-id="ev_c4a7b1e902"
    className="fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-3 right-3 z-50 flex h-[min(520px,72dvh)] flex-col sm:bottom-24 sm:left-auto sm:right-4 sm:h-[min(460px,70dvh)] sm:w-[min(360px,calc(100vw-32px))] overflow-hidden rounded-xl border border-white/10 bg-black/75 font-mono text-[#E7EBF1] shadow-[0_20px_60px_#00000099] backdrop-blur-md"
    role="dialog"
    aria-label="Chat with KLYRO">
      <div data-ev-id="ev_d5b8c2fa13" className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div data-ev-id="ev_e6c9d30b24" className="flex items-center gap-2.5">
          <span data-ev-id="ev_f7dae41c35" className="relative flex h-2 w-2">
            <span data-ev-id="ev_08ebf52d46" className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5FE3EE] opacity-60" />
            <span data-ev-id="ev_19fc063e57" className="relative inline-flex h-2 w-2 rounded-full bg-[#5FE3EE]" />
          </span>
          <span data-ev-id="ev_2a0d174f68" className="text-[11px] tracking-[0.22em]">KLYRO // ONLINE</span>
        </div>
        <button data-ev-id="ev_3b1e285079"
        type="button"
        aria-label="Close chat"
        className="cursor-pointer p-2 text-white/60 transition-colors hover:text-white sm:p-1"
        onClick={() => setStore({ chatOpen: false })}>
          <X data-ev-id="ev_4c2f39618a" size={16} />
        </button>
      </div>

      <div data-ev-id="ev_5d304a729b" ref={listRef} data-lenis-prevent className="flex flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain px-4 py-4">
        {msgs.map((m, i) =>
        <div data-ev-id="ev_6e415b83ac"
        key={i}
        className={`max-w-[85%] rounded-lg px-3 py-2 text-[12px] leading-relaxed text-pretty ${m.from === 'user' ? 'self-end bg-[#5FE3EE] text-black' : 'self-start bg-white/[0.07]'}`}>
            {m.text}
            {m.slug &&
          <button data-ev-id="ev_7f526c94bd"
          type="button"
          className="mt-2 block cursor-pointer touch-manipulation pointer-coarse:py-2 text-[10px] tracking-[0.18em] text-[#5FE3EE] hover:underline"
          onClick={() => {
            setStore({ chatOpen: false });
            onOpenIngredient(m.slug!);
          }}>
                [ OPEN DETAILS ]
              </button>
          }
          </div>
        )}
        {typing &&
        <div data-ev-id="ev_80637da5ce" className="flex gap-1 self-start rounded-lg bg-white/[0.07] px-3 py-3">
            {[0, 1, 2].map((d) =>
          <span data-ev-id="ev_91748eb6df" key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/60" style={{ animationDelay: `${d * 120}ms` }} />
          )}
          </div>
        }
      </div>

      <div data-ev-id="ev_a2859fc7e0" className="flex flex-wrap gap-1.5 px-4 pb-2">
        {SUGGESTIONS.map((s) =>
        <button data-ev-id="ev_b396a0d8f1"
        key={s}
        type="button"
        className="cursor-pointer rounded-md border border-white/15 px-2.5 py-1.5 text-[11px] sm:px-2 sm:py-1 sm:text-[10px] tracking-[0.06em] text-white/75 transition-colors hover:border-[#5FE3EE] hover:text-white"
        onClick={() => send(s)}>
            {s}
          </button>
        )}
      </div>

      <form data-ev-id="ev_c4a7b1e9a2" onSubmit={onSubmit} className="flex items-center gap-2 border-t border-white/10 px-3 py-2.5">
        <input data-ev-id="ev_d5b8c2fab3"
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Ask KLYRO anything…"
        aria-label="Message"
        className="min-w-0 flex-1 bg-transparent px-1 py-1.5 text-[16px] text-white placeholder:text-white/35 sm:text-[12px] focus:outline-none" />
        <button data-ev-id="ev_e6c9d30bc4"
        type="submit"
        aria-label="Send"
        className="flex h-10 w-10 shrink-0 cursor-pointer items-center sm:h-8 sm:w-8 justify-center rounded-md bg-[#5FE3EE] text-black transition-opacity hover:opacity-80 disabled:opacity-40"
        disabled={!text.trim() || typing}>
          <Send data-ev-id="ev_f7dae41cd5" size={14} />
        </button>
      </form>
    </div>);

}
