import {
  APPROVAL_UNBOUND,
  type Binding,
} from '../../policy/approval-policy/scheduling-permission/bindings.ts';
import type { DestinationUpdate } from '../publish/transition.ts';

export function bindingColumns(binding: Binding | undefined): DestinationUpdate {
  if (binding === undefined) return APPROVAL_UNBOUND;
  const { slot } = binding;
  return {
    approval_request_id: binding.requestId,
    approval_schedule_bound: slot !== null,
    approved_scheduled_local: slot?.shownLocal ?? null,
    approved_scheduled_tz: slot?.shownTz ?? null,
    approved_tolerance_min: slot?.toleranceMin ?? null,
  };
}
