import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { CONTACT, LINKS } from '../../const/app.config';
import type { StepProps, WizardStep } from '../models/wizard.types';
import StepIndicator from '../components/StepIndicator.component';
import UpdateBanner from '../components/UpdateBanner.component';
import OpenSourceBanner from '../components/OpenSourceBanner.component';
import AdminBanner from '../components/AdminBanner.component';
import LanguageToggle from '../components/LanguageToggle.component';
import WhiteLogo from '../../../assets/logo/WhiteLogo.png';
import WhiteLogoAlt from '../../../assets/logo/WhiteLogoAlt.png';
import WhiteLogoBeta from '../../../assets/logo/WhiteLogoBeta.png';
import Discord from '../../../assets/media/discord.png';
import Instagram from '../../../assets/media/ig.png';
import YouTube from '../../../assets/media/yt.png';
import X from '../../../assets/media/x.png';
import TikTok from '../../../assets/media/tik-tok.png';
import GitHub from '../../../assets/media/gh.png';
import OpenCollective from '../../../assets/media/oc.png';
import Bg1 from '../../../assets/bg/1.png';
import Bg2 from '../../../assets/bg/2.png';
import Bg3 from '../../../assets/bg/3.png';
import Bg4 from '../../../assets/bg/4.png';
import Bg5 from '../../../assets/bg/5.png';
import Bg6 from '../../../assets/bg/6.png';
import Bg7 from '../../../assets/bg/7.png';

const backgrounds = [Bg1, Bg2, Bg3, Bg4, Bg5, Bg6, Bg7];

type Props = {
  steps: WizardStep[];
  currentStep: number;
  stepProps: StepProps;
  onSelectStep?: (index: number) => void;
};

export default function WizardView({
  steps,
  currentStep,
  stepProps,
  onSelectStep,
}: Props) {
  const { t } = useTranslation();
  const [ultraSecret, setUltraSecret] = useState(false);
  const [betaMode, setBetaMode] = useState(false);
  const StepComponent = steps[currentStep].component;

  const version = require('../../../package.json').version || 'Local';

  useEffect(() => {
    window.electron.ultraSecret.onChange((enabled) => setUltraSecret(enabled));
    window.electron.betaMode.onChange((enabled) => setBetaMode(enabled));
  }, []);

  return (
    <div className="relative flex flex-col h-screen">
      {backgrounds.map((bg, i) => (
        <div
          key={i}
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            backgroundImage: `url(${bg})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: i === currentStep ? 1 : 0,
          }}
        />
      ))}
      <UpdateBanner />
      <OpenSourceBanner />
      <div className="absolute inset-0 bg-black/70" />
      <div className="relative flex flex-col flex-1 overflow-hidden">
        <AdminBanner />
        <div className="flex items-center justify-between flex-shrink-0 gap-6 px-8 py-5">
          <img
            src={
              ultraSecret ? WhiteLogoAlt : betaMode ? WhiteLogoBeta : WhiteLogo
            }
            alt="VSEDI Logo"
            className="w-32 shrink-0"
          />
          <StepIndicator
            steps={steps}
            current={currentStep}
            onSelect={onSelectStep}
          />
          <LanguageToggle />
        </div>

        <div
          className="flex flex-col flex-1 px-8 pt-4 pb-6 overflow-y-auto animate-fade-in"
          key={currentStep}
        >
          <StepComponent
            {...stepProps}
            ultraSecret={ultraSecret}
            betaMode={betaMode}
          />
        </div>
      </div>

      <div className="relative flex items-center justify-between flex-shrink-0 w-full px-4 py-2 text-xs bg-black/30">
        <div className="flex items-center gap-2 opacity-80">
          <a href={LINKS.githubRepo} target="_blank" rel="noopener noreferrer">
            <img
              src={GitHub}
              alt="GitHub Logo"
              className="w-6 hover:cursor-pointer hover:scale-105"
            />
          </a>
          <a href={LINKS.discord} target="_blank" rel="noopener noreferrer">
            <img
              src={Discord}
              alt="Discord Logo"
              className="w-8 hover:cursor-pointer hover:scale-105"
            />
          </a>
          <a href={LINKS.instagram} target="_blank" rel="noopener noreferrer">
            <img
              src={Instagram}
              alt="Instagram Logo"
              className="w-6 hover:cursor-pointer hover:scale-105"
            />
          </a>
          <a href={LINKS.youtube} target="_blank" rel="noopener noreferrer">
            <img
              src={YouTube}
              alt="YouTube Logo"
              className="w-6 hover:cursor-pointer hover:scale-105"
            />
          </a>
          <a href={LINKS.x} target="_blank" rel="noopener noreferrer">
            <img
              src={X}
              alt="X Logo"
              className="w-6 hover:cursor-pointer hover:scale-105"
            />
          </a>
          <a href={LINKS.tiktok} target="_blank" rel="noopener noreferrer">
            <img
              src={TikTok}
              alt="TikTok Logo"
              className="w-6 hover:cursor-pointer hover:scale-105"
            />
          </a>
          <a
            href={LINKS.openCollective}
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              src={OpenCollective}
              alt="Open Collective Logo"
              className="w-6 hover:cursor-pointer hover:scale-105"
            />
          </a>
        </div>
        <p className="absolute -translate-x-1/2 left-1/2 text-zinc-400">
          ©{' '}
          <a
            href={LINKS.website}
            target="_blank"
            rel="noopener noreferrer"
            className="underline text-zinc-200 hover:text-white"
          >
            VATSIM Spain 2026
          </a>{' '}
          - {t('footer.made_with')}
        </p>
        <div className="flex flex-row items-center gap-2">
          <a
            href={`mailto:${CONTACT.operations}`}
            className="underline text-zinc-200 hover:text-white"
          >
            {CONTACT.operations}
          </a>
          <span className="text-zinc-600">|</span>
          <span className="text-zinc-500 tabular-nums">v{version}</span>
        </div>
      </div>
    </div>
  );
}
