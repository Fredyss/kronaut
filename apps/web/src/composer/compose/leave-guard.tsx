import { Button } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useBlocker, useNavigate } from '@tanstack/react-router';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { m } from '../../base/locale/i18n.ts';
import type { KeptPost } from './submit/submit-error.ts';

const BROWSER_STEPS: ReadonlySet<string | undefined> = new Set(['BACK', 'FORWARD', 'GO']);

// The router undoes a blocked step of the browser with another one, and takes the next step it hears of for that one.
function stepUndone(): Promise<void> {
  return new Promise((resolve) => {
    window.addEventListener('popstate', () => resolve(), { once: true });
  });
}

function rememberFocus(): () => void {
  const element = document.activeElement;
  const selection = document.getSelection();
  const range = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
  return () => {
    if (!(element instanceof HTMLElement) || !element.isConnected) return;
    element.focus();
    if (range === null || !element.contains(range.commonAncestorContainer)) return;
    selection?.removeAllRanges();
    selection?.addRange(range);
  };
}

function wordsOf(kept: KeptPost | null) {
  return kept === null
    ? {
        title: m.post_discard_title(),
        body: m.post_discard_body(),
        confirm: m.post_discard_confirm(),
      }
    : {
        title: m.post_leave_title(),
        body: m.post_leave_body(),
        confirm: m.post_leave_confirm(),
      };
}

type Guard = ReturnType<typeof useLeaveGuard>;

function Question({ guard: { kept, keep: onKeep, leave, open } }: { readonly guard: Guard }) {
  const words = wordsOf(kept);
  const postId = kept?.postId ?? null;
  const titleId = useId();
  const bodyId = useId();
  const keep = useRef<HTMLButtonElement>(null);
  const restore = useRef(() => {});
  useLayoutEffect(() => {
    restore.current = rememberFocus();
  }, []);
  // A passive cleanup: a layout one runs while the form is still inert, and focus() does nothing.
  useEffect(() => {
    keep.current?.focus();
    return () => restore.current();
  }, []);
  return (
    <div className="absolute inset-0 z-10 flex items-start justify-center bg-background/90 pt-16">
      <div
        role="alertdialog"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className="flex w-full max-w-sm flex-col gap-4 rounded-xl border bg-card p-5 shadow-lg"
      >
        <h3 id={titleId} className="font-medium text-lg">
          {words.title}
        </h3>
        <p id={bodyId} className="text-muted-foreground text-sm">
          {words.body}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button ref={keep} type="button" variant="ghost" onClick={onKeep}>
            {m.post_discard_keep()}
          </Button>
          {postId === null ? null : (
            <Button type="button" variant="outline" onClick={() => void open(postId)}>
              {m.post_leave_open()}
            </Button>
          )}
          <Button type="button" variant="destructive" onClick={leave}>
            {words.confirm}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function LeaveQuestion({ guard }: { readonly guard: Guard }) {
  return guard.prompt ? <Question guard={guard} /> : null;
}

export interface Guarded {
  onDirtyChange(dirty: boolean): void;
  onPendingChange(pending: boolean): void;
  onKept(kept: KeptPost | null): void;
}

export function useLeaveGuard(onClose: () => void) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [kept, setKept] = useState<KeptPost | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const guarded = useRef({ dirty: false, saving: false, leaving: false });
  guarded.current.dirty = dirty;
  guarded.current.saving = saving;
  const blocks = () =>
    (guarded.current.dirty || guarded.current.saving) && !guarded.current.leaving;
  const blocker = useBlocker({
    shouldBlockFn: blocks,
    enableBeforeUnload: blocks,
    withResolver: true,
  });
  const blocked = blocker.status === 'blocked';
  const { reset, next } = blocker;
  // The session has ended, and nothing would lead to the sign-in page again.
  const isEnded = next?.pathname === '/login';
  useEffect(() => {
    if (saving && !isEnded) reset?.();
  }, [saving, isEnded, reset]);
  const prompt = asking || (blocked && !saving);
  // A request without an answer may have arrived since, and the page below the dialog was read before.
  const readAnew = () => {
    if (kept !== null) void queryClient.invalidateQueries({ queryKey: ['posts'] });
  };
  const leave = () => {
    if (guarded.current.leaving) return;
    guarded.current.leaving = true;
    setAsking(false);
    readAnew();
    if (blocker.status === 'blocked') blocker.proceed();
    else onClose();
  };
  const open = async (postId: string) => {
    if (guarded.current.leaving) return;
    guarded.current.leaving = true;
    const undone = BROWSER_STEPS.has(blocker.action) ? stepUndone() : undefined;
    keep();
    await undone;
    readAnew();
    void navigate({ to: '/posts/$postId', params: { postId } });
  };
  const keep = () => {
    setAsking(false);
    blocker.reset?.();
  };
  const close = () => {
    if (saving) return;
    if (prompt) keep();
    else if (dirty) setAsking(true);
    else leave();
  };
  const form: Guarded = { onDirtyChange: setDirty, onPendingChange: setSaving, onKept: setKept };
  return { form, prompt, kept, leave, open, keep, close };
}
