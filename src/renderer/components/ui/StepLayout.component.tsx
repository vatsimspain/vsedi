import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRightIcon } from '../../icons/ArrowRight.icon';
import Button from './Button.component';
import { cx } from './cx';

type StepLayoutProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  media?: ReactNode;
  footer?: ReactNode;
  className?: string;
  children?: ReactNode;
};

export default function StepLayout({
  title,
  subtitle,
  media,
  footer,
  className,
  children,
}: StepLayoutProps) {
  return (
    <div className={cx('flex flex-1 flex-col gap-6', className)}>
      <header className="flex items-center gap-4">
        {media && <div className="shrink-0">{media}</div>}
        <div className="min-w-0">
          <h2 className="text-xl font-semibold leading-tight font-akira text-zinc-100">
            {title}
          </h2>
          {subtitle && (
            <p className="max-w-2xl mt-1.5 text-sm leading-relaxed text-zinc-400">
              {subtitle}
            </p>
          )}
        </div>
      </header>

      {children}

      {footer && <div className="pt-2 mt-auto">{footer}</div>}
    </div>
  );
}

type StepFooterProps = {
  onBack?: () => void;
  backDisabled?: boolean;
  left?: ReactNode;
  children?: ReactNode;
};

export function StepFooter({
  onBack,
  backDisabled,
  left,
  children,
}: StepFooterProps) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        {left ??
          (onBack && (
            <Button variant="ghost" onClick={onBack} disabled={backDisabled}>
              <ArrowRightIcon className="rotate-180" />
              {t('nav.back')}
            </Button>
          ))}
      </div>
      <div className="flex items-center gap-2 shrink-0">{children}</div>
    </div>
  );
}
