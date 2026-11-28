import { S } from './shared';
import { useKlyrStore } from './store';
import { sound } from './sound';

/** Pull the cord: switches the bulb on (with a short flicker) and reveals the bottle. */
export function lightUp(kick = true) {
	if (kick) S.cordKick = 1;
	if (S.litOn) {
		sound.blip(false);
		return;
	}
	S.litOn = true;
	S.litStart = S.time;
	useKlyrStore.getState().set({ lit: true });
	sound.blip(true);
}
