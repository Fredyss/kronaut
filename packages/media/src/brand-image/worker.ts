import { parentPort, workerData } from 'node:worker_threads';
import sharp from 'sharp';
import { drawPage, PhotoError, PhotoLateError, samplePhoto } from './draw.ts';
import { HEADING_FONTS, TEXT_FONTS } from './fonts.ts';
import { layoutById } from './layouts/index.ts';
import { FORMATS, LayoutError, type LogoSide, type LogoSize, pageFor } from './page.ts';
import type { BrandImageJob, BrandImageReply } from './protocol.ts';
import { headingFace, textFace } from './shape.ts';

function facesFor({ look }: BrandImageJob) {
  const heading = HEADING_FONTS.find((font) => font.id === look.headingFont);
  const text = TEXT_FONTS.find((font) => font.id === look.textFont);
  if (heading === undefined || text === undefined) throw new Error('unknown font');
  return {
    heading: headingFace(heading),
    text: textFace(text.regular),
    strong: textFace(text.strong),
  };
}

async function logoSizes(job: BrandImageJob): Promise<Partial<Record<LogoSide, LogoSize>>> {
  const sizes: Partial<Record<LogoSide, LogoSize>> = {};
  for (const side of ['onLight', 'onDark'] as const) {
    const bytes = job.look.logos[side];
    if (bytes === undefined) continue;
    const { width, height } = await sharp(bytes).metadata();
    sizes[side] = { width, height };
  }
  return sizes;
}

async function run(job: BrandImageJob): Promise<BrandImageReply> {
  const layout = layoutById(job.layout);
  if (layout === undefined) throw new Error('unknown layout');
  try {
    const logos = await logoSizes(job);
    const sample =
      layout.fullPhoto === true && job.photo !== null
        ? await samplePhoto(job.photo, {
            ...FORMATS[job.format],
            background: job.look.colours[job.background],
          })
        : null;
    const page = pageFor({
      ...job,
      colours: job.look.colours,
      faces: facesFor(job),
      logos,
      hasPhoto: job.photo !== null,
      sample,
    });
    layout.draw(page);
    const bytes = await drawPage({
      width: page.width,
      height: page.height,
      background: page.paint.background,
      placeholder: job.look.colours,
      ops: page.ops,
      photo: job.photo,
      logos: job.look.logos,
    });
    return { ok: true, bytes: new Uint8Array(bytes), width: page.width, height: page.height };
  } catch (error) {
    if (error instanceof LayoutError) return { ok: false, problem: error.problem };
    if (error instanceof PhotoError) return { ok: false, problem: { kind: 'photo_unreadable' } };
    if (error instanceof PhotoLateError) return { ok: false, problem: 'late' };
    throw error;
  }
}

if (parentPort === null) throw new Error('the brand image worker must run in a worker thread');
const reply = await run(workerData as BrandImageJob);
parentPort.postMessage(reply, reply.ok ? [reply.bytes.buffer] : []);
