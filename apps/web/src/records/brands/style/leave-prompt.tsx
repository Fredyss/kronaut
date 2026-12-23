import { Button, Modal } from '@kronaut/ui';
import { useBlocker } from '@tanstack/react-router';
import { useId } from 'react';
import { m as settingsText } from '../../../i18n/settings.ts';

export function LeavePrompt({ dirty }: { readonly dirty: boolean }) {
  const titleId = useId();
  const bodyId = useId();
  const blocker = useBlocker({
    shouldBlockFn: () => dirty,
    enableBeforeUnload: () => dirty,
    withResolver: true,
  });
  if (blocker.status !== 'blocked') return null;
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
