import type { ComponentProps } from 'react';
import { Unconfirmed } from '../../base/ui/unconfirmed.tsx';
import { m as settingsText } from '../../i18n/settings.ts';

type Write = ComponentProps<typeof Unconfirmed>['write'] & { readonly isSuccess: boolean };

// A toast sits outside the open dialog, where the browser makes everything inert.
export function SaveNote({ write }: { readonly write: Write }) {
  const { failure } = write;
  return (
    <>
      <p role="status" className="text-muted-foreground text-xs empty:hidden">
        {write.isSuccess ? settingsText.settings_group_preset_saved() : null}
      </p>
      {failure !== null && failure.class !== 'reauth' && failure.class !== 'ambiguous' ? (
        <p role="alert" className="text-destructive text-sm">
          {failure.text}
        </p>
      ) : null}
      <Unconfirmed write={write} />
    </>
  );
}
