import { Controls } from './Controls.tsx';
import { Preview } from './Preview.tsx';
import { ShareButton } from './ShareButton.tsx';
import { Thumbnails } from './Thumbnails.tsx';
import { useGiffy } from './useGiffy.ts';

export function App() {
  const { state, settings, addFiles, removeFrame, changeSetting } = useGiffy();
  const gif = state.preview.status === 'ready' ? state.preview.gif : null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <Preview preview={state.preview} onFiles={addFiles} />
      {state.frames.length > 0 && (
        <Thumbnails frames={state.frames} skipped={state.skipped} onFiles={addFiles} onRemove={removeFrame} />
      )}
      <Controls settings={settings} onChange={changeSetting} />
      <div className="mt-auto">
        <ShareButton gif={gif} />
      </div>
    </main>
  );
}
