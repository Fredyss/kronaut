import { Card, type CardProps, Text, Video } from './parts.tsx';
import { PhotoGrid } from './photo-grid.tsx';

export function Chat({ channel, text, images, video, poster = null, videoNote = null }: CardProps) {
  return (
    <Card channel={channel}>
      <div className="mx-4 flex flex-col gap-2.5 overflow-hidden rounded-lg rounded-bl-sm bg-secondary pb-3 empty:hidden">
        <Video video={video} poster={poster} videoNote={videoNote} className="max-h-96" />
        <PhotoGrid images={images} />
        <Text text={text} />
      </div>
    </Card>
  );
}
