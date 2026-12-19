import { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { authorizedFetch } from '../services/api';

export function PrivatePhoto({ entity, id, alt, className }) {
  const [src, setSrc] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!id) return undefined;
    const controller = new AbortController();
    let objectUrl;

    authorizedFetch(`/api/media/${entity}/${id}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Photo request failed (${response.status})`);
        return response.blob();
      })
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setFailed(true);
      });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [entity, id]);

  if (!src || failed) return null;
  return <img src={src} alt={alt} className={className} />;
}

export function PhotoField({
  photoData, setPhotoData, currentPhoto, entity, id, onError, label, invalidMessage, readErrorMessage, removeLabel,
  cameraLabels,
}) {
  const preview = photoData === null ? null : photoData || '';
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [cameraRetry, setCameraRetry] = useState(0);
  const videoRef = useRef(null);

  useEffect(() => {
    if (!cameraOpen) return undefined;
    let stream;
    let cancelled = false;

    const startCamera = async () => {
      setCameraLoading(true);
      setCameraReady(false);
      setCameraError('');
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setCameraError(cameraLabels.unavailable);
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: 'user' },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        if (!cancelled) setCameraReady(true);
      } catch {
        if (!cancelled) setCameraError(cameraLabels.error);
      } finally {
        if (!cancelled) setCameraLoading(false);
      }
    };

    startCamera();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [cameraOpen, cameraRetry, cameraLabels?.error, cameraLabels?.unavailable]);

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      onError(invalidMessage);
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      onError('');
      setPhotoData(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => onError(readErrorMessage);
    reader.readAsDataURL(file);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight) {
      setCameraError(cameraLabels.captureError);
      return;
    }

    const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) {
      setCameraError(cameraLabels.captureError);
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob || blob.size > 5 * 1024 * 1024) {
        setCameraError(cameraLabels.captureError);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') {
          setCameraError(cameraLabels.captureError);
          return;
        }
        onError('');
        setPhotoData(reader.result);
        setCameraOpen(false);
      };
      reader.onerror = () => setCameraError(cameraLabels.captureError);
      reader.readAsDataURL(blob);
    }, 'image/jpeg', 0.85);
  };

  return (
    <div>
      <label className="block text-xs font-semibold text-gray-700 mb-1">{label}</label>
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 overflow-hidden rounded-full bg-gray-100">
          {preview ? (
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : photoData === null && currentPhoto ? (
            <PrivatePhoto entity={entity} id={id} alt="" className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleChange}
            className="block w-full text-xs text-gray-600 file:me-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-xs file:font-semibold"
          />
          {cameraLabels && (
            <button
              type="button"
              onClick={() => {
                setCameraError('');
                setCameraOpen(true);
              }}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              <Camera className="h-4 w-4" />
              {cameraLabels.open}
            </button>
          )}
          {(photoData || (photoData === null && currentPhoto)) && (
            <button type="button" onClick={() => setPhotoData('')} className="mt-1 text-xs text-red-700 hover:underline">
              {removeLabel}
            </button>
          )}
        </div>
      </div>
      {cameraOpen && cameraLabels && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-900/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-camera-title"
            className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="student-camera-title" className="font-bold text-gray-900">
                {cameraLabels.title}
              </h2>
              <button
                type="button"
                onClick={() => setCameraOpen(false)}
                aria-label={cameraLabels.cancel}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              aria-label={cameraLabels.title}
              className="aspect-video w-full rounded-xl bg-gray-950 object-cover"
            />
            {cameraLoading && <p role="status" className="text-sm text-gray-600">{cameraLabels.starting}</p>}
            {cameraError && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm text-red-700">
                <span>{cameraError}</span>
                {cameraError !== cameraLabels.unavailable && (
                  <button
                    type="button"
                    onClick={() => setCameraRetry((attempt) => attempt + 1)}
                    className="font-semibold underline"
                  >
                    {cameraLabels.retry}
                  </button>
                )}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCameraOpen(false)}
                className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700"
              >
                {cameraLabels.cancel}
              </button>
              <button
                type="button"
                onClick={capturePhoto}
                disabled={!cameraReady}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                <Camera className="h-4 w-4" />
                {cameraLabels.capture}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
