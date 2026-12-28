import { useEffect, useRef, useState } from 'react';
import { Modal } from '../components/Modal';
import { Alert } from '../components/states';

const MAX_WIDTH = 640;

/** Reads a QR code with the camera. The camera stops as soon as this closes. */
export function QrScanner({
  onScan,
  onClose,
}: {
  onScan: (text: string) => void;
  onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const scanned = useRef(onScan);
  const [error, setError] = useState<string>();
  useEffect(() => {
    scanned.current = onScan;
  }, [onScan]);

  useEffect(() => {
    let active = true;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const start = async () => {
      // Browsers hide the camera API on pages that are not served over HTTPS.
      if (!('mediaDevices' in navigator)) throw new Error('No camera API');
      const [camera, { default: jsQR }] = await Promise.all([
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }),
        import('jsqr'),
      ]);
      stream = camera;
      const element = video.current;
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!active || !element || !context) {
        camera.getTracks().forEach((track) => track.stop());
        return;
      }
      element.srcObject = camera;
      await element.play();

      const scan = () => {
        if (!active) return;
        if (element.videoWidth > 0) {
          const scale = Math.min(1, MAX_WIDTH / element.videoWidth);
          canvas.width = element.videoWidth * scale;
          canvas.height = element.videoHeight * scale;
          context.drawImage(element, 0, 0, canvas.width, canvas.height);
          const image = context.getImageData(0, 0, canvas.width, canvas.height);
          const result = jsQR(image.data, image.width, image.height);
          if (result?.data) {
            active = false;
            scanned.current(result.data);
            return;
          }
        }
        timer = setTimeout(scan, 150);
      };
      scan();
    };

    start().catch(() => {
      if (active) setError('The camera is not available. Allow camera access or type the code.');
    });
    return () => {
      active = false;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <Modal title="Scan coupon QR code" onClose={onClose}>
      {error ? (
        <Alert>{error}</Alert>
      ) : (
        <>
          <video ref={video} muted playsInline className="w-full rounded-lg bg-slate-900" />
          <p className="mt-2 text-sm text-muted">
            Hold the customer’s QR code in front of the camera.
          </p>
        </>
      )}
    </Modal>
  );
}
