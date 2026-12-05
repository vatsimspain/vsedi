// Disable no-unused-vars, broken for spread args
/* eslint no-unused-vars: off */
import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';
import type {
  EuroscopeInfo,
  EuroscopeInstallProgress,
  InstalledAiracs,
  InstallPayload,
  OperationResult,
  SavedConfig,
} from '../types/install.types';

export type Channels =
  | 'install:progress'
  | 'euroscope:install:progress'
  | 'ultra:secret'
  | 'beta:secret';

const electronHandler = {
  ipcRenderer: {
    on(channel: Channels, func: (...args: unknown[]) => void) {
      const subscription = (_event: IpcRendererEvent, ...args: unknown[]) =>
        func(...args);
      ipcRenderer.on(channel, subscription);

      return () => {
        ipcRenderer.removeListener(channel, subscription);
      };
    },
  },
  dialog: {
    openFolder: (): Promise<string | null> =>
      ipcRenderer.invoke('dialog:openFolder'),
  },
  install: {
    run: (payload: InstallPayload): Promise<OperationResult> =>
      ipcRenderer.invoke('install:run', payload),
  },
  config: {
    load: (): Promise<SavedConfig> => ipcRenderer.invoke('config:load'),
    save: (data: Partial<SavedConfig>): Promise<void> =>
      ipcRenderer.invoke('config:save', data),
  },
  app: {
    close: () => ipcRenderer.send('app:close'),
    setLanguage: (language: string) =>
      ipcRenderer.send('app:setLanguage', language),
    isAdmin: (): Promise<boolean> => ipcRenderer.invoke('app:isAdmin'),
    openLogFolder: (): Promise<OperationResult> =>
      ipcRenderer.invoke('app:openLogFolder'),
    setTaskbarProgress: (
      value: number,
      mode: 'normal' | 'paused' | 'error' = 'normal',
    ) => ipcRenderer.send('app:setTaskbarProgress', value, mode),
    installFinished: (success: boolean) =>
      ipcRenderer.send('app:installFinished', success),
  },
  update: {
    onAvailable: (func: (info: unknown) => void) =>
      ipcRenderer.on('update:available', (_event, info) => func(info)),
    onProgress: (func: (progress: unknown) => void) =>
      ipcRenderer.on('update:progress', (_event, progress) => func(progress)),
    onDownloaded: (func: (info: unknown) => void) =>
      ipcRenderer.on('update:downloaded', (_event, info) => func(info)),
    onError: (func: (message: string) => void) =>
      ipcRenderer.on('update:error', (_event, message) => func(message)),
    install: () => ipcRenderer.send('update:install'),
  },
  euroscope: {
    exists: (): Promise<boolean> => ipcRenderer.invoke('euroscope:exists'),
    getInfo: (): Promise<EuroscopeInfo> =>
      ipcRenderer.invoke('euroscope:getInfo'),
    installMsi: (url: string): Promise<OperationResult> =>
      ipcRenderer.invoke('euroscope:installMsi', url),
    onInstallProgress: (func: (data: EuroscopeInstallProgress) => void) => {
      const handler = (
        _event: IpcRendererEvent,
        data: EuroscopeInstallProgress,
      ) => func(data);
      ipcRenderer.on('euroscope:install:progress', handler);
      return () =>
        ipcRenderer.removeListener('euroscope:install:progress', handler);
    },
    launch: () => ipcRenderer.send('euroscope:launch'),
    browse: (): Promise<string | null> =>
      ipcRenderer.invoke('euroscope:browse'),
    isRunning: (): Promise<boolean> =>
      ipcRenderer.invoke('euroscope:isRunning'),
  },
  http: {
    getText: (url: string): Promise<string> =>
      ipcRenderer.invoke('http:getText', url),
  },
  airac: {
    scan: (folder: string): Promise<InstalledAiracs> =>
      ipcRenderer.invoke('airac:scan', folder),
  },
  sectors: {
    openFolder: (): Promise<boolean> =>
      ipcRenderer.invoke('sectors:openFolder'),
  },
  ultraSecret: {
    onChange: (func: (enabled: boolean) => void) =>
      ipcRenderer.on('ultra:secret', (_event, enabled) =>
        func(enabled as boolean),
      ),
  },
  betaMode: {
    onChange: (func: (enabled: boolean) => void) =>
      ipcRenderer.on('beta:secret', (_event, enabled) =>
        func(enabled as boolean),
      ),
  },
};

contextBridge.exposeInMainWorld('electron', electronHandler);

export type ElectronHandler = typeof electronHandler;
