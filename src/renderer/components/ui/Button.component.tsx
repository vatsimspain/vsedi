import type { ButtonHTMLAttributes } from 'react';
import { cx, focusRing } from './cx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'warning' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-white text-zinc-900 hover:bg-zinc-200 active:bg-zinc-300',
  secondary:
    'bg-zinc-700/60 text-zinc-100 hover:bg-zinc-600/70 active:bg-zinc-700',
  ghost: 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5',
  warning: 'bg-amber-500 text-zinc-950 hover:bg-amber-400 active:bg-amber-600',
  danger: 'text-red-400 hover:text-red-300 hover:bg-red-500/10',
};

const SIZES: Record<Size, string> = {
  sm: 'gap-1.5 px-3 py-1.5 text-xs',
  md: 'gap-2 px-5 py-2.5 text-sm',
  lg: 'gap-2 px-6 py-3 text-sm',
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

export default function Button({
  variant = 'secondary',
  size = 'md',
  className,
  type = 'button',
  children,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap select-none transition-colors',
        'disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none',
        '[&_svg]:size-4 [&_svg]:shrink-0',
        focusRing,
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
