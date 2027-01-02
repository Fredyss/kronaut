import { cn, SettingsCard } from '@kronaut/ui';
import { useFormat } from '../../base/locale/format.ts';
import { m as systemText } from '../../i18n/system.ts';
import type { SystemStatus } from './status.ts';
import { Muted, StatusRow } from './status-badge.tsx';

type StoredFiles = SystemStatus['storedFiles'];
type DamagedFiles = StoredFiles['damaged'][number];

const TEXTS = {
  original: { name: systemText.system_files_original, fix: systemText.system_files_original_fix },
  thumbnail: {
    name: systemText.system_files_thumbnail,
    fix: systemText.system_files_thumbnail_fix,
  },
  logo: { name: systemText.system_files_logo, fix: systemText.system_files_logo_fix },
} as const satisfies Record<DamagedFiles['kind'], unknown>;

function DamagedRow({ damaged }: { readonly damaged: DamagedFiles }) {
  const when = useFormat(null);
  const { kind, files, workspaces, since } = damaged;
  const { name, fix } = TEXTS[kind];
  return (
    <StatusRow
      title={name()}
      badges={[{ tone: 'bad', text: systemText.system_files_damaged({ count: files }) }]}
    >
      <Muted>{systemText.system_files_found({ count: workspaces, when: when(since) })}</Muted>
      <Muted>{fix()}</Muted>
    </StatusRow>
  );
}

const LOOKS = {
  never: systemText.system_files_never,
  running: systemText.system_files_running,
  failed: systemText.system_files_failed,
  ok: systemText.system_files_good,
} as const satisfies Record<StoredFiles['look'], unknown>;

const WAITS = {
  closed_workspace: systemText.system_files_waits_closed_workspace,
  missing_file: systemText.system_files_waits_missing_file,
  temporary_file: systemText.system_files_waits_temporary_file,
  unread_workspace: systemText.system_files_waits_unread_workspace,
} as const satisfies Record<NonNullable<StoredFiles['waitsFor']>, unknown>;

function Encryption({ files: { mediaKey, encrypted, waitsFor } }: { readonly files: StoredFiles }) {
  if (mediaKey === null) return null;
  const text = encrypted ? systemText.system_files_encrypted : systemText.system_files_encrypting;
  return (
    <div className="space-y-1 px-6 py-4 text-sm">
      <Muted>{text({ version: mediaKey })}</Muted>
      {waitsFor === null ? null : <Muted>{WAITS[waitsFor]()}</Muted>}
      <Muted>{systemText.system_files_key_copy()}</Muted>
    </div>
  );
}

export function FilesCard({ files }: { readonly files: StoredFiles }) {
  const { look, damaged } = files;
  return (
    <SettingsCard title={systemText.system_files_title()}>
      {look === 'ok' && damaged.length > 0 ? null : (
        <p
          className={cn(
            'px-6 py-4 text-sm',
            look === 'failed' ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {LOOKS[look]()}
        </p>
      )}
      {damaged.map((one) => (
        <DamagedRow key={one.kind} damaged={one} />
      ))}
      <Encryption files={files} />
    </SettingsCard>
  );
}
