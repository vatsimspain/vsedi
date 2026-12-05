import type React from 'react';
import type { FontSize } from '../../const/fontSize';

export interface WizardFormData {
  cid: string;
  password: string;
  name: string;
  hoppieCode: string;
  rank: string;
  fontSize: FontSize;
  sectorsFolder: string;
  overwriteSettings: boolean;
  backupAndCleanSectors: boolean;
  keepWindowPositions: boolean;
  extras: string[];
  betaPassword: string;
}

export interface StepProps {
  formData: WizardFormData;
  setFormData: (data: Partial<WizardFormData>) => void;
  onNext: () => void;
  onBack: () => void;
  goTo: (stepId: string) => void;
  isFirst: boolean;
  isLast: boolean;
  ultraSecret?: boolean;
  betaMode?: boolean;
}

export interface WizardStep {
  id: string;
  title: string;
  component: React.FC<StepProps>;
}
