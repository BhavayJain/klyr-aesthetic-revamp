import { Link } from '@tanstack/react-router';

/**
 * Default fallback for URLs that do not match a route or provide their own not-found component.
 * The agent can restyle this page to match the generated site's design.
 */
export function DefaultNotFoundPage() {
  return (
    <div data-ev-id="ev_ec75466817" className="flex min-h-dvh flex-col items-center justify-center">
			<h1 data-ev-id="ev_0bfac4fc1d" className="text-4xl font-bold">Page not found</h1>
			<p data-ev-id="ev_054352d7b6" className="mt-4 text-muted-foreground">This route does not exist.</p>
			<Link data-ev-id="ev_7510ca1044" to="/" className="mt-6 inline-block underline">
				Go home
			</Link>
		</div>);

}