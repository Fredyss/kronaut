import { toast } from '@kronaut/ui';
import type { ReactNode } from 'react';
import { m as settingsText } from '../../../i18n/settings.ts';

async function writeToClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast(settingsText.system_guide_copied());
  } catch {
    toast(settingsText.system_guide_copy_failed(), 'destructive');
  }
}

export function CopyButton({
  text,
  label,
}: {
  readonly text: string;
  readonly label: string;
}): ReactNode {
  return (
    <button
      type="button"
      className="self-start text-foreground underline underline-offset-4"
      onClick={() => void writeToClipboard(text)}
    >
      {label}
    </button>
  );
}
