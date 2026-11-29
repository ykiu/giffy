import { ImagePlus, TriangleAlert, X } from 'lucide-react';
import { MAX_FRAMES } from '../core/settings.ts';
import { AddImages } from './AddImages.tsx';
import type { Frame } from './giffyState.ts';

interface Props {
  frames: Frame[];
  skipped: number;
  onFiles: (files: File[]) => void;
  onRemove: (frame: Frame) => void;
}

export function Thumbnails({ frames, skipped, onFiles, onRemove }: Props) {
  return (
    <div className="flex items-center gap-2">
      <ul className="flex min-w-0 flex-1 gap-2 overflow-x-auto" aria-label="Images">
        {frames.map((frame) => (
          <li key={frame.id} className="relative size-16 shrink-0 border-2 border-black">
            <img src={frame.thumbnailUrl} alt={frame.name} className="size-full object-cover" />
            <button
              type="button"
              aria-label={`Remove ${frame.name}`}
              data-inverted
              className="absolute top-0 right-0 flex size-6 items-center justify-center bg-black text-white"
              onClick={() => onRemove(frame)}
            >
              <X size={16} aria-hidden />
            </button>
          </li>
        ))}
        {frames.length < MAX_FRAMES && (
          <li className="shrink-0">
            <AddImages onFiles={onFiles} className="flex size-16 items-center justify-center border-2 border-black">
              <ImagePlus size={24} aria-hidden />
            </AddImages>
          </li>
        )}
      </ul>
      <div className="flex shrink-0 flex-col items-end">
        {skipped > 0 && (
          <span className="flex items-center gap-1" role="alert" aria-label={`${skipped} images skipped`}>
            <TriangleAlert size={16} aria-hidden />
            {skipped}
          </span>
        )}
        <span aria-label="Image count">
          {frames.length}/{MAX_FRAMES}
        </span>
      </div>
    </div>
  );
}
