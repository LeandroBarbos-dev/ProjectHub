const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const LOCAL = process.env.LOCALAPPDATA || '';
const PROG = process.env.ProgramFiles || 'C:\\Program Files';
const PROG86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';

function findFirstExisting(paths) {
  for (const p of paths) {
    if (p && fs.existsSync(p)) return p;
  }
  return null;
}

function findInJetBrains(prefix, exeName) {
  const dirs = [path.join(PROG, 'JetBrains'), path.join(LOCAL, 'Programs')];
  for (const base of dirs) {
    if (!fs.existsSync(base)) continue;
    try {
      for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
        if (entry.isDirectory() && entry.name.toLowerCase().startsWith(prefix.toLowerCase())) {
          const candidate = path.join(base, entry.name, 'bin', exeName);
          if (fs.existsSync(candidate)) return candidate;
        }
      }
    } catch {
      // ignore
    }
  }
  return null;
}

function findOnPath(cmd) {
  if (!cmd) return null;
  try {
    const out = execFileSync('where.exe', [cmd], { windowsHide: true, timeout: 1500, stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .split(/\r?\n/)[0]
      .trim();
    return out && fs.existsSync(out) ? out : null;
  } catch {
    return null;
  }
}

const KNOWN_EDITORS = [
  {
    id: 'antigravity',
    name: 'Antigravity',
    cli: 'agy',
    detect: () =>
      findFirstExisting([
        path.join(LOCAL, 'Programs', 'Antigravity IDE', 'Antigravity IDE.exe'),
        path.join(LOCAL, 'Programs', 'antigravity', 'Antigravity.exe'),
      ]) || findOnPath('agy'),
  },
  {
    id: 'vscode',
    name: 'VS Code',
    cli: 'code',
    detect: () =>
      findFirstExisting([
        path.join(LOCAL, 'Programs', 'Microsoft VS Code', 'Code.exe'),
        path.join(PROG, 'Microsoft VS Code', 'Code.exe'),
      ]) || findOnPath('code'),
  },
  {
    id: 'cursor',
    name: 'Cursor',
    cli: 'cursor',
    detect: () =>
      findFirstExisting([
        path.join(LOCAL, 'Programs', 'cursor', 'Cursor.exe'),
        path.join(LOCAL, 'Programs', 'Cursor', 'Cursor.exe'),
      ]) || findOnPath('cursor'),
  },
  {
    id: 'windsurf',
    name: 'Windsurf',
    cli: 'windsurf',
    detect: () =>
      findFirstExisting([path.join(LOCAL, 'Programs', 'Windsurf', 'Windsurf.exe')]) || findOnPath('windsurf'),
  },
  {
    id: 'trae',
    name: 'Trae',
    cli: 'trae',
    detect: () => findFirstExisting([path.join(LOCAL, 'Programs', 'Trae', 'Trae.exe')]) || findOnPath('trae'),
  },
  {
    id: 'intellij',
    name: 'IntelliJ IDEA',
    cli: 'idea',
    detect: () => findInJetBrains('IntelliJ IDEA', 'idea64.exe') || findOnPath('idea'),
  },
  {
    id: 'pycharm',
    name: 'PyCharm',
    cli: 'pycharm',
    detect: () => findInJetBrains('PyCharm', 'pycharm64.exe') || findOnPath('pycharm'),
  },
  {
    id: 'webstorm',
    name: 'WebStorm',
    cli: 'webstorm',
    detect: () => findInJetBrains('WebStorm', 'webstorm64.exe') || findOnPath('webstorm'),
  },
  {
    id: 'goland',
    name: 'GoLand',
    cli: 'goland',
    detect: () => findInJetBrains('GoLand', 'goland64.exe') || findOnPath('goland'),
  },
  {
    id: 'android-studio',
    name: 'Android Studio',
    cli: 'studio',
    detect: () =>
      findFirstExisting([path.join(PROG, 'Android', 'Android Studio', 'bin', 'studio64.exe')]) || findOnPath('studio'),
  },
  {
    id: 'sublime',
    name: 'Sublime Text',
    cli: 'subl',
    detect: () =>
      findFirstExisting([
        path.join(PROG, 'Sublime Text', 'subl.exe'),
        path.join(PROG, 'Sublime Text 3', 'subl.exe'),
      ]) || findOnPath('subl'),
  },
  {
    id: 'zed',
    name: 'Zed',
    cli: 'zed',
    detect: () => findFirstExisting([path.join(LOCAL, 'Programs', 'Zed', 'Zed.exe')]) || findOnPath('zed'),
  },
  {
    id: 'notepadpp',
    name: 'Notepad++',
    cli: '',
    detect: () =>
      findFirstExisting([
        path.join(PROG, 'Notepad++', 'notepad++.exe'),
        path.join(PROG86, 'Notepad++', 'notepad++.exe'),
      ]),
  },
];

let cachedEditors = null;

function detectInstalledEditors(forceRefresh = false) {
  if (cachedEditors && !forceRefresh) return cachedEditors;
  cachedEditors = KNOWN_EDITORS.map((ed) => {
    const exePath = ed.detect();
    return {
      id: ed.id,
      name: ed.name,
      cli: ed.cli,
      installed: Boolean(exePath),
      exePath: exePath || '',
    };
  });
  return cachedEditors;
}

function openWithEditor(projectPath, editorId, customEditors = []) {
  const detected = detectInstalledEditors(false);
  const all = [
    ...detected,
    ...(customEditors || []).map((c) => ({
      id: c.id,
      name: c.name,
      cli: '',
      installed: Boolean(c.exePath && fs.existsSync(c.exePath)),
      exePath: c.exePath || '',
    })),
  ];

  const target = all.find((e) => e.id === editorId);
  if (!target) return { ok: false, error: 'Editor não encontrado.' };

  if (target.exePath && fs.existsSync(target.exePath)) {
    const isCmd = /\.(cmd|bat)$/i.test(target.exePath);
    const child = spawn(target.exePath, [projectPath], {
      detached: true,
      stdio: 'ignore',
      shell: isCmd,
      windowsHide: isCmd,
    });
    child.unref();
    return { ok: true };
  }

  if (target.cli) {
    const child = spawn(target.cli, [projectPath], {
      detached: true,
      stdio: 'ignore',
      shell: true,
      windowsHide: true,
    });
    child.unref();
    return { ok: true };
  }

  return { ok: false, error: `${target.name} não encontrado neste PC.` };
}

module.exports = { detectInstalledEditors, openWithEditor };
