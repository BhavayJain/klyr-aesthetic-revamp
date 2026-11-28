import { createFileRoute, Outlet } from '@tanstack/react-router';
import { KlyrExperience } from '@/klyr/KlyrExperience';

// Pathless layout: keeps the 3D canvas mounted while the URL switches between / and /ingredient/$slug.
export const Route = createFileRoute('/_experience')({
	component: ExperienceLayout,
});

function ExperienceLayout() {
	return (
		<>
			<KlyrExperience />
			<Outlet />
		</>
	);
}
