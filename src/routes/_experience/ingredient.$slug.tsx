import { createFileRoute, redirect } from '@tanstack/react-router';
import { INGREDIENTS } from '@/klyr/data';

export const Route = createFileRoute('/_experience/ingredient/$slug')({
  loader: ({ params }) => {
    const ing = INGREDIENTS.find((i) => i.slug === params.slug);
    if (!ing) throw redirect({ to: '/' });
    return { ing };
  },
  head: ({ loaderData }) => {
    const ing = loaderData?.ing;
    if (!ing) return {};
    const title = `${ing.name} — KLYR Ingredients`.slice(0, 60);
    const description = ing.summary[1].slice(0, 158);
    return {
      meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description }],

      links: [{ rel: 'canonical', href: `/ingredient/${ing.slug}` }]
    };
  },
  component: IngredientContent
});

function IngredientContent() {
  const { ing } = Route.useLoaderData();
  return (
    <article data-ev-id="ev_36673851cc" className="sr-only">
			<h1 data-ev-id="ev_30cd0adb96">{ing.name}</h1>
			<p data-ev-id="ev_33a56b09aa">{ing.readout}</p>
			<p data-ev-id="ev_7f81bf0345">{ing.summary[0]}</p>
			<p data-ev-id="ev_e5837d2035">{ing.summary[1]}</p>
			<ul data-ev-id="ev_2cb11bf30f">
				{ing.discover.map((d) =>
        <li data-ev-id="ev_604612e16e" key={d}>{d}</li>
        )}
			</ul>
		</article>);

}