/// <reference lib="webworker" />
// AI background removal for the product photos. Runs in its own thread so the site stays smooth.
import { removeBackground } from '@imgly/background-removal';

type Req = { id: number; blob: Blob };
const ctx = self as unknown as { postMessage: (m: unknown) => void; onmessage: ((e: MessageEvent<Req>) => void) | null };

ctx.onmessage = async (e) => {
  const { id, blob } = e.data;
  try {
    const out = await removeBackground(blob, {
      model: 'isnet_fp16',
      device: 'cpu',
      proxyToWorker: false,
      output: { format: 'image/png' }
    });
    ctx.postMessage({ id, blob: out });
  } catch (err) {
    ctx.postMessage({ id, error: String(err) });
  }
};
