import { Button, toast } from '@kronaut/ui';
import { useEffect, useRef, useState } from 'react';
import { m } from '../../i18n/settings.ts';

const FILE_NAME = 'kronaut-recovery-codes.txt';

function download(text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = FILE_NAME;
  link.click();
  URL.revokeObjectURL(url);
}

async function copy(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast(m.factor_codes_copied());
  } catch {
    toast(m.factor_copy_failed(), 'destructive');
  }
}

interface RecoveryCodesProps {
  readonly codes: readonly string[];
  onDone(): void;
}

export function RecoveryCodes({ codes, onDone }: RecoveryCodesProps) {
  const [saved, setSaved] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  const text = `${codes.join('\n')}\n`;
  return (
    <div className="flex flex-col gap-4">
      <h2 ref={title} tabIndex={-1} className="font-medium text-lg outline-none">
        {m.factor_codes_title()}
      </h2>
      <p className="text-muted-foreground text-sm">{m.factor_codes_body()}</p>
      <ul className="grid select-all gap-x-6 gap-y-1 rounded-md border bg-muted px-3 py-2 font-mono text-sm sm:grid-cols-2">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => void copy(text)}>
          {m.factor_copy()}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => download(text)}>
          {m.factor_download()}
        </Button>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={saved}
          className="size-4 accent-primary"
          onChange={(event) => setSaved(event.currentTarget.checked)}
        />
        {m.factor_codes_saved()}
      </label>
      <Button type="button" className="self-start" disabled={!saved} onClick={onDone}>
        {m.factor_done()}
      </Button>
    </div>
  );
}
