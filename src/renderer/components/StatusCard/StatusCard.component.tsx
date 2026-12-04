import { Dot, Surface } from '../ui';

const TONE = { ok: 'success', warn: 'warning', error: 'danger' } as const;

export default function StatusCard({
  label,
  value,
  status = 'ok',
}: {
  label: string;
  value: string;
  status?: 'ok' | 'warn' | 'error';
}) {
  return (
    <Surface className="flex items-center gap-3">
      <Dot tone={TONE[status]} />
      <div className="min-w-0">
        <div className="text-xs text-zinc-500">{label}</div>
        <div className="text-sm font-medium truncate text-zinc-100">
          {value}
        </div>
      </div>
    </Surface>
  );
}
