export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled';

const FILE_NAME = 'giffy.gif';

function download(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * Hands the GIF to the system share sheet (save, send to other apps).
 * Browsers that cannot share files get a plain download instead.
 * A share that fails for any other reason throws; it is never silently turned into a download.
 */
export async function shareGif(gif: Blob): Promise<ShareOutcome> {
  const file = new File([gif], FILE_NAME, { type: 'image/gif' });
  if (typeof navigator.canShare !== 'function' || !navigator.canShare({ files: [file] })) {
    download(file);
    return 'downloaded';
  }
  try {
    await navigator.share({ files: [file] });
    return 'shared';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    throw error;
  }
}
