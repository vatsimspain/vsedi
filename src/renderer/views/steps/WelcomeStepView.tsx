import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import StatusCard from '../../components/StatusCard/StatusCard.component';
import type { StepProps } from '../../models/wizard.types';
import type {
  InstalledAirac,
  InstalledAiracs,
} from '../../../types/install.types';
import { FIRS, RELEASE } from '../../../const/app.config';
import { ArrowRightIcon } from '../../icons/ArrowRight.icon';
import { RefreshIcon } from '../../icons/Refresh.icon';
import {
  Button,
  Dot,
  SectionLabel,
  StepFooter,
  StepLayout,
  Surface,
} from '../../components/ui';

type AiracEntry = { fir: string; date: string };

function parseEntry(line: string): AiracEntry | null {
  const match = line.match(/^([^-]+)-AIRAC_(\d{8})$/);
  if (!match) return null;
  return { fir: match[1].trim(), date: match[2] };
}

function latestEntry(
  entries: InstalledAirac[] | undefined,
): InstalledAirac | undefined {
  return entries?.reduce<InstalledAirac | undefined>(
    (best, entry) =>
      best === undefined || entry.date > best.date ? entry : best,
    undefined,
  );
}

export default function WelcomeStepView({ onNext, goTo }: StepProps) {
  const { t } = useTranslation();
  const [githubAiracs, setGithubAiracs] = useState<AiracEntry[] | null>(null);
  const [airacError, setAiracError] = useState(false);
  const [installedAiracs, setInstalledAiracs] = useState<InstalledAiracs>({});
  const [sectorsFolder, setSectorsFolder] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [hasSavedAccount, setHasSavedAccount] = useState(false);

  useEffect(() => {
    window.electron.config
      .load()
      .then(async (c) => {
        setName(c.name ?? null);
        setHasSavedAccount(!!c.cid);
        const folder = c.sectorsFolder ?? null;
        setSectorsFolder(folder);
        if (folder) {
          const scanned = await window.electron.airac.scan(folder);
          setInstalledAiracs(scanned);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const raw = await window.electron.http.getText(RELEASE.apiUrl);
        const release = JSON.parse(raw) as {
          assets: { name: string; browser_download_url: string }[];
        };
        const airacAsset = release.assets.find(
          (a) => a.name === RELEASE.assets.airacData,
        );
        if (!airacAsset)
          throw new Error(`${RELEASE.assets.airacData} not found`);
        const text = await window.electron.http.getText(
          airacAsset.browser_download_url,
        );
        const entries = text
          .split(/\r?\n/)
          .filter(Boolean)
          .map(parseEntry)
          .filter((x): x is AiracEntry => x !== null);
        setGithubAiracs(entries);
      } catch {
        setAiracError(true);
      }
    })();
  }, []);

  const canQuickUpdate =
    hasSavedAccount &&
    !!sectorsFolder &&
    Object.values(installedAiracs).some((entries) => entries.length > 0);

  return (
    <StepLayout
      title={name ? t('welcome.titleWithName', { name }) : t('welcome.title')}
      subtitle={t('welcome.subtitle')}
      footer={
        <StepFooter
          left={
            sectorsFolder && (
              <button
                type="button"
                onClick={() => window.electron.sectors.openFolder()}
                title={`${t('welcome.openSectorsFolder')}: ${sectorsFolder}`}
                className="group min-w-0 max-w-full px-2 py-1 -mx-2 -my-1 text-left transition-colors rounded-md cursor-pointer hover:bg-white/5"
              >
                <div className="text-xs text-zinc-500 group-hover:text-zinc-400">
                  {t('welcome.lastSectorsFolder')}
                </div>
                <div className="text-sm font-medium truncate text-zinc-200 underline-offset-2 group-hover:text-white group-hover:underline">
                  {sectorsFolder}
                </div>
              </button>
            )
          }
        >
          {canQuickUpdate && (
            <Button
              variant="ghost"
              onClick={() => goTo('install')}
              title={t('welcome.quickUpdateHint', { folder: sectorsFolder })}
            >
              <RefreshIcon />
              {t('welcome.quickUpdate')}
            </Button>
          )}
          <Button variant="primary" onClick={onNext}>
            {t('nav.start')}
            <ArrowRightIcon />
          </Button>
        </StepFooter>
      }
    >
      <section>
        <SectionLabel>{t('welcome.airacByFir')}</SectionLabel>
        <div className="grid grid-cols-3 gap-3">
          {githubAiracs === null && !airacError
            ? FIRS.map((fir) => (
                <Surface
                  key={fir}
                  className="flex items-center gap-3 animate-pulse"
                >
                  <Dot />
                  <div className="min-w-0">
                    <div className="text-xs text-zinc-500">{fir}</div>
                    <div className="h-3.5 w-16 bg-zinc-700 rounded mt-1.5" />
                  </div>
                </Surface>
              ))
            : airacError
              ? FIRS.map((fir) => {
                  const entries = installedAiracs[fir];
                  const latest = latestEntry(entries);
                  return (
                    <StatusCard
                      key={fir}
                      label={fir}
                      value={
                        latest ? `AIRAC ${latest.cycle}` : t('welcome.noData')
                      }
                      status={latest ? 'warn' : 'error'}
                    />
                  );
                })
              : githubAiracs!.map((entry) => {
                  const entries = installedAiracs[entry.fir];
                  const matched = entries?.find((e) => e.date === entry.date);
                  const latest = latestEntry(entries);
                  const status = matched ? 'ok' : latest ? 'warn' : 'error';
                  const value = matched
                    ? `AIRAC ${matched.cycle}`
                    : latest
                      ? t('welcome.outdated', { cycle: latest.cycle })
                      : t('welcome.notInstalled');
                  return (
                    <StatusCard
                      key={entry.fir}
                      label={entry.fir}
                      value={value}
                      status={status}
                    />
                  );
                })}
        </div>
      </section>
    </StepLayout>
  );
}
