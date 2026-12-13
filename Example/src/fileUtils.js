import {Platform} from 'react-native';
import RNFS from 'react-native-fs';

// Valid 64x64 gradient-style PNG icon encoded in base64 for real image preview testing
const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAbElEQVR42u3QAQ0AAAjDMO5f' +
  '9HZwB9Ik0LZsAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4G0BNwAB9e4zTwAAAABJRU5ErkJggg==';

export const FILTER_PRESETS = [
  {id: 'all', label: 'All Files', android: '.*\\.*', ios: []},
  {
    id: 'images',
    label: 'Images',
    android: '.*\\.(jpg|jpeg|png|gif|webp)$',
    ios: ['public.image'],
  },
  {
    id: 'docs',
    label: 'Docs & JSON',
    android: '.*\\.(txt|md|json|csv|log|pdf)$',
    ios: ['public.text', 'public.json'],
  },
  {
    id: 'code',
    label: 'Code',
    android: '.*\\.(js|ts|java|kt|xml)$',
    ios: ['public.source-code'],
  },
];

export function getRootPresets() {
  const presets = [
    {id: 'docs', label: 'App Docs', path: RNFS.DocumentDirectoryPath},
    {id: 'cache', label: 'Cache', path: RNFS.CachesDirectoryPath},
  ];
  if (Platform.OS === 'android') {
    if (RNFS.ExternalDirectoryPath) {
      presets.push({
        id: 'ext',
        label: 'App External',
        path: RNFS.ExternalDirectoryPath,
      });
    }
    if (RNFS.DownloadDirectoryPath) {
      presets.push({
        id: 'downloads',
        label: 'Downloads',
        path: RNFS.DownloadDirectoryPath,
      });
    }
  }
  return presets;
}

export function formatBytes(bytes) {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) {
    return '0 B';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(value >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}

export function formatTimestamp(ms) {
  if (!ms) {
    return 'Unknown';
  }
  const date = new Date(ms);
  return date.toLocaleString();
}

export function isImageFile(ext = '', mimeType = '') {
  const normalized = ext.toLowerCase();
  return (
    mimeType.startsWith('image/') ||
    ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(normalized)
  );
}

export function isTextFile(ext = '', mimeType = '') {
  const normalized = ext.toLowerCase();
  return (
    mimeType.startsWith('text/') ||
    mimeType === 'application/json' ||
    mimeType === 'application/javascript' ||
    [
      'txt',
      'md',
      'json',
      'js',
      'ts',
      'java',
      'kt',
      'xml',
      'csv',
      'log',
      'gradle',
      'properties',
    ].includes(normalized)
  );
}

export function getFileBadge(ext = '', isDirectory = false) {
  if (isDirectory) {
    return {label: 'DIR', color: '#F59E0B', bg: '#451A03'};
  }
  const e = ext.toLowerCase();
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(e)) {
    return {label: 'IMG', color: '#38BDF8', bg: '#082F49'};
  }
  if (['json', 'xml', 'csv'].includes(e)) {
    return {label: e.toUpperCase(), color: '#A78BFA', bg: '#2E1065'};
  }
  if (['js', 'ts', 'java', 'kt'].includes(e)) {
    return {label: e.toUpperCase(), color: '#34D399', bg: '#064E3B'};
  }
  if (['txt', 'md', 'log', 'pdf'].includes(e)) {
    return {label: e.toUpperCase(), color: '#F472B6', bg: '#500724'};
  }
  return {label: e ? e.toUpperCase().slice(0, 4) : 'FILE', color: '#94A3B8', bg: '#1E293B'};
}

/**
 * Seeds a clean workspace of real files in the app's documents directory.
 */
export async function seedSampleWorkspace(baseDir = RNFS.DocumentDirectoryPath) {
  const sampleDir = `${baseDir}/workspace_samples`;
  await RNFS.mkdir(sampleDir);

  const files = [
    {
      path: `${baseDir}/README_DEMO.md`,
      encoding: 'utf8',
      content:
        '# VaultPicker Workspace\n\n' +
        'This file lives in the app private documents directory.\n' +
        'Select any file with the native Android MaterialFilePicker to inspect:\n' +
        '- MIME type (via Android MimeTypeMap)\n' +
        '- File permissions & size\n' +
        '- Native SHA-256 checksum (via java.security.MessageDigest)\n',
    },
    {
      path: `${baseDir}/app_config.json`,
      encoding: 'utf8',
      content: JSON.stringify(
        {
          app: 'VaultPicker',
          bridge: 'RNFileSelectorModule',
          platform: Platform.OS,
          features: ['MaterialFilePicker', 'SHA-256', 'MimeTypeMap', 'RNFS'],
        },
        null,
        2,
      ),
    },
    {
      path: `${sampleDir}/notes.txt`,
      encoding: 'utf8',
      content:
        'Android Native Module Checklist:\n' +
        '1. ReactContextBaseJavaModule\n' +
        '2. @ReactMethod with Promise & WritableMap\n' +
        '3. ActivityEventListener for picker result\n' +
        '4. Runtime permission check (READ_EXTERNAL_STORAGE)\n',
    },
    {
      path: `${sampleDir}/badge_preview.png`,
      encoding: 'base64',
      content: SAMPLE_PNG_BASE64,
    },
  ];

  await Promise.all(
    files.map(async f => {
      const exists = await RNFS.exists(f.path);
      if (!exists) {
        await RNFS.writeFile(f.path, f.content, f.encoding);
      }
    }),
  );
}
