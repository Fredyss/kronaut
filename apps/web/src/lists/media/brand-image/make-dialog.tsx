import type { BrandImagesMakeResponse } from '@kronaut/sdk';
import { Button, Modal } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useId, useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { m } from '../../../base/locale/i18n.ts';
import { Icon } from '../../../base/ui/icon.tsx';
import { LoadState } from '../../../base/ui/load-state.tsx';
import { m as mediaText } from '../../../i18n/media.ts';
import { activeBrands, brandsQuery } from '../../../records/brands/queries.ts';
import { brandStylesQuery } from '../../../records/brands/style/styles.ts';
import { setupOf } from './draft.ts';
import { ImageForm } from './image-form.tsx';
import { noteQuery } from './writes.ts';

interface MakeDialogProps {
  readonly workspaceId: string;
  readonly basedOn: string | null;
  onMade(made: BrandImagesMakeResponse): void;
  onClose(): void;
}

function NoStyle() {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted-foreground text-sm">{mediaText.media_brand_none()}</p>
      <Button asChild size="sm" variant="outline">
        <Link to="/settings/brands">{mediaText.media_brand_none_link()}</Link>
      </Button>
    </div>
  );
}

function DialogBody({ workspaceId, basedOn, onMade, onClose }: MakeDialogProps) {
  const client = useApiClient();
  const brands = useQuery({
    ...brandsQuery(client, workspaceId),
    refetchOnMount: 'always',
  });
  const styles = useQuery(brandStylesQuery(client, workspaceId));
  const note = useQuery(noteQuery(client, workspaceId, basedOn));
  const [ready, setReady] = useState(false);
  const reads = [brands, styles];
  // Once the form is there, a later read that fails takes nothing away from it.
  if (!ready && reads.every((read) => read.isFetchedAfterMount && read.isSuccess)) setReady(true);
  const failed = note.isError || reads.some((read) => read.isFetchedAfterMount && read.isError);
  if (!ready || brands.data === undefined || styles.data === undefined || note.data === undefined) {
    return <LoadState failed={failed} />;
  }
  const { items, catalogue } = styles.data;
  const styled = activeBrands(brands.data).filter(({ id }) =>
    items.some((style) => style.brandId === id),
  );
  const usable = styled.flatMap(({ id }) => items.filter((style) => style.brandId === id));
  if (usable.length === 0) return <NoStyle />;
  return (
    <ImageForm
      workspaceId={workspaceId}
      brands={styled}
      catalogue={catalogue}
      note={note.data}
      setupOf={(draft) => setupOf(draft, usable, catalogue)}
      onMade={onMade}
      onCancel={onClose}
    />
  );
}

export function MakeDialog(props: MakeDialogProps) {
  const titleId = useId();
  return (
    <Modal labelledBy={titleId} wide onCancel={props.onClose}>
      <div className="flex flex-col gap-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="font-semibold text-xl tracking-tight">
              {mediaText.media_brand_make()}
            </h2>
            <p className="text-muted-foreground text-sm">{mediaText.media_brand_intro()}</p>
          </div>
          <Button variant="ghost" size="icon" aria-label={m.dialog_close()} onClick={props.onClose}>
            <Icon>
              <path d="M18 6 6 18M6 6l12 12" />
            </Icon>
          </Button>
        </div>
        <DialogBody {...props} />
      </div>
    </Modal>
  );
}
