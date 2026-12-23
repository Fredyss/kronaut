import { Button, Modal } from '@kronaut/ui';
import { useContext, useId } from 'react';
import type { Formats } from '../../base/locale/formats.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import type { Copy } from './copy.ts';
import { EntryActionsContext } from './entry/menu.tsx';
import { instantOf } from './move.ts';

interface CopyOfferProps {
  readonly copy: Copy;
  readonly formats: Formats;
  onClose(): void;
}

export function CopyOffer({ copy, formats, onClose }: CopyOfferProps) {
  const actions = useContext(EntryActionsContext);
  const titleId = useId();
  const bodyId = useId();
  const { at, tz } = copy.slot;
  const when = formats.stamp.format(new Date(instantOf({ scheduleLocal: at, scheduleTz: tz })));
  return (
    <Modal labelledBy={titleId} describedBy={bodyId} onCancel={onClose}>
      <div className="flex flex-col gap-4">
        <h2 id={titleId} className="font-medium text-lg">
          {calendarText.calendar_copy_title()}
        </h2>
        <p id={bodyId} className="text-muted-foreground text-sm">
          {calendarText.calendar_copy_body({ when })}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {calendarText.calendar_copy_cancel()}
          </Button>
          <Button
            type="button"
            onClick={() => {
              onClose();
              actions?.duplicate(copy.post, copy.slot);
            }}
          >
            {m.post_action_duplicate()}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
