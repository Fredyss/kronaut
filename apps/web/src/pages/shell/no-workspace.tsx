import { buttonVariants } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import { m } from '../../base/locale/i18n.ts';

export function NoWorkspace() {
  return (
    <div className="m-auto flex max-w-md flex-col items-center gap-4 p-6 text-center">
      <h1 className="font-semibold text-xl">{m.no_workspace_title()}</h1>
      <p className="text-muted-foreground text-sm">{m.no_workspace_body()}</p>
      <Link to="/settings/account" className={buttonVariants({ variant: 'outline' })}>
        {m.no_workspace_account()}
      </Link>
    </div>
  );
}
