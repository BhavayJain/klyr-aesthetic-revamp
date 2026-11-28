import type { AnyRouteMatch } from '@tanstack/react-router';

// Rendered by `__root.tsx` as the lang and dir attributes of <html>.
export const HTML_LANG = 'en';
export const HTML_DIR: 'ltr' | 'rtl' = 'ltr';

// Typed with the router's head entries so literals such as `crossOrigin: 'anonymous'` are not widened to `string`.
interface AppHead {
	meta: NonNullable<AnyRouteMatch['meta']>;
	links: NonNullable<AnyRouteMatch['links']>;
}

export function getAppHead(): AppHead {
	return {
		meta: [
			{ charSet: 'utf-8' },
			{ name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
			{ title: 'KLYR — Functional Hydration' },
			{ name: 'description', content: 'KLYR is functional water for people who think, train and ship. Hydrate. Focus. Perform.' },
			{ name: 'author', content: 'KLYR' },
			{ name: 'theme-color', content: '#050A12' },
			{ property: 'og:title', content: 'KLYR — Functional Hydration' },
			{ property: 'og:description', content: 'KLYR is functional water for people who think, train and ship. Hydrate. Focus. Perform.' },
			{ property: 'og:image', content: '/og-image.jpeg' },
			{ property: 'og:type', content: 'website' },
			{ name: 'twitter:card', content: 'summary_large_image' },
			{ name: 'twitter:title', content: 'KLYR — Functional Hydration' },
			{ name: 'twitter:description', content: 'KLYR is functional water for people who think, train and ship. Hydrate. Focus. Perform.' },
			{ name: 'twitter:image', content: '/og-image.jpeg' },
		],
		links: [
			{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
		],
	};
}
