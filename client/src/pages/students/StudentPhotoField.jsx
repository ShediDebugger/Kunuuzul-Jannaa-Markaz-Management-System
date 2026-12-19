import React, { useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import { PrivatePhoto } from '../../components/PrivatePhoto';

const MAX_SIDE = 1024;

/** Resize and compress an image to JPEG, at most 1024 px on the long side. */
export const compressPhoto = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(new Error('read'));
  reader.onload = () => {
    const image = new Image();
    image.onerror = () => reject(new Error('decode'));
    image.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (!blob) reject(new Error('encode'));
        else resolve(blob);
      }, 'image/jpeg', 0.8);
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
});

/**
 * Photo field with preview, remove, camera capture and client compression.
 * Photos are only rendered for roles the backend allows to read media.
 *
 * @param {object} props
 * @param {string|null} props.photoData JPEG data URL or null to keep current
 * @param {(value: string|null) => void} props.setPhotoData
 * @param {string} [props.currentPhoto] whether a stored photo exists
 * @param {string|number} [props.id] student/guardian id
 * @param {'students'|'guardians'} props.entity
 * @param {(message: string) => void} props.onError
 * @param {React.ReactNode} props.label
 * @param {React.ReactNode} props.invalidMessage
 * @param {React.ReactNode} props.readErrorMessage
 * @param {boolean} [props.canReadPhotos=true]
 */
export default function StudentPhotoField({
  photoData, setPhotoData, currentPhoto, id, entity, onError,
  label, invalidMessage, readErrorMessage, canReadPhotos = true,
}) {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const preview = photoData === null ? null : photoData || '';

  const acceptFile = async (file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onError(invalidMessage);
      return;
    }
    setBusy(true);
    try {
      const blob = await compressPhoto(file);
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      onError('');
      setPhotoData(typeof dataUrl === 'string' ? dataUrl : '');
    } catch {
      onError(readErrorMessage);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-neutral-800">{label}</p>
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-pill border border-neutral-200 bg-neutral-100 text-sm font-bold text-neutral-700">
          {preview ? (
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : photoData === null && currentPhoto && id && canReadPhotos ? (
            <PrivatePhoto entity={entity} id={id} alt="" className="h-full w-full object-cover" />
          ) : (
            <Camera aria-hidden="true" className="h-5 w-5" />
          )}
        </span>
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => acceptFile(event.target.files?.[0])}
          />
          <Button type="button" variant="secondary" size="sm" loading={busy} onClick={() => inputRef.current?.click()}>
            {t('students.photo_choose')}
          </Button>
          {(preview || (photoData === null && currentPhoto)) && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setPhotoData('')}>
              <X aria-hidden="true" className="h-4 w-4" />
              {t('students.photo_remove')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
