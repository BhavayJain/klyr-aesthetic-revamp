import { createFileRoute, Link } from '@tanstack/react-router';
import { INGREDIENTS, MANIFESTO } from '@/klyr/data';

const TITLE = 'KLYR — Functional Hydration';
const DESCRIPTION =
'KLYR is functional water for people who think, train and ship. Seven clear ingredients, zero sugar. Hydrate. Focus. Perform.';

export const Route = createFileRoute('/_experience/')({
  head: () => ({
    meta: [
    { title: TITLE },
    { name: 'description', content: DESCRIPTION },
    { property: 'og:title', content: TITLE },
    { property: 'og:description', content: DESCRIPTION },
    { name: 'twitter:title', content: TITLE },
    { name: 'twitter:description', content: DESCRIPTION }],

    links: [{ rel: 'canonical', href: '/' }],
    scripts: [
    {
      type: 'application/ld+json',
      children: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: 'KLYR Functional Hydration',
        brand: { '@type': 'Brand', name: 'KLYR' },
        description: DESCRIPTION,
        image: '/og-image.jpeg'
      })
    }]

  }),
  component: HomeContent
});

// Crawler/screen-reader content rendered in SSR HTML; the visual experience is the 3D canvas.
function HomeContent() {
  return (
    <main data-ev-id="ev_aae5063f01" className="sr-only">
			<h1 data-ev-id="ev_b85d8da916">KLYR — Functional Hydration</h1>
			<p data-ev-id="ev_7249b280ab">{MANIFESTO}</p>
			<p data-ev-id="ev_2422565372">
				An interactive 3D experience: a bottle on a block of ice beside an igloo. Drag it to spill, scroll to explore seven
				ingredients, and reach the platform.
			</p>
			<h2 data-ev-id="ev_112e8e1d1a">Ingredients</h2>
			<ul data-ev-id="ev_64239f4d42">
				{INGREDIENTS.map((i) =>
        <li data-ev-id="ev_132c32697d" key={i.slug}>
						<Link data-ev-id="ev_7d41093b11" to="/ingredient/$slug" params={{ slug: i.slug }} resetScroll={false}>
							{i.name} — {i.readout}
						</Link>
					</li>
        )}
			</ul>
		</main>);

}