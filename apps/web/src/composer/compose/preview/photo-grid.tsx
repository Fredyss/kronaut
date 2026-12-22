import { More, type PreviewImage, Thumb } from './parts.tsx';

const GRID_MAX = 4;

export function PhotoGrid({ images }: { readonly images: readonly PreviewImage[] }) {
  const [only] = images;
  if (only === undefined) return null;
  if (images.length === 1) return <Thumb image={only} index={0} className="max-h-96 w-full" />;
  const shown = images.slice(0, GRID_MAX);
  return (
    <div className="grid grid-cols-2 gap-1">
      {shown.map((image, index) => (
        <div key={image.id} className="relative aspect-square overflow-hidden">
          <Thumb image={image} index={index} className="size-full" />
          {index === shown.length - 1 ? <More count={images.length - shown.length} /> : null}
        </div>
      ))}
    </div>
  );
}
