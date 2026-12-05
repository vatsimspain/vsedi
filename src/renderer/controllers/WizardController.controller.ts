import { useState, useEffect, useRef } from 'react';
import { EXTRAS } from '../../const/extras.config';
import type { WizardFormData, WizardStep } from '../models/wizard.types';

const MANDATORY_EXTRAS = EXTRAS.filter((e) => e.mandatory).map((e) => e.id);

const DEFAULT_FORM: WizardFormData = {
  cid: '',
  password: '',
  name: '',
  hoppieCode: '',
  rank: '',
  fontSize: 'medium',
  sectorsFolder: '',
  // Full install (data_install.zip) by default. Checking the "update only"
  // box in ConfigStepView flips this to false to use data_update.zip instead.
  overwriteSettings: true,
  backupAndCleanSectors: true,
  keepWindowPositions: true,
  extras: MANDATORY_EXTRAS,
  betaPassword: '',
};

export function useWizardController(steps: WizardStep[]) {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormDataState] = useState<WizardFormData>(DEFAULT_FORM);

  useEffect(() => {
    window.electron.config
      .load()
      .then((s) => {
        setFormDataState((prev) => ({
          ...prev,
          ...(s.cid != null && { cid: s.cid }),
          ...(s.password != null && { password: s.password }),
          ...(s.name != null && { name: s.name }),
          ...(s.hoppieCode != null && { hoppieCode: s.hoppieCode }),
          ...(s.rank != null && { rank: s.rank }),
          ...(s.fontSize != null && { fontSize: s.fontSize }),
          ...(s.sectorsFolder != null && { sectorsFolder: s.sectorsFolder }),
          ...(s.overwriteSettings != null && {
            overwriteSettings: s.overwriteSettings,
          }),
          ...(s.keepWindowPositions != null && {
            keepWindowPositions: s.keepWindowPositions,
          }),
        }));
      })
      .catch(() => {});
  }, []);

  const setFormData = (partial: Partial<WizardFormData>) =>
    setFormDataState((prev) => ({ ...prev, ...partial }));

  const goNext = () => {
    setCurrentStep((s) => {
      const next = Math.min(s + 1, steps.length - 1);
      // Save form data when leaving the config step (index 3)
      if (s === 3) {
        window.electron.config.save(formData).catch(() => {});
      }
      return next;
    });
  };

  const jumpRef = useRef<{ from: number; to: number } | null>(null);

  const goTo = (stepId: string) => {
    const target = steps.findIndex((step) => step.id === stepId);
    if (target === -1) return;
    jumpRef.current = { from: currentStep, to: target };
    setCurrentStep(target);
  };

  const goBack = () => {
    const jump = jumpRef.current;
    jumpRef.current = null;
    setCurrentStep((s) =>
      jump && jump.to === s ? jump.from : Math.max(s - 1, 0),
    );
  };

  const goToStep = (index: number) => {
    if (index < 0 || index >= currentStep) return;
    jumpRef.current = null;
    setCurrentStep(index);
  };

  return {
    currentStep,
    formData,
    setFormData,
    goNext,
    goBack,
    goTo,
    goToStep,
  };
}
