import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowRightIcon } from '../../icons/ArrowRight.icon';
import type { StepProps } from '../../models/wizard.types';
import {
  Button,
  SectionLabel,
  StepFooter,
  StepLayout,
} from '../../components/ui';

const GITHUB_API =
  'https://api.github.com/repos/vatsimspain/Operaciones/releases/tags/vsedi';

const MD_COMPONENTS = {
  h1: ({ children }: { children: React.ReactNode }) => (
    <h1 className="mt-4 mb-2 text-xl font-bold text-zinc-100 first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }: { children: React.ReactNode }) => (
    <h2 className="mt-4 mb-2 text-lg font-semibold text-zinc-100 first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }: { children: React.ReactNode }) => (
    <h3 className="mt-3 mb-1 text-base font-semibold text-zinc-200">
      {children}
    </h3>
  ),
  p: ({ children }: { children: React.ReactNode }) => (
    <p className="mb-3 last:mb-0">{children}</p>
  ),
  ul: ({ children }: { children: React.ReactNode }) => (
    <ul className="mb-3 space-y-1 list-disc list-inside text-zinc-300">
      {children}
    </ul>
  ),
  ol: ({ children }: { children: React.ReactNode }) => (
    <ol className="mb-3 space-y-1 list-decimal list-inside text-zinc-300">
      {children}
    </ol>
  ),
  li: ({ children }: { children: React.ReactNode }) => (
    <li className="leading-relaxed">{children}</li>
  ),
  a: ({ href, children }: { href?: string; children: React.ReactNode }) => (
    <a
      href={href}
      className="underline text-sky-400 hover:text-sky-300"
      target="_blank"
      rel="noreferrer"
    >
      {children}
    </a>
  ),
  strong: ({ children }: { children: React.ReactNode }) => (
    <strong className="font-semibold text-zinc-100">{children}</strong>
  ),
  code: ({ children }: { children: React.ReactNode }) => (
    <code className="bg-zinc-800 text-zinc-300 px-1 py-0.5 rounded text-xs font-mono">
      {children}
    </code>
  ),
  hr: () => <hr className="h-px my-4 border-0 bg-zinc-700/60" />,
};

type ColumnState = { content: string | null; error: boolean };

export default function ChangelogStepView({ onNext, onBack }: StepProps) {
  const { t } = useTranslation();
  const [vsedi, setVsedi] = useState<ColumnState>({
    content: null,
    error: false,
  });
  const [operaciones, setOperaciones] = useState<ColumnState>({
    content: null,
    error: false,
  });

  useEffect(() => {
    (async () => {
      try {
        const raw = await window.electron.http.getText(GITHUB_API);
        const release = JSON.parse(raw) as {
          assets: { name: string; browser_download_url: string }[];
        };

        const vsediAsset = release.assets.find(
          (a) => a.name.toLowerCase() === 'vsedichangelog.md',
        );
        if (vsediAsset) {
          const md = await window.electron.http.getText(
            vsediAsset.browser_download_url,
          );
          setVsedi({ content: md, error: false });
        } else {
          setVsedi({ content: null, error: true });
        }

        const opAsset = release.assets.find(
          (a) => a.name.toLowerCase() === 'releasenotes.md',
        );
        if (opAsset) {
          const md = await window.electron.http.getText(
            opAsset.browser_download_url,
          );
          setOperaciones({ content: md, error: false });
        } else {
          setOperaciones({ content: null, error: true });
        }
      } catch {
        setVsedi({ content: null, error: true });
        setOperaciones({ content: null, error: true });
      }
    })();
  }, []);

  function renderColumn(state: ColumnState) {
    if (state.error)
      return <p className="text-red-400">{t('changelog.loadError')}</p>;
    if (state.content === null)
      return (
        <div className="flex flex-col gap-2.5 animate-pulse" aria-busy>
          <div className="w-1/2 h-4 rounded bg-zinc-700/70" />
          <div className="w-full h-3 rounded bg-zinc-700/50" />
          <div className="w-5/6 h-3 rounded bg-zinc-700/50" />
          <div className="w-2/3 h-3 rounded bg-zinc-700/50" />
          <span className="sr-only">{t('changelog.loading')}</span>
        </div>
      );
    return (
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS}>
        {state.content}
      </ReactMarkdown>
    );
  }

  const columns: { label: string; state: ColumnState }[] = [
    { label: t('changelog.vsedi'), state: vsedi },
    { label: t('changelog.airac'), state: operaciones },
  ];

  return (
    <StepLayout
      className="min-h-0"
      title={t('changelog.title')}
      subtitle={t('changelog.subtitle')}
      footer={
        <StepFooter onBack={onBack}>
          <Button variant="primary" onClick={onNext}>
            {t('nav.continue')}
            <ArrowRightIcon />
          </Button>
        </StepFooter>
      }
    >
      <div className="grid flex-1 min-h-0 grid-cols-2 gap-4">
        {columns.map(({ label, state }) => (
          <section key={label} className="flex flex-col min-h-0">
            <SectionLabel>{label}</SectionLabel>
            <div className="flex-1 px-5 py-4 overflow-y-auto text-sm leading-relaxed rounded-xl bg-zinc-900/70 text-zinc-300">
              {renderColumn(state)}
            </div>
          </section>
        ))}
      </div>
    </StepLayout>
  );
}
