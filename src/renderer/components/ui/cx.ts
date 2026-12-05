export function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

export const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30';

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export const toneSoft: Record<Tone, string> = {
  neutral: 'bg-zinc-700/50 text-zinc-300',
  success: 'bg-emerald-500/10 text-emerald-300',
  warning: 'bg-amber-500/10 text-amber-300',
  danger: 'bg-red-500/10 text-red-300',
  info: 'bg-sky-500/10 text-sky-300',
};

export const toneDot: Record<Tone, string> = {
  neutral: 'bg-zinc-500',
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  danger: 'bg-red-400',
  info: 'bg-sky-400',
};
