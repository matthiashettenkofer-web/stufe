import { prepareZXingModule, purgeZXingModule, readBarcodes } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
import { normalizeBarcode, repeated } from '../core/barcode';

/** About six frames per second. */
const FRAME_MS = 160;

// The library would fetch its decoder from a CDN; serve the copy Vite bundles instead.
const overrides = {
  locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path),
};

/** Scans until the first confirmed code. The returned function stops camera and loop. */
export async function startScanner(video: HTMLVideoElement, onCode: (code: string) => void): Promise<() => void> {
  try {
    await prepareZXingModule({ overrides, fireImmediately: true });
  } catch (error) {
    // The library keeps a failed load; drop it so that the next start tries again.
    purgeZXingModule();
    throw error;
  }
  // The page may have been left while waiting; then the camera must not stay on.
  if (!video.isConnected) return () => {};
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'environment', width: { ideal: 1280 } },
    audio: false,
  });
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    stream.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
  };
  if (!video.isConnected) {
    stop();
    return stop;
  }
  // Without playsinline iOS opens the video full screen.
  video.setAttribute('playsinline', '');
  video.muted = true;
  video.srcObject = stream;
  // Not awaited: play() can stay pending until the first picture, and the caller
  // needs the stop function before that.
  video.play().catch(() => {});

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const confirmed = repeated();

  async function scan() {
    if (stopped) return;
    const { videoWidth: width, videoHeight: height } = video;
    if (width && height) {
      canvas.width = width;
      canvas.height = height;
      context.drawImage(video, 0, 0);
      try {
        const [result] = await readBarcodes(context.getImageData(0, 0, width, height), {
          formats: ['EAN13', 'EAN8', 'UPCA'],
          maxNumberOfSymbols: 1,
        });
        const code = result && normalizeBarcode(result.text);
        if (!stopped && code && confirmed(code)) {
          stop();
          onCode(code);
        }
      } catch {
        // A single unreadable frame is not worth giving up; the next one follows.
      }
    }
    if (!stopped) timer = setTimeout(scan, FRAME_MS);
  }
  void scan();
  return stop;
}
