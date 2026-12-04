import type { HTMLAttributes, ReactNode } from 'react';
import { CheckMarkIcon } from '../../icons/CheckMark.icon';
import { cx, focusRing } from './cx';

export function Surface({
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx('rounded-xl bg-zinc-800/50 px-4 py-3.5', className)}
      {...rest}
    />
  );
}

type Indicator = 'checkbox' | 'radio';

function SelectionMark({
  kind,
  checked,
}: {
  kind: Indicator;
  checked: boolean;
}) {
  if (kind === 'radio') {
    return (
      <span
        aria-hidden
        className={cx(
          'flex items-center justify-center size-5 shrink-0 rounded-full transition-colors',
          checked ? 'bg-white' : 'bg-zinc-700',
        )}
      >
        <span
          className={cx(
            'size-2 rounded-full bg-zinc-900 transition-transform',
            checked ? 'scale-100' : 'scale-0',
          )}
        />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={cx(
        'flex items-center justify-center size-5 shrink-0 rounded-md transition-colors',
        checked ? 'bg-emerald-500 text-white' : 'bg-zinc-700',
      )}
    >
      {checked && <CheckMarkIcon className="!size-3" />}
    </span>
  );
}

type SelectableCardProps = {
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  icon?: ReactNode;
  indicator?: Indicator;
  selected?: boolean;
  locked?: boolean;
  onClick?: () => void;
  className?: string;
};

export function SelectableCard({
  title,
  description,
  meta,
  icon,
  indicator,
  selected = false,
  locked = false,
  onClick,
  className,
}: SelectableCardProps) {
  const role =
    indicator === 'radio'
      ? 'radio'
      : indicator === 'checkbox'
        ? 'checkbox'
        : undefined;
  return (
    <button
      type="button"
      role={role}
      aria-checked={indicator ? selected : undefined}
      aria-disabled={locked || undefined}
      onClick={locked ? undefined : onClick}
      className={cx(
        'flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left transition-colors',
        focusRing,
        selected ? 'bg-zinc-700/80' : 'bg-zinc-800/50',
        locked
          ? 'cursor-default'
          : selected
            ? 'hover:bg-zinc-700'
            : 'hover:bg-zinc-700/50',
        className,
      )}
    >
      {indicator ? <SelectionMark kind={indicator} checked={selected} /> : icon}
      <span className="flex flex-col flex-1 min-w-0 gap-0.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-zinc-100">{title}</span>
          {meta}
        </span>
        {description && (
          <span className="text-xs leading-relaxed text-zinc-400">
            {description}
          </span>
        )}
      </span>
    </button>
  );
}
