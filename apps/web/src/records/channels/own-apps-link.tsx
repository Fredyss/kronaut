import { Link } from '@tanstack/react-router';
import { m } from '../../base/locale/i18n.ts';

export function OwnAppsLink() {
  return (
    <Link to="/settings/workspace-apps" className="text-sm underline underline-offset-4">
      {m.channels_chat_own_apps()}
    </Link>
  );
}
