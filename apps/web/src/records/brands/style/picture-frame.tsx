import { cn } from '@kronaut/ui';
import type { ReactNode } from 'react';
import type { Picture } from './preview.ts';

interface PictureFrameProps {
  readonly picture: Picture | null;
  readonly alt: string;
  readonly pending: boolean;
  readonly stale: boolean;
  readonly children?: ReactNode;
}

export function PictureFrame({ picture, alt, pending, stale, children }: PictureFrameProps) {
  return (
    <div
      aria-busy={pending}
      className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl bg-muted p-4"
    >
      {picture === null ? (
        <div className="max-w-xs text-center text-muted-foreground text-sm">{children}</div>
      ) : (
        <img
          src={`data:image/jpeg;base64,${picture.dataBase64}`}
          width={picture.width}
          height={picture.height}
          alt={alt}
          className={cn(
            'h-auto max-h-[28rem] w-auto max-w-full rounded-md shadow-sm transition-opacity',
            (pending || stale) && 'opacity-60',
          )}
        />
      )}
    </div>
  );
}
