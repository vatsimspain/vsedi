/* eslint global-require: off, no-console: off, promise/always-return: off */

/**
 * This module executes inside of electron's main process. You can start
 * electron renderer process from here and communicate with the other processes
 * through IPC.
 *
 * When running `npm run build` or `npm run build:main`, this file is compiled to
 * `./src/main.js` using webpack. This gives us some performance wins.
 */
import path from 'path';
import fs from 'fs';
import { spawn } from 'child_process';
import {
  app,
  BrowserWindow,
  shell,
  ipcMain,
  dialog,
  Notification,
  type MessageBoxSyncOptions,
} from 'electron';
import { autoUpdater } from 'electron-updater';
import log from 'electron-log';
import { NETWORK } from '../const/app.config';
import MenuBuilder from './menu';
import { setLanguage, t } from './i18n';
import type { EuroscopeInfo } from '../types/install.types';
import { execFileAsync, resolveHtmlPath } from './util';
import {
  runInstall,
  loadConfig,
  saveConfig,
  readConfig,
  get,
  scanInstalledAiracs,
  installEuroscopeMsi,
  isEuroscopeRunning,
  cleanupStaleTempFiles,
  openLogFolder,
} from './installHandler';

class AppUpdater {
  constructor() {
    log.transports.file.level = 'info';
    autoUpdater.logger = log;

    autoUpdater.on('update-available', (info) => {
      mainWindow?.webContents.send('update:available', info);
    });

    autoUpdater.on('download-progress', (progress) => {
      mainWindow?.webContents.send('update:progress', progress);
    });

    autoUpdater.on('update-downloaded', (info) => {
      mainWindow?.webContents.send('update:downloaded', info);
    });

    autoUpdater.on('error', (err) => {
      log.error('Auto-updater error:', err);
      mainWindow?.webContents.send('update:error', err.message);
    });

    autoUpdater.checkForUpdates();
  }
}

let mainWindow: BrowserWindow | null = null;

ipcMain.handle('install:run', runInstall);
ipcMain.handle('config:load', loadConfig);
ipcMain.handle('config:save', saveConfig);
ipcMain.handle('airac:scan', scanInstalledAiracs);

ipcMain.handle('sectors:openFolder', async () => {
  const folder = readConfig().sectorsFolder;
  if (!folder || !fs.existsSync(folder)) return false;
  const error = await shell.openPath(folder);
  return error === '';
});

// `net session` only succeeds from an elevated process
const isRunningAsAdmin: Promise<boolean> =
  process.platform !== 'win32'
    ? Promise.resolve(true)
    : execFileAsync('net', ['session'], { windowsHide: true }).then(
        () => true,
        () => false,
      );

ipcMain.handle('app:isAdmin', () => isRunningAsAdmin);

ipcMain.handle('app:openLogFolder', () => openLogFolder());

ipcMain.on('app:setLanguage', (_event, language: unknown) => {
  setLanguage(language);
});

ipcMain.on('app:close', () => {
  mainWindow?.close();
});

const TASKBAR_MODES = ['normal', 'paused', 'error'] as const;
type TaskbarMode = (typeof TASKBAR_MODES)[number];
let clearTaskbarOnFocus = false;

ipcMain.on(
  'app:setTaskbarProgress',
  (_event, value: unknown, mode: unknown = 'normal') => {
    if (!mainWindow || typeof value !== 'number' || !Number.isFinite(value)) {
      return;
    }
    clearTaskbarOnFocus = false;
    const safeMode: TaskbarMode = TASKBAR_MODES.includes(mode as TaskbarMode)
      ? (mode as TaskbarMode)
      : 'normal';
    mainWindow.setProgressBar(value < 0 ? -1 : Math.min(value, 1), {
      mode: safeMode,
    });
  },
);

ipcMain.on('app:installFinished', (_event, success: unknown) => {
  if (!mainWindow) return;
  const ok = success === true;

  if (ok || mainWindow.isFocused()) {
    mainWindow.setProgressBar(-1);
    if (mainWindow.isFocused()) return;
  } else {
    mainWindow.setProgressBar(1, { mode: 'error' });
    clearTaskbarOnFocus = true;
  }

  mainWindow.flashFrame(true);
  if (Notification.isSupported()) {
    const notification = new Notification({
      title: t(ok ? 'install_done_title' : 'install_error_title'),
      body: t(ok ? 'install_done_body' : 'install_error_body'),
    });
    notification.on('click', () => {
      if (!mainWindow) return;
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    });
    notification.show();
  }
});

ipcMain.on('update:install', () => {
  autoUpdater.quitAndInstall();
});

const EUROSCOPE_FALLBACK = path.join(
  process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)',
  'EuroScope',
  'EuroScope.exe',
);

const EUROSCOPE_UNINSTALL_KEYS = [
  'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\{311B700B-A574-47EE-ACE0-D8F0C14F25D4}',
  'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\EuroScope_is1',
  'HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\EuroScope_is1',
];

function findEuroscopeExePath(): string | null {
  const saved = readConfig().euroscopePath;
  return saved && fs.existsSync(saved) ? saved : null;
}

async function getEuroscopeVersion(): Promise<string | null> {
  const versions = await Promise.all(
    EUROSCOPE_UNINSTALL_KEYS.map((key) =>
      execFileAsync('reg', ['query', key, '/v', 'DisplayVersion'], {
        encoding: 'utf8',
        timeout: 2000,
        windowsHide: true,
      }).then(
        ({ stdout }) =>
          stdout.match(/DisplayVersion\s+REG_SZ\s+(.+)/)?.[1].trim() ?? null,
        () => null,
      ),
    ),
  );
  return versions.find((version) => version !== null) ?? null;
}

ipcMain.handle('euroscope:exists', () => findEuroscopeExePath() !== null);

ipcMain.handle('euroscope:getInfo', async (): Promise<EuroscopeInfo> => {
  const exePath = findEuroscopeExePath();
  if (!exePath) return { installed: false, exePath: null, version: null };
  return { installed: true, exePath, version: await getEuroscopeVersion() };
});

ipcMain.handle('euroscope:installMsi', installEuroscopeMsi);

ipcMain.handle('euroscope:isRunning', () => isEuroscopeRunning());

ipcMain.handle('euroscope:browse', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    title: t('select_euroscope_title'),
    properties: ['openFile'],
    filters: [{ name: 'EuroScope', extensions: ['exe'] }],
    defaultPath: process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)',
  });
  return result.canceled ? null : (result.filePaths[0] ?? null);
});

ipcMain.on('euroscope:launch', () => {
  const exePath = findEuroscopeExePath() ?? EUROSCOPE_FALLBACK;
  if (path.basename(exePath).toLowerCase() !== 'euroscope.exe') return;
  if (!fs.existsSync(exePath)) return;
  const child = spawn(exePath, [], { detached: true, stdio: 'ignore' });
  child.on('error', () => {});
  child.unref();
});

function isAllowedTextUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    url.protocol === 'https:' &&
    !url.username &&
    !url.password &&
    !url.port &&
    NETWORK.allowedTextSources.some(
      ({ host, pathPrefix }) =>
        url.hostname === host &&
        url.pathname.toLowerCase().startsWith(pathPrefix),
    )
  );
}

ipcMain.handle('http:getText', async (_event, url: unknown) => {
  if (!isAllowedTextUrl(url)) {
    log.warn(`Blocked http:getText request to a non-allowed URL: ${url}`);
    throw new Error(t('url_not_allowed'));
  }
  const buf = await get(url);
  return buf.toString('utf-8');
});

ipcMain.handle('dialog:openFolder', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: t('select_sectors_folder_title'),
  });
  if (result.canceled) return null;
  return result.filePaths[0] ?? null;
});

if (process.env.NODE_ENV === 'production') {
  const sourceMapSupport = require('source-map-support');
  sourceMapSupport.install();
}

const isDebug =
  process.env.NODE_ENV === 'development' || process.env.DEBUG_PROD === 'true';

if (isDebug) {
  require('electron-debug').default();
}

const installExtensions = async () => {
  const installer = require('electron-devtools-installer');
  const forceDownload = !!process.env.UPGRADE_EXTENSIONS;
  const extensions = ['REACT_DEVELOPER_TOOLS'];

  return installer
    .default(
      extensions.map((name) => installer[name]),
      forceDownload,
    )
    .catch(console.log);
};

const createWindow = async () => {
  if (isDebug) {
    await installExtensions();
  }

  const RESOURCES_PATH = app.isPackaged
    ? path.join(process.resourcesPath, 'assets')
    : path.join(__dirname, '../../assets');

  const getAssetPath = (...paths: string[]): string => {
    return path.join(RESOURCES_PATH, ...paths);
  };

  mainWindow = new BrowserWindow({
    show: false,
    width: 1444,
    height: 920,
    icon: getAssetPath('icon.png'),
    webPreferences: {
      preload: app.isPackaged
        ? path.join(__dirname, 'preload.js')
        : path.join(__dirname, '../../.erb/dll/preload.js'),
    },
  });

  mainWindow.loadURL(resolveHtmlPath('index.html'));

  mainWindow.on('ready-to-show', () => {
    if (!mainWindow) {
      throw new Error('"mainWindow" is not defined');
    }
    if (process.env.START_MINIMIZED) {
      mainWindow.minimize();
    } else {
      mainWindow.show();
    }
  });

  mainWindow.on('focus', () => {
    if (!mainWindow) return;
    mainWindow.flashFrame(false);
    if (clearTaskbarOnFocus) {
      clearTaskbarOnFocus = false;
      mainWindow.setProgressBar(-1);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.on('will-prevent-unload', (event) => {
    const options: MessageBoxSyncOptions = {
      type: 'warning',
      title: t('close_during_install_title'),
      message: t('close_during_install_message'),
      detail: t('close_during_install_detail'),
      buttons: [
        t('close_during_install_keep'),
        t('close_during_install_close'),
      ],
      defaultId: 0,
      cancelId: 0,
      noLink: true,
    };
    const choice = mainWindow
      ? dialog.showMessageBoxSync(mainWindow, options)
      : dialog.showMessageBoxSync(options);
    if (choice === 1) {
      log.warn('User closed the app while an installation was in progress.');
      event.preventDefault();
    }
  });

  const menuBuilder = new MenuBuilder(mainWindow);
  menuBuilder.buildMenu();

  // Open urls in the user's browser
  mainWindow.webContents.setWindowOpenHandler((edata) => {
    shell.openExternal(edata.url);
    return { action: 'deny' };
  });

  // Remove this if your app does not use auto updates
  // eslint-disable-next-line
  new AppUpdater();
};

/**
 * Add event listeners...
 */

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.on('window-all-closed', () => {
    // Respect the OSX convention of having the application in memory even
    // after all windows have been closed
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app
    .whenReady()
    .then(() => {
      if (process.platform === 'win32') {
        app.setAppUserModelId('org.vatsimspain.vsedi');
      }
      createWindow();
      cleanupStaleTempFiles();
      app.on('activate', () => {
        // On macOS it's common to re-create a window in the app when the
        // dock icon is clicked and there are no other windows open.
        if (mainWindow === null) createWindow();
      });
    })
    .catch(console.log);
}
