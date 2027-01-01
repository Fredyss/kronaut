import { useBytesFormat } from '../../base/locale/bytes-format.ts';
import { useNumberFormat } from '../../base/locale/format.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';
import type { Amount } from './clearing.ts';

export function useShownAmount() {
  const number = useNumberFormat();
  const size = useBytesFormat();
  return ({ count, bytes }: Amount) => ({ count, shown: number(count), size: size(bytes) });
}

export function useAmount(): (amount: Amount) => string {
  const shown = useShownAmount();
  return (amount) =>
    amount.count === 0
      ? workspaceText.storage_amount_none()
      : workspaceText.storage_amount(shown(amount));
}
