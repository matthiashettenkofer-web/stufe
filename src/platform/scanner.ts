import { prepareZXingModule, purgeZXingModule, readBarcodes } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
import { normalizeBarcode, repeated } from '../core/barcode';

/** About six frames per second. */
const FRAME_MS = 160;

/** About five seconds without one readable frame; single bad frames are normal. */
const MAX_FAILURES = 30;

// The library would fetch its decoder from a CDN; serve the copy Vite bundles instead.
const overrides = {
  locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path),
};

/**
 * Scans until the first confirmed code or until the signal is aborted; either stops the camera.
 * If scanning breaks down after the start, the camera is stopped and onError is called.
 */
export async function startScanner(
  video: HTMLVideoElement,
  signal: AbortSignal,
  onCode: (code: string) => void,
  onError: (error: unknown) => void,
): Promise<void> {
  try {
    await prepareZXingModule({ overrides, fireImmediately: true });
  } catch (error) {
    // The library keeps a failed load; drop it so that the next start tries again.
    purgeZXingModule();
    throw error;
  }
  if (signal.aborted) return;
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
    audio: false,
  });
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    stream.getTracks().forEach((track) => track.stop());
    // A later start may already show its own picture.
    if (video.srcObject === stream) video.srcObject = null;
  };
  if (signal.aborted) return stop();
  signal.addEventListener('abort', stop, { once: true });
  const fail = (error: unknown) => {
    if (stopped) return;
    stop();
    console.error(error);
    onError(error);
  };
  // Without playsinline iOS opens the video full screen.
  video.setAttribute('playsinline', '');
  video.muted = true;
  video.srcObject = stream;
  // Not awaited: play() can stay pending until the first picture.
  video.play().catch(fail);

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const confirmed = repeated();

  let failures = 0;

  async function scan() {
    if (stopped) return;
    try {
      const { videoWidth: width, videoHeight: height } = video;
      if (!width || !height) throw new DOMException('The camera delivers no picture.', 'NoPictureError');
      canvas.width = width;
      canvas.height = height;
      context.drawImage(video, 0, 0);
      const [result] = await readBarcodes(context.getImageData(0, 0, width, height), {
        formats: ['EAN13', 'EAN8', 'UPCA'],
        maxNumberOfSymbols: 1,
      });
      failures = 0;
      const code = result && normalizeBarcode(result.text);
      if (!stopped && code && confirmed(code)) {
        stop();
        onCode(code);
      }
    } catch (error) {
      if (++failures >= MAX_FAILURES) fail(error);
    }
    if (!stopped) timer = setTimeout(scan, FRAME_MS);
  }
  void scan();
}
