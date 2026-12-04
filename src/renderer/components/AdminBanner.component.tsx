import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CloseIcon } from '../icons/Close.icon';
import { InfoIcon } from '../icons/Info.icon';

export default function AdminBanner() {
  const { t } = useTranslation();
  const [isAdmin, setIsAdmin] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    window.electron.app
      .isAdmin()
      .then(setIsAdmin)
      .catch(() => setIsAdmin(false));
  }, []);

  if (isAdmin || dismissed) return null;

  return (
    <div
      role="alert"
      className="flex items-center flex-shrink-0 gap-3 px-4 py-2 text-xs text-zinc-950 bg-amber-500"
    >
      <InfoIcon className="!size-5 shrink-0" />
      <p className="flex-1 leading-relaxed">{t('admin.warning')}</p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label={t('admin.dismiss')}
        className="p-1 transition-colors rounded-md shrink-0 text-zinc-900/70 hover:text-zinc-950 hover:bg-black/10 [&_svg]:size-4"
      >
        <CloseIcon />
      </button>
    </div>
  );
}
