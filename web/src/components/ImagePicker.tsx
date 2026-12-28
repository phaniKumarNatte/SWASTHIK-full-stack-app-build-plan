import { useId, useState } from 'react';
import { toApiError } from '../api/errors';
import { IMAGE_ACCEPT, uploadImage, type UploadedImage } from '../api/upload';

/** Uploads the chosen file, then hands the result to `onUploaded`. */
export function ImagePicker({
  label,
  onUploaded,
}: {
  label: string;
  onUploaded: (image: UploadedImage) => Promise<unknown> | void;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(undefined);
    try {
      await onUploaded(await uploadImage(file));
    } catch (failure) {
      setError(toApiError(failure).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <label
        htmlFor={id}
        className={`inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-slate-400 bg-white px-3 py-1.5 text-sm font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary hover:bg-slate-100 ${busy ? 'opacity-60' : ''}`}
      >
        {busy ? 'Uploading…' : label}
        <input
          id={id}
          type="file"
          accept={IMAGE_ACCEPT}
          disabled={busy}
          className="sr-only"
          onChange={(event) => {
            void pick(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </label>
      {error && (
        <p role="alert" className="mt-1 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** One optional image in a form: preview, replace and remove. */
export function ImageField({
  label,
  url,
  onChange,
}: {
  label: string;
  url: string | null;
  onChange: (image: UploadedImage | null) => Promise<unknown> | void;
}) {
  return (
    <div>
      <p className="mb-1 text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap items-center gap-3">
        {url ? (
          <img
            src={url}
            alt={`Current ${label.toLowerCase()}`}
            className="h-20 rounded-lg border border-line object-cover"
          />
        ) : (
          <span className="grid h-20 w-20 place-items-center rounded-lg bg-slate-100 text-xs text-muted">
            None
          </span>
        )}
        <ImagePicker label={url ? 'Replace' : 'Upload'} onUploaded={onChange} />
        {url && (
          <button
            type="button"
            onClick={() => void onChange(null)}
            aria-label={`Remove ${label.toLowerCase()}`}
            className="min-h-9 px-2 text-sm font-semibold text-red-700"
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
