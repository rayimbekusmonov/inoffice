import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext";

interface Props {
  onCapture: (blob: Blob) => void;
  onCancel: () => void;
}

export default function CameraCapture({ onCapture, onCancel }: Props) {
  const { t } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [streamReady, setStreamReady] = useState(false);

  useEffect(() => {
    let stream: MediaStream | undefined;

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user" }, audio: false })
      .then((s) => {
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          setStreamReady(true);
        }
      })
      .catch(() => setError(t("camera_permission_denied")));

    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [t]);

  function capture() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(video, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (blob) onCapture(blob);
      },
      "image/jpeg",
      0.9
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4">
      {error ? (
        <div className="text-white text-center">
          <p className="mb-4">{error}</p>
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-white text-black rounded-lg font-medium"
          >
            {t("close")}
          </button>
        </div>
      ) : (
        <>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full max-w-sm rounded-2xl -scale-x-100"
          />
          <canvas ref={canvasRef} className="hidden" />
          <div className="flex gap-3 mt-6">
            <button
              onClick={onCancel}
              className="px-5 py-3 rounded-full bg-white/20 text-white font-medium"
            >
              {t("cancel")}
            </button>
            <button
              onClick={capture}
              disabled={!streamReady}
              className="px-6 py-3 rounded-full bg-brand-600 text-white font-semibold disabled:opacity-50"
            >
              📸 {t("take_selfie")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
