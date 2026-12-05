import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CloseIcon } from '../../icons/Close.icon';
import { HappyFaceIcon } from '../../icons/HappyFace.icon';
import { SuccessCheckIcon } from '../../icons/SuccessCheck.icon';
import type { StepProps } from '../../models/wizard.types';
import { Button } from '../../components/ui';

export default function FinalStepView(_: StepProps) {
  const { t } = useTranslation();
  const [euroscopeExists, setEuroscopeExists] = useState(false);

  useEffect(() => {
    window.electron.euroscope
      .exists()
      .then(setEuroscopeExists)
      .catch(() => setEuroscopeExists(false));
  }, []);

  const launchAndClose = () => {
    window.electron.euroscope.launch();
    window.electron.app.close();
  };

  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-8 py-8 text-center">
      <div className="flex items-center justify-center w-20 h-20 rounded-full bg-emerald-500/15 text-emerald-400">
        <SuccessCheckIcon />
      </div>

      <div className="max-w-sm">
        <h2 className="text-xl font-semibold font-akira text-zinc-100">
          {t('final.title')}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-zinc-400">
          {t('final.subtitle')}
        </p>
      </div>

      <div className="flex flex-row gap-2">
        {euroscopeExists && (
          <Button variant="primary" size="lg" onClick={launchAndClose}>
            {t('final.launch')}
            <HappyFaceIcon />
          </Button>
        )}
        <Button
          variant={euroscopeExists ? 'secondary' : 'primary'}
          size="lg"
          onClick={() => window.electron.app.close()}
        >
          {t('final.close')}
          <CloseIcon />
        </Button>
      </div>
    </div>
  );
}
