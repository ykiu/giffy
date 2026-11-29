import { ImagePlus, TriangleAlert } from 'lucide-react';
import { AddImages } from './AddImages.tsx';
import type { Preview as PreviewState } from './giffyState.ts';

interface Props {
  preview: PreviewState;
  onFiles: (files: File[]) => void;
}

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const frame = 'flex aspect-square w-full items-center justify-center border-2 border-black';

export function Preview({ preview, onFiles }: Props) {
  switch (preview.status) {
    case 'empty':
      return (
        <AddImages onFiles={onFiles} className={`${frame} bg-black text-white`}>
          <ImagePlus size={48} aria-hidden />
        </AddImages>
      );
    case 'encoding':
      return <div className={frame} role="status" aria-label="Encoding" />;
    case 'error':
      return (
        <div className={frame} role="alert" aria-label="Could not create the GIF">
          <TriangleAlert size={48} aria-hidden />
        </div>
      );
    case 'ready':
      return (
        <div className="relative">
          <div className={frame}>
            <img src={preview.url} alt="Preview" className="size-full object-contain" />
          </div>
          <span className="absolute right-0 bottom-0 bg-black px-2 text-white" aria-label="File size">
            {formatBytes(preview.gif.size)}
          </span>
        </div>
      );
  }
}
