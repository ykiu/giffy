import { useRef, type ReactNode } from 'react';

interface Props {
  onFiles: (files: File[]) => void;
  className: string;
  children: ReactNode;
}

/** A button that opens the image picker. */
export function AddImages({ onFiles, className, children }: Props) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" aria-label="Add images" className={className} onClick={() => input.current?.click()}>
        {children}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        data-testid="file-input"
        onChange={(event) => {
          onFiles(Array.from(event.currentTarget.files ?? []));
          event.currentTarget.value = '';
        }}
      />
    </>
  );
}
