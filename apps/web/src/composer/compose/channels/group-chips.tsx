import { m as composeText } from '../../../i18n/compose.ts';
import type { Group } from '../../../records/groups/queries.ts';

interface GroupChipsProps {
  readonly groups: readonly Group[] | undefined;
  readonly usable: ReadonlySet<string>;
  readonly selected: ReadonlySet<string>;
  readonly disabled: boolean;
  onPick(group: Group, ids: readonly string[]): void;
}

export function GroupChips({ groups, usable, selected, disabled, onPick }: GroupChipsProps) {
  if (groups === undefined || groups.length === 0) return null;
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{composeText.compose_groups()}</legend>
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden="true" className="text-muted-foreground text-xs">
          {composeText.compose_groups()}
        </span>
        {groups.map((group) => {
          const ids = group.channelIds.filter((id) => usable.has(id) && !selected.has(id));
          return (
            <button
              key={group.id}
              type="button"
              className="h-7 max-w-full truncate rounded-full bg-secondary px-3 font-medium text-xs hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 disabled:hover:bg-secondary"
              disabled={disabled || ids.length === 0}
              aria-label={composeText.compose_group_add_of({ name: group.name })}
              onClick={() => onPick(group, ids)}
            >
              {group.name}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
