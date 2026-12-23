import { Button, Modal } from '@kronaut/ui';
import { useBlocker } from '@tanstack/react-router';
import { useEffect, useId } from 'react';
import { m as settingsText } from '../../../i18n/settings.ts';

interface LeavePromptProps {
  readonly dirty: boolean;
  readonly saving: boolean;
}

// Signed out, nothing can be saved any more, so the way to the sign-in page stays open. A leave
// during a save waits for its answer: a success goes on, a failure asks.
export function LeavePrompt({ dirty, saving }: LeavePromptProps) {
  const titleId = useId();
  const bodyId = useId();
  const blocker = useBlocker({
    shouldBlockFn: ({ next }) => dirty && next.pathname !== '/login',
    enableBeforeUnload: () => dirty,
    withResolver: true,
  });
  const { status, proceed } = blocker;
  const settled = !dirty && !saving;
  useEffect(() => {
    if (status === 'blocked' && settled) proceed();
  }, [status, settled, proceed]);
  if (blocker.status !== 'blocked' || settled || saving) return null;
  return (
    <Modal labelledBy={titleId} describedBy={bodyId} onCancel={blocker.reset}>
      <div className="flex flex-col gap-4">
        <h3 id={titleId} className="font-medium text-lg">
          {settingsText.settings_style_leave_title()}
        </h3>
        <p id={bodyId} className="text-muted-foreground text-sm">
          {settingsText.settings_style_leave_body()}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" onClick={blocker.reset}>
            {settingsText.settings_style_leave_keep()}
          </Button>
          <Button type="button" variant="destructive" onClick={blocker.proceed}>
            {settingsText.settings_style_leave_confirm()}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
