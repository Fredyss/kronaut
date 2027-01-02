import { Button, cn } from '@kronaut/ui';
import { lazy, type ReactNode, type Ref, Suspense } from 'react';
import { m as composeText } from '../../../i18n/compose.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { docText } from '../../../records/posts/doc.ts';
import { loadEditor } from '../load.ts';
import type { PostEditorHandle } from './editor.tsx';
import { EditorFallback } from './items-section.tsx';
import type { ContentsState } from './use-contents.ts';

const PostEditor = lazy(loadEditor);
const SHORT_TEXT = 180;

function PostText({ text, children }: { readonly text: string; readonly children: ReactNode }) {
  return (
    <div
      className={cn(
        'relative font-medium [--editor-height:8.25rem]',
        text.length > SHORT_TEXT
          ? 'text-lg leading-normal tracking-tight md:text-xl'
          : 'text-[1.5625rem] leading-tight tracking-tight md:text-3xl md:leading-tight',
      )}
    >
      {children}
    </div>
  );
}

interface InheritedProps {
  readonly text: string;
  readonly channel: string;
  readonly pending: boolean;
  onCustomize(): void;
}

function Inherited({ text, channel, pending, onCustomize }: InheritedProps) {
  return (
    <div className="flex flex-col items-start gap-4">
      {text === '' ? null : (
        <PostText text={text}>
          <p className="line-clamp-6 whitespace-pre-wrap break-words text-muted-foreground">
            {text}
          </p>
        </PostText>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="wrap-anywhere h-auto min-h-9 max-w-full whitespace-normal py-1.5"
          disabled={pending}
          onClick={onCustomize}
        >
          {composeText.compose_customize({ channel })}
        </Button>
        <p className="text-muted-foreground">{composeText.compose_inherits()}</p>
      </div>
    </div>
  );
}

interface MainEditorProps {
  readonly ref: Ref<PostEditorHandle>;
  readonly id: string;
  readonly state: ContentsState;
  readonly channel: Channel | undefined;
  readonly pending: boolean;
  readonly onFocus: () => void;
}

export function MainEditor({ ref, id, state, channel, pending, onFocus }: MainEditorProps) {
  const text = docText(state.doc);
  if (!state.editing && channel !== undefined) {
    return (
      <Inherited
        text={text}
        channel={channel.displayName}
        pending={pending}
        onCustomize={() => state.customize(channel.id)}
      />
    );
  }
  return (
    <PostText text={text}>
      <Suspense fallback={<EditorFallback />}>
        {text === '' ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 text-muted-foreground"
          >
            {composeText.compose_text_placeholder()}
          </span>
        ) : null}
        <PostEditor
          key={state.active ?? ''}
          ref={ref}
          id={id}
          label={composeText.compose_text_label()}
          disabled={pending}
          initial={state.doc}
          revision={state.active === null ? state.revision : 0}
          onChange={state.setDoc}
          onFocus={onFocus}
        />
      </Suspense>
    </PostText>
  );
}
