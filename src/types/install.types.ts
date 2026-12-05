import type { FontSize } from '../const/fontSize';

export interface InstallPayload {
  overwriteSettings: boolean;
  backupAndCleanSectors: boolean;
  keepWindowPositions: boolean;
  destFolder: string;
  name: string;
  cid: string;
  password: string;
  rank: string;
  hoppieCode: string;
  fontSize: FontSize;
  extras: string[];
  /** BETA channel password, entered via the hidden "Modo BETA" field. Empty/absent = normal public channel. */
  betaPassword?: string;
}

export interface SavedConfig {
  cid?: string;
  password?: string;
  name?: string;
  hoppieCode?: string;
  rank?: string;
  fontSize?: FontSize;
  sectorsFolder?: string;
  overwriteSettings?: boolean;
  backupAndCleanSectors?: boolean;
  keepWindowPositions?: boolean;
  euroscopePath?: string;
}

export interface OperationResult {
  success: boolean;
  error?: string;
}

export type InstallStage =
  | 'fetching'
  | 'downloading'
  | 'backup'
  | 'extracting'
  | 'extras'
  | 'done';

export type ExtraInstallStatus = 'running' | 'done' | 'error';

export interface InstallProgress {
  stage: InstallStage;
  percent: number;
  extraId?: string;
  extraStatus?: ExtraInstallStatus;
  extraError?: string;
}

export interface EuroscopeInfo {
  installed: boolean;
  exePath: string | null;
  version: string | null;
}

export interface EuroscopeInstallProgress {
  stage: 'downloading' | 'installing';
  percent: number;
}

export interface InstalledAirac {
  date: string;
  cycle: string;
}

/** Installed AIRAC cycles by FIR. */
export type InstalledAiracs = Record<string, InstalledAirac[]>;
