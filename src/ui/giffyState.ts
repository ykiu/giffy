import { DEFAULT_RAW_SETTINGS, type RawSettings } from '../core/settings.ts';

export interface Frame {
  id: number;
  name: string;
  thumbnailUrl: string;
}

export type Preview =
  | { status: 'empty' }
  | { status: 'encoding' }
  /** `refreshing`: a newer encode is running; the shown GIF is already outdated. */
  | { status: 'ready'; url: string; gif: Blob; refreshing: boolean }
  | { status: 'error'; reason: 'encode-failed' };

export interface GiffyState {
  raw: RawSettings;
  frames: Frame[];
  /** How many files of the latest selection could not be used. */
  skipped: number;
  preview: Preview;
}

export type Action =
  | { type: 'framesAdded'; frames: Frame[]; skipped: number }
  | { type: 'frameRemoved'; id: number }
  | { type: 'settingChanged'; field: keyof RawSettings; value: string }
  | { type: 'encoded'; url: string; gif: Blob }
  | { type: 'encodeFailed' };

export const initialState: GiffyState = {
  raw: DEFAULT_RAW_SETTINGS,
  frames: [],
  skipped: 0,
  preview: { status: 'empty' },
};

/** The preview after frames or settings changed: whatever is shown is now outdated. */
function outdated(preview: Preview, frameCount: number): Preview {
  if (frameCount === 0) return { status: 'empty' };
  if (preview.status === 'ready') return { ...preview, refreshing: true };
  return { status: 'encoding' };
}

export function giffyReducer(state: GiffyState, action: Action): GiffyState {
  switch (action.type) {
    case 'framesAdded': {
      const frames = [...state.frames, ...action.frames];
      return { ...state, frames, skipped: action.skipped, preview: outdated(state.preview, frames.length) };
    }
    case 'frameRemoved': {
      const frames = state.frames.filter((frame) => frame.id !== action.id);
      return { ...state, frames, preview: outdated(state.preview, frames.length) };
    }
    case 'settingChanged':
      return {
        ...state,
        raw: { ...state.raw, [action.field]: action.value },
        preview: outdated(state.preview, state.frames.length),
      };
    case 'encoded':
      return { ...state, preview: { status: 'ready', url: action.url, gif: action.gif, refreshing: false } };
    case 'encodeFailed':
      return { ...state, preview: { status: 'error', reason: 'encode-failed' } };
  }
}
