import { ArrowLeft, ArrowLeftRight, ArrowRight, Gauge, Maximize2, Palette, type LucideIcon } from 'lucide-react';
import { ORDERS, SETTING_LIMITS, type GifSettings, type Order, type RawSettings } from '../core/settings.ts';

interface Props {
  settings: GifSettings;
  onChange: (field: keyof RawSettings, value: string) => void;
}

const ORDER_ICONS: Record<Order, LucideIcon> = {
  forward: ArrowRight,
  reverse: ArrowLeft,
  pingpong: ArrowLeftRight,
};

interface SliderProps {
  icon: LucideIcon;
  label: string;
  readout: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: string) => void;
}

function Slider({ icon: Icon, label, readout, min, max, value, onChange }: SliderProps) {
  return (
    <label className="flex h-12 items-center gap-4">
      <Icon size={24} aria-hidden className="shrink-0" />
      <input
        type="range"
        className="range min-w-0 flex-1"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <span className="w-20 shrink-0 text-right">{readout}</span>
    </label>
  );
}

const colorSteps = Math.log2(SETTING_LIMITS.colors.max);

export function Controls({ settings, onChange }: Props) {
  return (
    <div className="flex flex-col">
      <Slider
        icon={Gauge}
        label="Speed"
        readout={`${settings.fps} fps`}
        {...SETTING_LIMITS.fps}
        value={settings.fps}
        onChange={(value) => onChange('fps', value)}
      />
      <Slider
        icon={Maximize2}
        label="Size"
        readout={`${settings.maxEdge} px`}
        {...SETTING_LIMITS.maxEdge}
        value={settings.maxEdge}
        onChange={(value) => onChange('maxEdge', value)}
      />
      {/* Colors are stepped in powers of two: each step halves or doubles the palette. */}
      <Slider
        icon={Palette}
        label="Colors"
        readout={String(settings.colors)}
        min={1}
        max={colorSteps}
        value={Math.round(Math.log2(settings.colors))}
        onChange={(value) => onChange('colors', String(2 ** Number(value)))}
      />
      <div className="grid grid-cols-3 border-2 border-black" role="group" aria-label="Order">
        {ORDERS.map((order) => {
          const Icon = ORDER_ICONS[order];
          const active = settings.order === order;
          return (
            <button
              key={order}
              type="button"
              aria-label={order}
              aria-pressed={active}
              data-inverted={active ? '' : undefined}
              className={`flex h-12 items-center justify-center ${active ? 'bg-black text-white' : 'bg-white text-black'}`}
              onClick={() => onChange('order', order)}
            >
              <Icon size={24} aria-hidden />
            </button>
          );
        })}
      </div>
    </div>
  );
}
