import type { WizardStep } from '../models/wizard.types';
import { CheckMarkIcon } from '../icons/CheckMark.icon';
import { cx } from './ui';
import { focusRing } from './ui/cx';

export default function StepIndicator({
  steps,
  current,
  onSelect,
}: {
  steps: WizardStep[];
  current: number;
  onSelect?: (index: number) => void;
}) {
  return (
    <nav aria-label="Progress">
      <ol className="flex items-start">
        {steps.map((step, i) => {
          const done = i < current;
          const active = i === current;
          const clickable = done && !!onSelect;
          return (
            <li
              key={step.id}
              className="flex items-center"
              aria-current={active ? 'step' : undefined}
            >
              <button
                type="button"
                disabled={!clickable}
                onClick={() => onSelect?.(i)}
                className={cx(
                  'group flex flex-col items-center w-20 rounded-md py-0.5',
                  clickable ? 'cursor-pointer' : 'cursor-default',
                  focusRing,
                )}
              >
                <div
                  className={cx(
                    'flex items-center justify-center size-7 rounded-full text-xs font-semibold transition-colors duration-300',
                    active
                      ? 'bg-white text-zinc-900 shadow-[0_0_0_4px_rgba(255,255,255,0.12)]'
                      : done
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-zinc-800/80 text-zinc-500',
                    clickable && 'group-hover:bg-emerald-500/25',
                  )}
                >
                  {done ? <CheckMarkIcon className="!size-3" /> : i + 1}
                </div>
                <span
                  className={cx(
                    'mt-1.5 text-[11px] whitespace-nowrap transition-colors duration-300',
                    active
                      ? 'text-white font-medium'
                      : done
                        ? 'text-zinc-400'
                        : 'text-zinc-600',
                    clickable && 'group-hover:text-zinc-200',
                  )}
                >
                  {step.title}
                </span>
              </button>
              {i < steps.length - 1 && (
                <div
                  aria-hidden
                  className={cx(
                    'h-0.5 w-6 -mx-3 mb-5 rounded-full transition-colors duration-300',
                    done ? 'bg-emerald-500/40' : 'bg-zinc-800',
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
