import { create } from 'zustand';
import { FLAVORS } from './data';

interface KlyrState {
	ready: boolean;
	lit: boolean;
	chatOpen: boolean;
	soundOn: boolean;
	flavor: number;
	sceneIndex: number;
	ingredientIndex: number;
	overlaySlug: string | null;
	infoPanel: 'about' | 'policies' | null;
	set: (partial: Partial<KlyrState>) => void;
	toggleSound: () => void;
	toggleFlavor: () => void;
}

export const useKlyrStore = create<KlyrState>((set) => ({
	ready: false,
	lit: false,
	chatOpen: false,
	soundOn: false,
	flavor: 0,
	sceneIndex: 0,
	ingredientIndex: 0,
	overlaySlug: null,
	infoPanel: null,
	set: (partial) => set(partial),
	toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
	toggleFlavor: () => set((s) => ({ flavor: (s.flavor + 1) % FLAVORS.length })),
}));
