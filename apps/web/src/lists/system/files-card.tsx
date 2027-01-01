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

export function FilesCard({ files: { look, damaged } }: { readonly files: StoredFiles }) {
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
    </SettingsCard>
  );
}
