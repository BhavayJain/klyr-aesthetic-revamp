import { Link, useRouter } from '@tanstack/react-router';

/**
 * Default fallback for route failures that do not provide their own error component.
 * Keep visitor-facing content generic and never render raw internal error details.
 */
export function DefaultErrorPage() {
  const router = useRouter();

  const recoverPage = () => {
    void router.invalidate();
  };

  return (
    <div data-ev-id="ev_0bef022f2f" className="flex min-h-dvh flex-col items-center justify-center gap-4">
			<h1 data-ev-id="ev_28211114f1" className="text-4xl font-bold">This page is temporarily unavailable</h1>
			<p data-ev-id="ev_0c121aba63" className="text-muted-foreground">Try loading the page again or return to the homepage.</p>
			<div data-ev-id="ev_7b2c7e018a" className="flex items-center gap-4">
				<button data-ev-id="ev_59dbfd2e3d" className="underline" type="button" onClick={recoverPage}>
					Try again
				</button>
				<Link data-ev-id="ev_a79cb87fd7" to="/" className="underline">
					Return home
				</Link>
			</div>
		</div>);

}