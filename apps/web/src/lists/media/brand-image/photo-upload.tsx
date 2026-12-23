import { Button } from '@kronaut/ui';
import { type ChangeEvent, useId, useRef, useState } from 'react';
import { toBase64 } from '../../../base/api/file-bytes.ts';
import { Unconfirmed } from '../../../base/ui/unconfirmed.tsx';
import { fileProblem, IMAGE_TYPES } from '../../../composer/compose/media/media.ts';
import { m as mediaText } from '../../../i18n/media.ts';
import { useUploadPhoto } from './writes.ts';

const FILENAME_MAX = 255;

const REFUSALS = {
  type: () => mediaText.media_brand_photo_type(),
  size: () => mediaText.media_brand_photo_size(),
} as const;

interface PhotoUploadProps {
  readonly workspaceId: string;
  onUploaded(mediaId: string): void;
}

export function PhotoUpload({ workspaceId, onUploaded }: PhotoUploadProps) {
  const input = useRef<HTMLInputElement>(null);
  const aiId = useId();
  const [aiGenerated, setAiGenerated] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const upload = useUploadPhoto(workspaceId, onUploaded);
  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file === undefined) return;
    upload.reset();
    const problem = fileProblem(file);
    setRefused(problem === null ? null : REFUSALS[problem]());
    if (problem !== null) return;
    const dataBase64 = await toBase64(file);
    const filename = file.name === '' ? {} : { filename: file.name.slice(0, FILENAME_MAX) };
    upload.mutate({ ...filename, dataBase64, ...(aiGenerated ? { aiGenerated } : {}) });
  };
  const { failure } = upload;
  const error = refused ?? (failure !== null && 'code' in failure ? failure.text : null);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={input}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          aria-label={mediaText.media_brand_photo_upload()}
          hidden
          onChange={(event) => void pick(event)}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={upload.isPending}
          onClick={() => input.current?.click()}
        >
          {upload.isPending
            ? mediaText.media_brand_photo_uploading()
            : mediaText.media_brand_photo_upload()}
        </Button>
        <div className="flex items-center gap-2">
          <input
            id={aiId}
            type="checkbox"
            className="size-4"
            checked={aiGenerated}
            disabled={upload.isPending}
            onChange={(event) => setAiGenerated(event.currentTarget.checked)}
          />
          <label htmlFor={aiId} className="text-sm">
            {mediaText.media_brand_photo_ai()}
          </label>
        </div>
      </div>
      {error === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <Unconfirmed write={upload} />
    </div>
  );
}
