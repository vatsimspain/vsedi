import type { ReactNode } from 'react';
import { CheckMarkIcon } from '../../icons/CheckMark.icon';
import { CloseIcon } from '../../icons/Close.icon';
import { InfoIcon } from '../../icons/Info.icon';
import { cx, toneDot, toneSoft, type Tone } from './cx';

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
        toneSoft[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Dot({ tone = 'neutral' }: { tone?: Tone }) {
  return (
    <span
      aria-hidden
      className={cx('size-2 shrink-0 rounded-full', toneDot[tone])}
    />
  );
}

export function Alert({
  tone = 'info',
  title,
  icon,
  action,
  children,
}: {
  tone?: Tone;
  title?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cx(
        'flex items-start gap-3 rounded-xl px-4 py-3.5',
        toneSoft[tone],
      )}
    >
      <span className="mt-0.5 shrink-0 [&_svg]:size-5">
        {icon ??
          (tone === 'success' ? (
            <StatusIcon state="done" />
          ) : tone === 'danger' ? (
            <StatusIcon state="error" />
          ) : (
            <InfoIcon />
          ))}
      </span>
      <div className="flex-1 min-w-0 text-sm">
        {title && <p className="font-medium">{title}</p>}
        {children && (
          <div
            className={cx(
              'text-xs leading-relaxed text-zinc-400 break-words',
              title ? 'mt-0.5' : '',
            )}
          >
            {children}
          </div>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden
      className={cx(
        'inline-block shrink-0 rounded-full border-2 border-zinc-600 border-t-zinc-100 animate-spin',
        size === 'sm' ? 'size-3.5' : 'size-4',
      )}
    />
  );
}

export function ProgressBar({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className="h-1.5 overflow-hidden rounded-full bg-zinc-700/70"
    >
      <div
        className="h-full rounded-full bg-white transition-[width] duration-300"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export type StatusState = 'pending' | 'active' | 'done' | 'error';

export function StatusIcon({ state }: { state: StatusState }) {
  if (state === 'active') {
    return (
      <span className="flex items-center justify-center size-5 shrink-0">
        <Spinner />
      </span>
    );
  }
  if (state === 'done') {
    return (
      <span className="flex items-center justify-center size-5 shrink-0 rounded-full bg-emerald-500/15 text-emerald-400">
        <CheckMarkIcon className="!size-2.5" />
      </span>
    );
  }
  if (state === 'error') {
    return (
      <span className="flex items-center justify-center size-5 shrink-0 rounded-full bg-red-500/15 text-red-400">
        <CloseIcon className="!size-3" />
      </span>
    );
  }
  return (
    <span className="flex items-center justify-center size-5 shrink-0">
      <span className="size-1.5 rounded-full bg-zinc-600" />
    </span>
  );
}
