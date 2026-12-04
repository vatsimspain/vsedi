import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import StatusCard from '../../components/StatusCard/StatusCard.component';
import type { StepProps } from '../../models/wizard.types';
import { ArrowRightIcon } from '../../icons/ArrowRight.icon';
import {
  Button,
  Dot,
  SectionLabel,
  StepFooter,
  StepLayout,
  Surface,
} from '../../components/ui';

const GITHUB_API =
  'https://api.github.com/repos/vatsimspain/Operaciones/releases/tags/vsedi';

type AiracEntry = { fir: string; date: string };
type InstalledEntry = { date: string; cycle: string };
type InstalledMap = Record<string, InstalledEntry[]>;

function parseEntry(line: string): AiracEntry | null {
  const match = line.match(/^([^-]+)-AIRAC_(\d{8})$/);
  if (!match) return null;
  return { fir: match[1].trim(), date: match[2] };
}

function latestEntry(
  entries: InstalledEntry[] | undefined,
): InstalledEntry | undefined {
  return entries?.reduce<InstalledEntry | undefined>(
    (best, entry) =>
      best === undefined || entry.date > best.date ? entry : best,
    undefined,
  );
}

const FIR_PLACEHOLDERS = ['GCCC', 'LECB', 'LECM'];

export default function WelcomeStepView({ onNext }: StepProps) {
  const { t } = useTranslation();
  const [githubAiracs, setGithubAiracs] = useState<AiracEntry[] | null>(null);
  const [airacError, setAiracError] = useState(false);
  const [installedAiracs, setInstalledAiracs] = useState<InstalledMap>({});
  const [sectorsFolder, setSectorsFolder] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    window.electron.config
      .load()
      .then(async (cfg) => {
        const c = cfg as { sectorsFolder?: string; name?: string };
        setName(c.name ?? null);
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
        const raw = await window.electron.http.getText(GITHUB_API);
        const release = JSON.parse(raw) as {
          assets: { name: string; browser_download_url: string }[];
        };
        const airacAsset = release.assets.find(
          (a) => a.name === 'airacData.txt',
        );
        if (!airacAsset) throw new Error('airacData.txt not found');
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
            ? FIR_PLACEHOLDERS.map((fir) => (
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
              ? FIR_PLACEHOLDERS.map((fir) => {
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
