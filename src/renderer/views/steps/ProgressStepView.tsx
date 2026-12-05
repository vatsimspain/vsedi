import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useInstallation } from '../../hooks/useInstallation.hook';
import type { StepProps } from '../../models/wizard.types';
import { EXTRAS } from '../../../const/extras.config';
import EuroscopeLogo from '../../../../assets/logo/euroscope.png';
import { TickIcon } from '../../icons/TickIcon.icon';
import { CloseIcon } from '../../icons/Close.icon';
import { RefreshIcon } from '../../icons/Refresh.icon';
import { ArrowRightIcon } from '../../icons/ArrowRight.icon';
import OpenLogFolderButton from '../../components/OpenLogFolderButton.component';
import {
  Alert,
  Button,
  cx,
  ProgressBar,
  Spinner,
  StatusIcon,
  type StatusState,
  StepFooter,
  StepLayout,
  Surface,
} from '../../components/ui';

type TaskStage = 'fetching' | 'downloading' | 'backup' | 'extracting';
type Task = { stage: TaskStage };

const BACKUP_TASK: Task = { stage: 'backup' };
const BASE_TASKS: Task[] = [
  { stage: 'fetching' },
  { stage: 'downloading' },
  { stage: 'extracting' },
];

function overallProgress(
  stage: string,
  dlPercent: number,
  doneExtras: number,
  totalExtras: number,
  hasBackup: boolean,
): number {
  if (stage === 'idle') return 0;
  if (stage === 'fetching') return 3;
  if (hasBackup) {
    if (stage === 'downloading') return 5 + dlPercent * 0.6;
    if (stage === 'backup') return 70;
    if (stage === 'extracting') return 85;
  } else {
    if (stage === 'downloading') return 5 + dlPercent * 0.8;
    if (stage === 'extracting') return 87;
  }
  if (stage === 'extras') {
    const extraShare = totalExtras > 0 ? (doneExtras / totalExtras) * 10 : 0;
    return 90 + extraShare;
  }
  if (stage === 'done') return 100;
  return 0;
}

let installStartedThisSession = false;

export default function ProgressStepView({
  formData,
  onBack,
  onNext,
}: StepProps) {
  const { t } = useTranslation();
  const { status, progress, error, install, extrasProgress } =
    useInstallation();
  const done = status === 'done';
  const hasError = status === 'error';
  const [euroscopeBlocked, setEuroscopeBlocked] = useState(false);
  const [repeatConfirm, setRepeatConfirm] = useState(installStartedThisSession);

  const selectedExtras = EXTRAS.filter((e) => formData.extras.includes(e.id));
  const hasBackup = formData.backupAndCleanSectors;

  const tasks = useMemo(() => {
    if (!hasBackup) return BASE_TASKS;
    return [BASE_TASKS[0], BASE_TASKS[1], BACKUP_TASK, BASE_TASKS[2]];
  }, [hasBackup]);

  const startInstall = useCallback(() => {
    installStartedThisSession = true;
    install({
      overwriteSettings: formData.overwriteSettings,
      backupAndCleanSectors: formData.backupAndCleanSectors,
      keepWindowPositions: formData.keepWindowPositions,
      destFolder: formData.sectorsFolder,
      name: formData.name,
      cid: formData.cid,
      password: formData.password,
      rank: formData.rank,
      hoppieCode: formData.hoppieCode,
      fontSize: formData.fontSize,
      extras: formData.extras,
      betaPassword: formData.betaPassword,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Guards against starting the install (or updating state) from a check
  // that was still in flight when the user navigated away from this step.
  const mountedRef = useRef(true);
  useEffect(
    () => () => {
      mountedRef.current = false;
    },
    [],
  );

  // Writing sector files while EuroScope has them open can fail or corrupt
  // them, so check first and only start the install once it's closed.
  const checkEuroscopeAndInstall = useCallback(async () => {
    const running = await window.electron.euroscope.isRunning();
    if (!mountedRef.current) return running;
    setEuroscopeBlocked(running);
    if (!running) startInstall();
    return running;
  }, [startInstall]);

  const installing =
    status !== 'idle' && status !== 'done' && status !== 'error';

  useEffect(() => {
    if (!installing) return undefined;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [installing]);

  useEffect(() => {
    if (installStartedThisSession) return undefined;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    (async () => {
      const running = await checkEuroscopeAndInstall();
      if (!running) return;
      // Keep re-checking in the background so the install starts on its own
      // as soon as the user closes EuroScope, without needing a manual retry.
      pollTimer = setInterval(async () => {
        const stillRunning = await checkEuroscopeAndInstall();
        if (!stillRunning && pollTimer) clearInterval(pollTimer);
      }, 2000);
    })();

    return () => {
      if (pollTimer) clearInterval(pollTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleReinstall = () => {
    setRepeatConfirm(false);
    checkEuroscopeAndInstall();
  };

  const doneExtras = Object.values(extrasProgress).filter(
    (s) => s === 'done' || s === 'error',
  ).length;
  const totalProgress = overallProgress(
    status,
    progress,
    doneExtras,
    selectedExtras.length,
    hasBackup,
  );

  useEffect(() => {
    if (done || hasError) return;
    if (euroscopeBlocked) {
      window.electron.app.setTaskbarProgress(1, 'paused');
    } else if (installing) {
      window.electron.app.setTaskbarProgress(totalProgress / 100);
    }
  }, [done, hasError, euroscopeBlocked, installing, totalProgress]);

  const notifiedRef = useRef(false);
  useEffect(() => {
    if ((!done && !hasError) || notifiedRef.current) return;
    notifiedRef.current = true;
    window.electron.app.installFinished(done);
  }, [done, hasError]);

  useEffect(
    () => () => {
      if (!notifiedRef.current) window.electron.app.setTaskbarProgress(-1);
    },
    [],
  );

  const stageIndex = tasks.findIndex((t) => t.stage === status);
  const baseCompletedCount =
    status === 'done' || status === 'extras'
      ? tasks.length
      : Math.max(stageIndex, 0);

  if (repeatConfirm && status === 'idle') {
    return (
      <StepLayout
        title={t('progress.repeat_title')}
        subtitle={t('progress.repeat_message')}
        footer={
          <StepFooter onBack={onBack}>
            <Button onClick={handleReinstall}>
              <RefreshIcon />
              {t('progress.repeat_reinstall')}
            </Button>
            <Button variant="primary" onClick={onNext}>
              {t('nav.continue')}
              <ArrowRightIcon />
            </Button>
          </StepFooter>
        }
      />
    );
  }

  const showFooter = done || hasError || euroscopeBlocked;

  return (
    <StepLayout
      title={
        done
          ? t('progress.title_ready')
          : hasError
            ? t('progress.title_error')
            : euroscopeBlocked
              ? t('progress.euroscope_running_title')
              : t('progress.title_progress')
      }
      subtitle={
        done
          ? t('progress.subtitle_ready')
          : hasError
            ? t('progress.subtitle_error')
            : euroscopeBlocked
              ? t('progress.euroscope_running_message')
              : t('progress.subtitle_progress')
      }
      footer={
        showFooter && (
          <StepFooter onBack={onBack}>
            {done && (
              <Button variant="primary" onClick={onNext}>
                {t('nav.finish')}
                <TickIcon />
              </Button>
            )}
          </StepFooter>
        )
      }
    >
      {hasError ? (
        <Alert tone="danger" action={<OpenLogFolderButton />}>
          {error}
        </Alert>
      ) : euroscopeBlocked ? (
        <Surface className="flex flex-col items-center gap-5 px-6 text-center py-9">
          <div className="relative flex items-center justify-center w-20 h-20">
            <span className="absolute inset-0 rounded-full bg-zinc-500/10 blur-xl animate-pulse" />
            <img
              src={EuroscopeLogo}
              alt="EuroScope"
              className="relative w-14 h-14 opacity-90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
            />
            <span className="absolute flex items-center justify-center w-6 h-6 rounded-full shadow-md -bottom-1 -right-1 bg-zinc-700 shadow-black/50 text-zinc-300">
              <CloseIcon className="!size-3" />
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Spinner size="sm" />
            {t('progress.euroscope_running_waiting')}
          </div>

          <Button variant="secondary" onClick={checkEuroscopeAndInstall}>
            <RefreshIcon />
            {t('progress.euroscope_running_retry')}
          </Button>
        </Surface>
      ) : (
        <Surface className="flex flex-col gap-5 px-5 py-5">
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs text-zinc-400">
                {t('progress.progress_label')}
              </span>
              <span className="text-sm font-medium tabular-nums text-zinc-100">
                {Math.round(totalProgress)}%
              </span>
            </div>
            <ProgressBar value={totalProgress} />
          </div>

          <ul className="flex flex-col gap-3">
            {tasks.map((task, i) => {
              const isComplete = i < baseCompletedCount;
              const isActive =
                !isComplete &&
                i === baseCompletedCount &&
                status !== 'done' &&
                status !== 'extras';
              const state: StatusState = isComplete
                ? 'done'
                : isActive
                  ? 'active'
                  : 'pending';

              return (
                <TaskRow
                  key={task.stage}
                  state={state}
                  label={t(`progress.task_${task.stage}`)}
                  suffix={
                    isActive && task.stage === 'downloading' && progress > 0
                      ? `${progress}%`
                      : undefined
                  }
                />
              );
            })}

            {selectedExtras.map((extra) => {
              const extraStatus = extrasProgress[extra.id];
              const state: StatusState =
                extraStatus === 'done'
                  ? 'done'
                  : extraStatus === 'error'
                    ? 'error'
                    : extraStatus === 'running'
                      ? 'active'
                      : 'pending';

              // Fonts install silently; only real installers open a window.
              const opensWindow =
                extra.source !== 'font' && extra.source !== 'font-local';

              return (
                <TaskRow
                  key={extra.id}
                  state={state}
                  label={t(`extras_config.${extra.id}_name`)}
                  note={
                    state === 'active' && opensWindow ? (
                      <span className="text-amber-300/90">
                        {t('progress.extra_installer_open')}
                      </span>
                    ) : state === 'error' ? (
                      <span className="text-red-300/80">
                        {t('progress.extra_install_failed')}
                      </span>
                    ) : undefined
                  }
                />
              );
            })}
          </ul>
        </Surface>
      )}
    </StepLayout>
  );
}

const TASK_TEXT: Record<StatusState, string> = {
  done: 'text-zinc-300',
  active: 'text-zinc-100 font-medium',
  error: 'text-red-300',
  pending: 'text-zinc-500',
};

function TaskRow({
  state,
  label,
  suffix,
  note,
}: {
  state: StatusState;
  label: ReactNode;
  suffix?: string;
  note?: ReactNode;
}) {
  return (
    <li className="flex items-start gap-3 text-sm">
      <StatusIcon state={state} />
      <div className="min-w-0 pt-px">
        <span className={cx('transition-colors', TASK_TEXT[state])}>
          {label}
          {suffix && (
            <span className="ml-2 font-normal text-zinc-500 tabular-nums">
              {suffix}
            </span>
          )}
        </span>
        {note && <p className="mt-0.5 text-xs">{note}</p>}
      </div>
    </li>
  );
}
