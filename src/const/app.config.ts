
export const RELEASE = {
  apiUrl:
    'https://api.github.com/repos/vatsimspain/Operaciones/releases/tags/vsedi',
  assets: {
    install: 'data_install.zip',
    update: 'data_update.zip',
    beta: 'beta_install.zip.enc',
    airacData: 'airacData.txt',
    vsediChangelog: 'vsedichangelog.md',
    sectorsChangelog: 'releasenotes.md',
  },
};

export const FIRS = ['GCCC', 'LECB', 'LECM'];

export const STALE_SECTOR_FILES = {
  extraPrefixes: ['LEXX'],
  extensions: ['.sct', '.ese', '.rwy'],
};

export const EUROSCOPE_VERSIONS = [
  {
    id: 'recommended',
    version: '3.2.3.2',
    descriptionKey: 'euroscope.version_recommended',
    url: 'https://euroscope.hu/install/EuroScopeSetup.3.2.3.2.msi',
    recommended: true,
  },
  {
    id: 'latest',
    version: '3.2.13',
    descriptionKey: 'euroscope.version_latest',
    url: 'https://euroscope.hu/install/EuroScopeSetup.3.2.13.msi',
    recommended: false,
  },
];

export const NETWORK = {
  userAgent: 'vsedi-installer',
  requestTimeoutMs: 30_000,
  downloadIdleTimeoutMs: 60_000,
  allowedTextSources: [
    { host: 'api.github.com', pathPrefix: '/repos/vatsimspain/' },
    { host: 'github.com', pathPrefix: '/vatsimspain/' },
  ],
};

export const LINKS = {
  website: 'https://vatsimspain.es',
  dashboard: 'https://dashboard.vatsimspain.es',
  discord: 'https://dashboard.vatsimspain.es',
  manual: 'https://biblioteca.vatsimspain.es/books/manuales/page/vsedi',
  githubRepo: 'https://github.com/vatsimspain/vsedi',
  openCollective: 'https://opencollective.com/vatsimspain',
  instagram: 'https://www.instagram.com/vatsimspain/',
  youtube: 'https://www.youtube.com/@vatsimspain',
  x: 'https://x.com/vatsimSpain',
  tiktok: 'https://www.tiktok.com/@vatsimspain.es',
};

export const CONTACT = {
  operations: 'operaciones@vatsimspain.es',
  webmaster: 'webmaster@vatsimspain.es',
};

export const STORAGE_KEYS = {
  language: 'vsedi_language',
  openSourceDismissedVersion: 'vsedi_opensource_dismissed_version',
};
