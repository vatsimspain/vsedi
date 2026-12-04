import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CONTACT, LINKS, STORAGE_KEYS } from '../../const/app.config';
import { GitHubIcon } from '../icons/GitHub.icon';
import { CloseIcon } from '../icons/Close.icon';

const APP_VERSION: string = require('../../../package.json').version || 'Local';

export default function OpenSourceBanner() {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState(
    () =>
      localStorage.getItem(STORAGE_KEYS.openSourceDismissedVersion) ===
      APP_VERSION,
  );

  if (dismissed) return null;

  const handleDismiss = () => {
    localStorage.setItem(STORAGE_KEYS.openSourceDismissedVersion, APP_VERSION);
    localStorage.removeItem('vsedi_opensource_dismissed');
    setDismissed(true);
  };

  return (
    <div className="fixed z-50 flex items-center w-full max-w-lg gap-3 px-4 py-3 mx-4 text-xs text-white -translate-x-1/2 shadow-2xl bottom-14 left-1/2 bg-zinc-900/95 backdrop-blur-sm rounded-xl shadow-black/50">
      <GitHubIcon />
      <p className="flex-1 leading-relaxed text-zinc-300">
        {t('opensource.text_pre')}{' '}
        <a
          href={LINKS.githubRepo}
          target="_blank"
          rel="noopener noreferrer"
          className="text-white underline hover:text-zinc-300"
        >
          {t('opensource.link_label')}
        </a>
        {t('opensource.text_mid')}{' '}
        <a
          href={`mailto:${CONTACT.operations}`}
          className="text-white underline hover:text-zinc-300"
        >
          {CONTACT.operations}
        </a>
        .
      </p>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label={t('opensource.dismiss')}
        className="p-1 transition-colors rounded-md shrink-0 text-zinc-400 hover:text-white hover:bg-white/5 [&_svg]:size-4"
      >
        <CloseIcon />
      </button>
    </div>
  );
}
