import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import EuroscopeLogo from '../../../../assets/logo/euroscope.png';
import { ArrowRightIcon } from '../../icons/ArrowRight.icon';
import type { StepProps } from '../../models/wizard.types';
import { CloseIcon } from '../../icons/Close.icon';
import { FolderIcon } from '../../icons/Folder.icon';
import ConfirmModal from '../../components/ConfirmModal.component';
import {
  Alert,
  Badge,
  Button,
  ProgressBar,
  SelectableCard,
  Spinner,
  StepFooter,
  StepLayout,
  Surface,
} from '../../components/ui';

const VERSIONS = [
  {
    id: 'recommended',
    version: '3.2.3.2',
    descriptionKey: 'euroscope.version_recommended',
    url: 'https://euroscope.hu/install/EuroScopeSetup.3.2.3.2.msi',
    recommended: true,
  },
  {
    id: 'latest',
    version: '3.2.13',
    descriptionKey: 'euroscope.version_latest',
    url: 'https://euroscope.hu/install/EuroScopeSetup.3.2.13.msi',
    recommended: false,
  },
];

type Phase =
  | 'loading'
  | 'ask'
  | 'pick'
  | 'found'
  | 'install'
  | 'downloading'
  | 'installing'
  | 'error';

export default function EuroscopeStepView({ onNext, onBack }: StepProps) {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<Phase>('loading');
  const [exePath, setExePath] = useState<string | null>(null);
  const [version, setVersion] = useState<string | null>(null);
  const [downloadPercent, setDownloadPercent] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedVersionId, setSelectedVersionId] = useState<string>(
    () => VERSIONS.find((v) => v.recommended)?.id ?? VERSIONS[0].id,
  );
  // Version waiting for user confirmation (non-recommended versions).
  const [pendingVersionId, setPendingVersionId] = useState<string | null>(null);

  const handleSelectVersion = (id: string) => {
    if (id === selectedVersionId) return;
    const v = VERSIONS.find((ver) => ver.id === id);
    if (v && !v.recommended) {
      setPendingVersionId(id);
    } else {
      setSelectedVersionId(id);
    }
  };

  useEffect(() => {
    window.electron.euroscope
      .getInfo()
      .then(({ installed, exePath: p, version: v }) => {
        if (installed) {
          setExePath(p);
          setVersion(v);
          setPhase('found');
        } else {
          setPhase('ask');
        }
      });

    const unsub = window.electron.euroscope.onInstallProgress(
      ({ stage, percent }) => {
        if (stage === 'downloading') {
          setPhase('downloading');
          setDownloadPercent(percent);
        } else if (stage === 'installing') {
          setPhase('installing');
        }
      },
    );
    return () => {
      try {
        if (typeof unsub === 'function') unsub();
      } catch (_) {}
    };
  }, []);

  const handleBrowse = async () => {
    const selected = await window.electron.euroscope.browse();
    if (!selected) return;
    await window.electron.config.save({ euroscopePath: selected });
    const info = await window.electron.euroscope.getInfo();
    setExePath(info.exePath);
    setVersion(info.version);
    setPhase(info.installed ? 'found' : 'pick');
  };

  const handleForget = async () => {
    await window.electron.config.save({ euroscopePath: '' });
    setExePath(null);
    setVersion(null);
    setPhase('ask');
  };

  const handleInstall = async (url: string) => {
    setErrorMsg(null);
    setDownloadPercent(0);
    setPhase('downloading');
    const result = await window.electron.euroscope.installMsi(url);
    if (result.success) {
      const info = await window.electron.euroscope.getInfo();
      setExePath(info.exePath);
      setVersion(info.version);
      setPhase(info.installed ? 'found' : 'pick');
    } else {
      setErrorMsg(result.error ?? t('euroscope.error_unknown'));
      setPhase('error');
    }
  };

  const isWorking = phase === 'downloading' || phase === 'installing';

  const handleBack = () => {
    if (phase === 'pick' || phase === 'install' || phase === 'error') {
      setPhase('ask');
    } else {
      onBack();
    }
  };

  const selectedVersion = VERSIONS.find((v) => v.id === selectedVersionId);
  const canSkip =
    phase === 'ask' ||
    phase === 'install' ||
    phase === 'pick' ||
    phase === 'error';

  const optionIcon = (icon: ReactNode) => (
    <span className="flex items-center justify-center rounded-lg size-10 shrink-0 bg-zinc-700/60 text-zinc-200 [&_svg]:size-5">
      {icon}
    </span>
  );

  return (
    <StepLayout
      title={t('euroscope.title')}
      subtitle={t('euroscope.subtitle')}
      media={<img src={EuroscopeLogo} alt="EuroScope Logo" className="w-14" />}
      footer={
        <StepFooter onBack={handleBack} backDisabled={isWorking}>
          {canSkip && (
            <Button variant="ghost" onClick={onNext}>
              {t('nav.skip')}
            </Button>
          )}
          {phase === 'install' && selectedVersion && (
            <Button
              variant="primary"
              onClick={() => handleInstall(selectedVersion.url)}
            >
              {t('euroscope.install_button', {
                version: selectedVersion.version,
              })}
              <ArrowRightIcon />
            </Button>
          )}
          {phase === 'found' && (
            <Button variant="primary" onClick={onNext}>
              {t('nav.continue')}
              <ArrowRightIcon />
            </Button>
          )}
        </StepFooter>
      }
    >
      {phase === 'loading' && (
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <Spinner />
          {t('euroscope.loading')}
        </div>
      )}

      {phase === 'ask' && (
        <section>
          <p className="mb-3 text-sm text-zinc-300">
            {t('euroscope.ask_question')}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <SelectableCard
              icon={optionIcon(<FolderIcon />)}
              title={t('euroscope.ask_yes')}
              description={t('euroscope.ask_yes_hint')}
              onClick={() => setPhase('pick')}
            />
            <SelectableCard
              icon={optionIcon(<ArrowRightIcon className="rotate-90" />)}
              title={t('euroscope.ask_no')}
              description={t('euroscope.ask_no_hint')}
              onClick={() => setPhase('install')}
            />
          </div>
        </section>
      )}

      {phase === 'pick' && (
        <Surface className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm text-zinc-300">
              {t('euroscope.pick_prompt_pre')}{' '}
              <span className="font-medium text-zinc-100">EuroScope.exe</span>{' '}
              {t('euroscope.pick_prompt_post')}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {t('euroscope.pick_default_path')}
            </p>
          </div>
          <Button variant="secondary" onClick={handleBrowse}>
            <FolderIcon />
            {t('euroscope.pick_button')}
          </Button>
        </Surface>
      )}

      {phase === 'found' && (
        <Alert
          tone="success"
          title={
            <>
              {t('euroscope.found_configured')}
              {version && (
                <span className="ml-2 text-xs font-normal text-emerald-400/70">
                  v{version}
                </span>
              )}
            </>
          }
          action={
            <Button variant="danger" size="sm" onClick={handleForget}>
              <CloseIcon />
              {t('euroscope.found_forget')}
            </Button>
          }
        >
          {exePath && (
            <span className="block truncate" title={exePath}>
              {exePath}
            </span>
          )}
        </Alert>
      )}

      {phase === 'install' && (
        <section>
          <p className="mb-3 text-sm text-zinc-300">
            {t('euroscope.install_select_version')}
          </p>
          <div role="radiogroup" className="flex flex-col gap-2">
            {VERSIONS.map((v) => (
              <SelectableCard
                key={v.id}
                indicator="radio"
                selected={selectedVersionId === v.id}
                onClick={() => handleSelectVersion(v.id)}
                title={`EuroScope v${v.version}`}
                meta={
                  v.recommended ? (
                    <Badge tone="info">
                      {t('euroscope.install_recommended_badge')}
                    </Badge>
                  ) : (
                    <Badge tone="warning">
                      {t('euroscope.install_latest_badge')}
                    </Badge>
                  )
                }
                description={t(v.descriptionKey)}
              />
            ))}
          </div>
        </section>
      )}

      {pendingVersionId && (
        <ConfirmModal
          title={t('euroscope.latest_warning_title')}
          message={t('euroscope.latest_warning_message', {
            recommended: VERSIONS.find((v) => v.recommended)?.version,
          })}
          confirmLabel={t('euroscope.latest_warning_confirm')}
          cancelLabel={t('euroscope.latest_warning_cancel')}
          onCancel={() => setPendingVersionId(null)}
          onConfirm={() => {
            setSelectedVersionId(pendingVersionId);
            setPendingVersionId(null);
          }}
        />
      )}

      {phase === 'error' && <Alert tone="danger">{errorMsg}</Alert>}

      {isWorking && (
        <Surface className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 text-sm text-zinc-200">
            <span className="flex items-center gap-3">
              <Spinner />
              {phase === 'downloading'
                ? t('euroscope.downloading_label')
                : t('euroscope.installing')}
            </span>
            {phase === 'downloading' && (
              <span className="text-xs font-medium tabular-nums text-zinc-400">
                {downloadPercent}%
              </span>
            )}
          </div>
          {phase === 'downloading' && <ProgressBar value={downloadPercent} />}
          {phase === 'installing' && (
            <p className="text-xs text-zinc-400">
              {t('euroscope.install_prompt')}
            </p>
          )}
        </Surface>
      )}
    </StepLayout>
  );
}
