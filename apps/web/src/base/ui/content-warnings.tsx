import type { PostsApprovalRequestsResponse } from '@kronaut/sdk';
import { m } from '../locale/i18n.ts';

type RequestWarnings = NonNullable<PostsApprovalRequestsResponse['items'][number]['warnings']>;
type Link = RequestWarnings['links'][number];
type Reason = Link['reasons'][number];

interface ContentWarningsProps {
  readonly warnings: RequestWarnings & { readonly settings?: boolean };
}

const REASON_TEXT: Readonly<Record<Reason, (input: { host: string }) => string>> = {
  credentials: (input) => m.warning_link_credentials(input),
  ip_address: (input) => m.warning_link_ip(input),
  lookalike: (input) => m.warning_link_lookalike(input),
  encoded: (input) => m.warning_link_encoded(input),
  masked: (input) => m.warning_link_masked(input),
  malformed: (input) => m.warning_link_malformed(input),
};

function hostLabel({ host, typed }: Link): string {
  return typed === null ? host : `${typed} (${host})`;
}

function problemsOf({ warnings }: ContentWarningsProps): string[] {
  return [
    ...(warnings.complete ? [] : [m.warning_incomplete()]),
    ...(warnings.hiddenCharacters === 0
      ? []
      : [m.warning_hidden({ count: warnings.hiddenCharacters })]),
    ...(warnings.hiddenText === null ? [] : [m.warning_hidden_text({ text: warnings.hiddenText })]),
    ...(warnings.textDirection ? [m.warning_direction()] : []),
    ...warnings.links.flatMap((link) =>
      link.reasons.map((reason) => REASON_TEXT[reason]({ host: hostLabel(link) })),
    ),
    ...(warnings.settings === true ? [m.warning_settings()] : []),
  ];
}

export function ContentWarnings({ warnings }: ContentWarningsProps) {
  const problems = problemsOf({ warnings });
  return (
    <>
      {problems.length === 0 ? null : (
        <div role="note" className="rounded-md border border-amber-500 px-3 py-2 text-sm">
          <p className="font-medium">{m.warning_title()}</p>
          <ul className="list-disc break-words pl-5">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      )}
      {warnings.links.length === 0 ? null : (
        <p className="break-words text-muted-foreground text-sm">
          {m.warning_links()} <bdi>{warnings.links.map(hostLabel).join(', ')}</bdi>
        </p>
      )}
    </>
  );
}
