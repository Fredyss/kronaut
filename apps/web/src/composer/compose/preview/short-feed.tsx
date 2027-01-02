import { Card, type CardProps, Text, Video } from './parts.tsx';
import { PhotoGrid } from './photo-grid.tsx';

export function ShortFeed({
  channel,
  text,
  images,
  video,
  poster = null,
  videoNote = null,
}: CardProps) {
  return (
    <Card channel={channel}>
      <Text text={text} />
      <div className="mx-4 overflow-hidden rounded-lg empty:hidden">
        <Video video={video} poster={poster} videoNote={videoNote} className="max-h-96" />
        <PhotoGrid images={images} />
      </div>
    </Card>
  );
}
