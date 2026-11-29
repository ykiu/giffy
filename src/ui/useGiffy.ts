import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { MAX_FRAMES, parseSettings, type RawSettings } from '../core/settings.ts';
import { decodeImage } from '../platform/decode.ts';
import { createEncoderClient, type EncoderClient } from '../platform/encoderClient.ts';
import { giffyReducer, initialState, type Frame } from './giffyState.ts';

export function useGiffy() {
  const [state, dispatch] = useReducer(giffyReducer, initialState);
  const settings = useMemo(() => parseSettings(state.raw), [state.raw]);
  const client = useRef<EncoderClient | null>(null);
  const nextId = useRef(1);
  // Slots in use, counting images still being decoded, so overlapping selections cannot exceed the limit.
  const slots = useRef(0);

  useEffect(() => {
    const created = createEncoderClient((outcome) => {
      if (outcome.kind === 'failed') dispatch({ type: 'encodeFailed' });
      else dispatch({ type: 'encoded', url: URL.createObjectURL(outcome.gif), gif: outcome.gif });
    });
    client.current = created;
    return () => {
      created.close();
      client.current = null;
    };
  }, []);

  useEffect(() => {
    if (state.frames.length > 0) client.current?.encode(settings);
  }, [state.frames, settings]);

  const readyUrl = state.preview.status === 'ready' ? state.preview.url : null;
  useEffect(() => {
    if (readyUrl === null) return;
    return () => URL.revokeObjectURL(readyUrl);
  }, [readyUrl]);

  const addFiles = useCallback(async (files: File[]) => {
    const accepted = files.slice(0, Math.max(0, MAX_FRAMES - slots.current));
    slots.current += accepted.length;
    const decoded = await Promise.all(accepted.map((file) => decodeImage(file)));

    const frames: Frame[] = [];
    const inits: { id: number; bitmap: ImageBitmap }[] = [];
    decoded.forEach((result, index) => {
      if (!result.ok) return;
      const id = nextId.current++;
      frames.push({ id, name: accepted[index]?.name ?? '', thumbnailUrl: result.thumbnailUrl });
      inits.push({ id, bitmap: result.bitmap });
    });
    slots.current -= accepted.length - frames.length;

    client.current?.add(inits);
    dispatch({ type: 'framesAdded', frames, skipped: files.length - frames.length });
  }, []);

  const removeFrame = useCallback(
    (frame: Frame) => {
      slots.current -= 1;
      client.current?.remove(frame.id);
      URL.revokeObjectURL(frame.thumbnailUrl);
      dispatch({ type: 'frameRemoved', id: frame.id });
    },
    [],
  );

  const changeSetting = useCallback((field: keyof RawSettings, value: string) => {
    dispatch({ type: 'settingChanged', field, value });
  }, []);

  return { state, settings, addFiles, removeFrame, changeSetting };
}
