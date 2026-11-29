import { Share2, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { shareGif } from '../platform/share.ts';

export function ShareButton({ gif }: { gif: Blob | null }) {
  const [failed, setFailed] = useState(false);

  async function share(blob: Blob) {
    setFailed(false);
    try {
      await shareGif(blob);
    } catch {
      setFailed(true);
    }
  }

  return (
    <button
      type="button"
      aria-label="Share"
      data-inverted
      disabled={gif === null}
      className="flex h-12 w-full items-center justify-center gap-2 bg-black text-white disabled:bg-white disabled:text-black disabled:outline-2 disabled:-outline-offset-2 disabled:outline-black"
      onClick={() => gif !== null && void share(gif)}
    >
      {failed ? <TriangleAlert size={24} aria-hidden /> : <Share2 size={24} aria-hidden />}
    </button>
  );
}
