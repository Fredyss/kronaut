import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { meQuery } from '../../base/api/me.ts';
import { browserLanguage, browserTimeZone, firstDayOfWeek } from '../../base/locale/browser.ts';
import { useLocale } from '../../base/locale/context.ts';
import { useFormats } from '../../base/locale/formats.ts';
import { OnboardingChecklist } from '../../records/onboarding/checklist.tsx';
import { CalendarBody } from './body.tsx';
import { ChannelPanel, ChannelStrip, useChannelPanel } from './channels.tsx';
import { currentInstant, parseDate, today, visibleRange } from './time.ts';
import { CalendarToolbar } from './toolbar.tsx';

const route = getRouteApi('/app/');

export function CalendarPage() {
  const client = useApiClient();
  const { locale } = useLocale();
  const search = route.useSearch();
  const me = useQuery(meQuery(client)).data;
  const workspace = me?.workspaces[0];
  const [timeZone] = useState(browserTimeZone);
  const formats = useFormats(locale, timeZone);
  const panel = useChannelPanel();
  const view = search.view ?? 'week';
  const now = today(timeZone);
  const current = parseDate(search.date) ?? now;
  const firstDay = firstDayOfWeek(locale, browserLanguage());
  const filter = { tag: search.tag, brand: search.brand, group: search.group };
  const range = visibleRange(view === 'list' ? 'week' : view, current, firstDay, timeZone);
  return (
    <div className="flex w-full flex-1 flex-col">
      {workspace === undefined || me === undefined ? null : (
        <OnboardingChecklist workspaceId={workspace.id} userId={me.user.id} role={workspace.role} />
      )}
      <CalendarToolbar
        view={view}
        current={current}
        range={range}
        formats={formats}
        workspaceId={workspace?.id}
        role={workspace?.role}
        filter={filter}
      >
        {workspace === undefined ? null : <ChannelStrip workspaceId={workspace.id} panel={panel} />}
      </CalendarToolbar>
      {workspace === undefined ? null : (
        <div className="flex flex-1 flex-col md:flex-row">
          {panel.expanded ? <ChannelPanel workspaceId={workspace.id} panel={panel} /> : null}
          <section className="flex min-w-0 flex-1 flex-col">
            <CalendarBody
              workspaceId={workspace.id}
              role={workspace.role}
              view={view}
              range={range}
              current={current}
              now={now.toString()}
              clock={currentInstant()}
              formats={formats}
              filter={filter}
            />
          </section>
        </div>
      )}
    </div>
  );
}
