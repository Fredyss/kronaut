import { Button } from '@kronaut/ui';
import { m } from '../../i18n/review.ts';

interface RetryableProps {
  readonly text: string;
  onRetry(): void;
}

export function Retryable({ text, onRetry }: RetryableProps) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2">
      <p className="text-destructive text-sm">{text}</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        {m.review_retry()}
      </Button>
    </div>
  );
}
