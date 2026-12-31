import { Button } from '@kronaut/ui';
import { lazy, type RefObject, Suspense, useId, useRef, useState } from 'react';
import { useLocale } from '../../../base/locale/context.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { channelHint } from '../channels/channel-picker.tsx';
import type { GroupPreset } from '../channels/group-preset.ts';
import { StarterNote } from '../channels/starter-note.tsx';
import { loadTextLimits } from '../load.ts';
import { MediaSection } from '../media/media-section.tsx';
import { type ContentTab, ContentTabs, tabId } from './content-tabs.tsx';
import { CopyNote } from './copies/copy-note.tsx';
import { DiscordSettings } from './discord-settings.tsx';
import type { PostEditorHandle } from './editor.tsx';
import { ItemActions, ItemsSection, MainOnlyNotes } from './items-section.tsx';
import { MainEditor } from './main-editor.tsx';
import { PinterestSettings } from './pinterest-settings.tsx';
import { SavedTextMenu } from './saved-text-menu.tsx';
import { SignatureToggle } from './signature-toggle.tsx';
import { coverChannels, limitTargets } from './targets.ts';
import type { LimitTarget } from './text-limits.tsx';
import type { ContentsState } from './use-contents.ts';
import { YoutubeSettings } from './youtube/settings.tsx';

const TextLimits = lazy(loadTextLimits);

interface ContentSectionProps {
  readonly workspaceId: string;
  readonly state: ContentsState;
  readonly preset: GroupPreset;
  readonly flagged: readonly string[];
  readonly pending: boolean;
  readonly limitsId: string;
  readonly onIssuesChange: (flagged: readonly string[]) => void;
}

function tabsFor(state: ContentsState, flagged: readonly string[]): ContentTab[] {
  const customized = (channel: Channel) => state.contents.customized.has(channel.id);
  const all: ContentTab = {
    key: null,
    label: composeText.compose_tab_all(),
    provider: null,
    customized: false,
    problems: state.tabs.some((channel) => !customized(channel) && flagged.includes(channel.id)),
  };
  return [
    all,
    ...state.tabs.map((channel) => ({
      key: channel.id,
      label: channel.displayName,
      provider: channel.provider,
      customized: customized(channel),
      problems: flagged.includes(channel.id),
    })),
  ];
}

function checkNote(tabs: readonly ContentTab[], active: string | null, locale: string) {
  const labels = tabs.filter((tab) => tab.problems && tab.key !== active).map((tab) => tab.label);
  if (labels.length === 0) return null;
  const channels = new Intl.ListFormat(locale, { type: 'conjunction' }).format(labels);
  return composeText.compose_check_content({ channels });
}

function Extras({
  workspaceId,
  state,
  onPick,
  onReset,
  pending,
}: {
  readonly workspaceId: string;
  readonly state: ContentsState;
  readonly onPick: ((text: string) => void) | null;
  readonly onReset: (() => void) | undefined;
  readonly pending: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 empty:hidden">
      <ItemActions state={state} pending={pending} />
      {onPick === null ? null : (
        <SavedTextMenu workspaceId={workspaceId} disabled={pending} onPick={onPick} />
      )}
      {onReset === undefined ? null : (
        <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={onReset}>
          {composeText.compose_use_default()}
        </Button>
      )}
    </div>
  );
}

interface MediaProps extends Pick<ContentSectionProps, 'workspaceId' | 'state' | 'pending'> {
  readonly targets: readonly LimitTarget[];
}

function Media({ workspaceId, state, targets, pending }: MediaProps) {
  const fileId = useId();
  if (!state.editing) return null;
  return (
    <MediaSection
      workspaceId={workspaceId}
      fileId={fileId}
      media={state.media}
      coverChannels={coverChannels(state, targets)}
      pending={pending}
    />
  );
}

export function ContentSection(props: ContentSectionProps) {
  const { workspaceId, state, preset, flagged, pending, limitsId, onIssuesChange } = props;
  const [editor, setEditor] = useState<PostEditorHandle | null>(null);
  const focused = useRef<RefObject<PostEditorHandle | null> | null>(null);
  const pick = (text: string) => (focused.current?.current ?? editor)?.insertText(text);
  const idPrefix = useId();
  const editorId = useId();
  const panelId = `${idPrefix}-panel`;
  const showTabs = state.tabs.length > 0;
  const { active, editing } = state;
  const { locale } = useLocale();
  const channel = state.tabs.find((candidate) => candidate.id === active);
  const tabs = tabsFor(state, flagged);
  const reason =
    channel === undefined ? null : channelHint(channel, state.choiceOf(channel), locale);
  const targets = limitTargets(state);
  const focusText = () => {
    const text = document.getElementById(editorId);
    (text ?? document.getElementById(tabId(idPrefix, active)))?.focus();
  };
  return (
    <div className="flex flex-col gap-5">
      <StarterNote preset={preset} onAnswered={focusText} pending={pending} />
      {showTabs ? (
        <ContentTabs
          tabs={tabs}
          active={active}
          idPrefix={idPrefix}
          panelId={panelId}
          onSelect={state.select}
        />
      ) : null}
      <div
        id={panelId}
        {...(showTabs ? { role: 'tabpanel', 'aria-labelledby': tabId(idPrefix, active) } : {})}
        className="flex flex-col gap-6"
      >
        <div className="flex flex-col gap-3">
          <MainEditor
            ref={setEditor}
            id={editorId}
            state={state}
            channel={channel}
            pending={pending}
            onFocus={() => {
              focused.current = null;
            }}
          />
          <CopyNote state={state} />
          <SignatureToggle state={state} channel={channel} pending={pending} />
        </div>
        <Media workspaceId={workspaceId} state={state} targets={targets} pending={pending} />
        <Suspense fallback={null}>
          <TextLimits
            targets={targets}
            issuesId={limitsId}
            note={checkNote(tabs, active, locale)}
            onIssuesChange={onIssuesChange}
          />
        </Suspense>
        {reason === null ? null : <p className="text-destructive text-sm">{reason}</p>}
        <MainOnlyNotes state={state} />
        <YoutubeSettings state={state} channel={channel} pending={pending} />
        <DiscordSettings state={state} channel={channel} pending={pending} />
        <PinterestSettings state={state} channel={channel} pending={pending} />
        {editing ? (
          <>
            <ItemsSection
              state={state}
              targets={targets}
              pending={pending}
              onEditorFocus={(handle) => {
                focused.current = handle;
              }}
            />
            <Extras
              workspaceId={workspaceId}
              state={state}
              onPick={editor === null ? null : pick}
              pending={pending}
              onReset={channel === undefined ? undefined : () => state.reset(channel.id)}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}
