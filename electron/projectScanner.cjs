const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

const IGNORED_DIRS = new Set(['node_modules', '.git', '.venv', 'venv', '__pycache__', '.vscode']);

const PROJECT_MARKER_NAMES = new Set([
  '.git',
  'package.json',
  'requirements.txt',
  'pyproject.toml',
  'go.mod',
  'pom.xml',
  'cargo.toml',
  'composer.json',
  'gemfile',
  'makefile',
  'cmakelists.txt',
  '.projecthub',
  'dockerfile',
  'docker-compose.yml',
  'docker-compose.yaml',
  'compose.yml',
  'compose.yaml',
  'firebase.json',
  'vite.config.js',
  'vite.config.ts',
  'next.config.js',
  'next.config.mjs',
  'tsconfig.json',
  'angular.json',
  'index.html',
  'main.py',
  'app.py',
  'manage.py',
  'index.js',
  'server.js',
]);

function listVisibleSubdirs(entries) {
  return entries.filter((e) => e.isDirectory() && !IGNORED_DIRS.has(e.name) && !e.name.startsWith('.'));
}

function hasProjectMarkers(entries) {
  return entries.some((entry) => {
    const lower = entry.name.toLowerCase();
    if (PROJECT_MARKER_NAMES.has(lower)) return true;
    return entry.isFile() && /\.(sln|csproj|xcodeproj|py|js|ts|jsx|tsx|go|rs|java|c|cpp|php|rb|html)$/i.test(lower);
  });
}

const PALETTE = [
  '#6366f1', // Indigo
  '#ec4899', // Pink
  '#14b8a6', // Teal
  '#f59e0b', // Amber
  '#3b82f6', // Blue
  '#8b5cf6', // Violet
  '#10b981', // Emerald
  '#f43f5e', // Rose
  '#06b6d4', // Cyan
  '#f97316', // Orange
];

function hashColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

async function runGit(cwd, args) {
  try {
    const { stdout } = await execFileAsync('git', args, {
      cwd,
      timeout: 4000,
      windowsHide: true,
    });
    return stdout.trim();
  } catch {
    return null;
  }
}

function normalizeGitRemoteToWebUrl(remoteUrl) {
  if (!remoteUrl) return null;
  let url = remoteUrl.trim();
  if (url.startsWith('git@')) {
    url = url.replace(/^git@([^:]+):/, 'https://$1/');
  }
  url = url.replace(/\.git$/i, '');
  if (/^https?:\/\//i.test(url)) return url;
  return null;
}

async function detectGitInfo(projectPath) {
  const gitDir = path.join(projectPath, '.git');
  if (!fs.existsSync(gitDir)) {
    return { isGit: false };
  }

  // porcelain=v2 --branch gives branch, ahead/behind, and dirty files in 1 single git call
  const [statusV2Raw, lastCommitRaw, remoteRaw] = await Promise.all([
    runGit(projectPath, ['status', '--porcelain=v2', '--branch']),
    runGit(projectPath, ['log', '-1', '--format=%h|%s|%cr']),
    runGit(projectPath, ['remote', 'get-url', 'origin']),
  ]);

  let branch = 'HEAD';
  let ahead = 0;
  let behind = 0;
  let dirtyCount = 0;

  if (statusV2Raw) {
    for (const line of statusV2Raw.split(/\r?\n/)) {
      if (!line) continue;
      if (line.startsWith('# branch.head ')) {
        branch = line.slice('# branch.head '.length).trim() || 'HEAD';
      } else if (line.startsWith('# branch.ab ')) {
        const m = line.match(/\+(\d+)\s+-(\d+)/);
        if (m) {
          ahead = parseInt(m[1], 10) || 0;
          behind = parseInt(m[2], 10) || 0;
        }
      } else if (!line.startsWith('#')) {
        dirtyCount += 1;
      }
    }
  }

  let lastCommit = null;
  if (lastCommitRaw) {
    const [hash, message, timeAgo] = lastCommitRaw.split('|');
    lastCommit = { hash, message, timeAgo };
  }

  return {
    isGit: true,
    branch,
    dirtyCount,
    ahead,
    behind,
    remoteUrl: normalizeGitRemoteToWebUrl(remoteRaw),
    lastCommit,
  };
}

function detectStackAndScripts(projectPath, entries) {
  const names = new Set(entries.map((e) => e.name.toLowerCase()));
  const detected = [];
  let npmScripts = [];
  let pkgVersion = '';

  if (names.has('package.json')) {
    detected.push('Node.js');
    try {
      const pkg = JSON.parse(fs.readFileSync(path.join(projectPath, 'package.json'), 'utf8'));
      if (pkg.version) pkgVersion = `v${pkg.version}`;
      const deps = { ...pkg.dependencies, ...pkg.devDependencies };
      if (deps.electron) detected.push('Electron');
      if (deps.react) detected.push('React');
      if (deps.next) detected.push('Next.js');
      if (deps.vite) detected.push('Vite');
      if (deps.tailwindcss) detected.push('Tailwind');
      if (pkg.scripts && typeof pkg.scripts === 'object') {
        npmScripts = Object.entries(pkg.scripts)
          .slice(0, 10)
          .map(([name, command]) => ({ name, command: String(command || '') }));
      }
    } catch {
      // Ignore malformed package.json
    }
  }

  if (names.has('tsconfig.json')) {
    detected.push('TypeScript');
  }
  if (names.has('go.mod') || [...names].some((n) => n.endsWith('.go'))) {
    detected.push('Go');
  }
  if (names.has('dockerfile') || names.has('docker-compose.yml') || names.has('docker-compose.yaml')) {
    detected.push('Docker');
  }
  if (names.has('firebase.json') || names.has('.firebaserc')) {
    detected.push('Firebase');
  }
  if (names.has('requirements.txt') || names.has('pyproject.toml') || [...names].some((n) => n.endsWith('.py'))) {
    detected.push('Python');
  }
  if ([...names].some((n) => n.endsWith('.c') || n.endsWith('.cpp') || n.endsWith('.h'))) {
    detected.push('C/C++');
  }
  if (names.has('index.html') || [...names].some((n) => n.endsWith('.html'))) {
    detected.push('HTML/CSS');
  }
  if (names.has('pom.xml') || [...names].some((n) => n.endsWith('.java'))) {
    detected.push('Java');
  }

  return {
    stack: [...new Set(detected)].slice(0, 5),
    npmScripts,
    pkgVersion,
  };
}

function readReadmeContent(projectPath) {
  try {
    const entries = fs.readdirSync(projectPath, { withFileTypes: true });
    const readmeEntry = entries.find((e) => e.isFile() && /^readme(\.md|\.txt)?$/i.test(e.name));
    if (!readmeEntry) return null;
    return fs.readFileSync(path.join(projectPath, readmeEntry.name), 'utf8');
  } catch {
    return null;
  }
}

function resolveProjectAsset(projectPath, value) {
  if (!value || typeof value !== 'string') return '';
  if (value.startsWith('.projecthub/') || value.startsWith('.projecthub\\')) {
    const abs = path.join(projectPath, value);
    if (fs.existsSync(abs)) {
      return `hub://local-asset/?p=${encodeURIComponent(abs)}`;
    }
    return '';
  }
  return value;
}

function readLocalProjectMeta(projectPath) {
  const localFile = path.join(projectPath, '.projecthub', 'project.json');
  if (!fs.existsSync(localFile)) return null;
  try {
    return JSON.parse(fs.readFileSync(localFile, 'utf8'));
  } catch {
    return null;
  }
}

function isProjectHubGitIgnored(projectPath) {
  const gitignorePath = path.join(projectPath, '.gitignore');
  if (!fs.existsSync(gitignorePath)) return false;
  try {
    const content = fs.readFileSync(gitignorePath, 'utf8');
    return content.split(/\r?\n/).some((line) => {
      const trimmed = line.trim();
      return trimmed === '.projecthub' || trimmed === '.projecthub/' || trimmed === '/.projecthub' || trimmed === '/.projecthub/';
    });
  } catch {
    return false;
  }
}

function parseEnvKeys(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const keys = [];
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const clean = line.startsWith('export ') ? line.slice(7).trim() : line;
      const eqIdx = clean.indexOf('=');
      if (eqIdx > 0) {
        const key = clean.slice(0, eqIdx).trim();
        if (key) keys.push(key);
      }
    }
    return [...new Set(keys)];
  } catch {
    return [];
  }
}

function isEnvFileGitIgnored(projectPath) {
  const gitignorePath = path.join(projectPath, '.gitignore');
  if (!fs.existsSync(gitignorePath)) return false;
  try {
    const content = fs.readFileSync(gitignorePath, 'utf8');
    return content.split(/\r?\n/).some((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return false;
      return (
        trimmed === '.env' ||
        trimmed === '/.env' ||
        trimmed === '.env*' ||
        trimmed === '.env.*' ||
        trimmed === '*.env'
      );
    });
  } catch {
    return false;
  }
}

function detectEnvHealth(projectPath, entries, isGit) {
  const exampleCandidates = ['.env.example', '.env.sample', '.env.template'];
  const exampleEntry = entries.find((e) => e.isFile() && exampleCandidates.includes(e.name.toLowerCase()));
  const envEntry = entries.find((e) => e.isFile() && e.name.toLowerCase() === '.env');
  const hasEnv = Boolean(envEntry);
  const hasExample = Boolean(exampleEntry);

  let missingKeys = [];
  if (hasExample) {
    const exampleKeys = parseEnvKeys(path.join(projectPath, exampleEntry.name));
    const envKeys = hasEnv ? new Set(parseEnvKeys(path.join(projectPath, envEntry.name))) : new Set();
    missingKeys = exampleKeys.filter((k) => !envKeys.has(k));
  }

  const envNotIgnored = hasEnv && isGit ? !isEnvFileGitIgnored(projectPath) : false;

  return {
    hasEnv,
    hasExample,
    exampleFile: exampleEntry ? exampleEntry.name : '',
    missingKeys,
    missingCount: missingKeys.length,
    envNotIgnored,
  };
}

async function scanSingleProject({ fullPath, id, folderName, groupName = '', groupPath = '', preReadEntries = null, preStatMtime = null, metaMap = {} }) {
  let entries = preReadEntries || [];
  let mtimeMs = preStatMtime || 0;

  if (!preReadEntries) {
    try {
      entries = fs.readdirSync(fullPath, { withFileTypes: true });
      mtimeMs = fs.statSync(fullPath).mtimeMs;
    } catch {
      // Fallback if folder is unreadable
    }
  }

  const [git, stackInfo] = await Promise.all([
    detectGitInfo(fullPath),
    Promise.resolve(detectStackAndScripts(fullPath, entries)),
  ]);

  const hasReadme = entries.some((e) => e.isFile() && /^readme(\.md|\.txt)?$/i.test(e.name));
  const entryNamesLower = new Set(entries.map((e) => e.name.toLowerCase()));
  const needsNpmInstall = entryNamesLower.has('package.json') && !entryNamesLower.has('node_modules');
  const hasPythonManifest = entryNamesLower.has('requirements.txt') || entryNamesLower.has('pyproject.toml');
  const hasVenv = entryNamesLower.has('.venv') || entryNamesLower.has('venv');
  const needsPythonDeps = hasPythonManifest && !hasVenv;
  const composeCandidates = ['docker-compose.yml', 'docker-compose.yaml', 'compose.yml', 'compose.yaml'];
  const composeEntry = entries.find((e) => e.isFile() && composeCandidates.includes(e.name.toLowerCase()));
  const hasCompose = Boolean(composeEntry);
  const hasDockerfile = entryNamesLower.has('dockerfile');
  const envHealth = detectEnvHealth(fullPath, entries, git.isGit);
  const centralMeta = metaMap[id] || (!groupName && metaMap[folderName]) || {};
  const localMeta = readLocalProjectMeta(fullPath);
  const storageMode = centralMeta.storageMode || (localMeta ? 'local' : 'central');
  const savedMeta = localMeta ? { ...centralMeta, ...localMeta } : centralMeta;
  const gitIgnored = git.isGit ? isProjectHubGitIgnored(fullPath) : false;

  return {
    id,
    folderName,
    groupName,
    groupPath,
    relativePath: id,
    path: fullPath,
    storageMode,
    hasLocalConfig: Boolean(localMeta),
    gitIgnored,
    displayName: savedMeta.displayName || folderName,
    description: savedMeta.description || '',
    color: savedMeta.color || hashColor(id),
    icon: resolveProjectAsset(fullPath, savedMeta.icon) || '📁',
    banner: resolveProjectAsset(fullPath, savedMeta.banner) || '',
    tags: Array.isArray(savedMeta.tags) && savedMeta.tags.length > 0 ? savedMeta.tags : stackInfo.stack,
    detectedStack: stackInfo.stack,
    npmScripts: stackInfo.npmScripts,
    pkgVersion: stackInfo.pkgVersion || '',
    pinned: Boolean(savedMeta.pinned),
    archived: Boolean(savedMeta.archived),
    openCount: Number(savedMeta.openCount) || 0,
    lastOpenedAt: Number(savedMeta.lastOpenedAt) || 0,
    status: savedMeta.status || 'active',
    runCommand: savedMeta.runCommand || '',
    primaryEditor: savedMeta.primaryEditor || '',
    secondaryEditor: savedMeta.secondaryEditor || '',
    stackCommands: Array.isArray(savedMeta.stackCommands) ? savedMeta.stackCommands : [],
    linkedProjectIds: Array.isArray(savedMeta.linkedProjectIds) ? savedMeta.linkedProjectIds : [],
    tasks: Array.isArray(savedMeta.tasks) ? savedMeta.tasks : [],
    links: Array.isArray(savedMeta.links) ? savedMeta.links : [],
    notes: savedMeta.notes || '',
    aiHandoff: savedMeta.aiHandoff && typeof savedMeta.aiHandoff === 'object' ? savedMeta.aiHandoff : null,
    hasAiHandoffScript: fs.existsSync(path.join(fullPath, '.projecthub', 'handoff.cjs')),
    mtimeMs,
    fileCount: entries.length,
    needsNpmInstall,
    needsPythonDeps,
    hasRequirementsTxt: entryNamesLower.has('requirements.txt'),
    hasCompose,
    composeFile: composeEntry ? composeEntry.name : '',
    hasDockerfile,
    envHealth,
    git,
    hasReadme,
  };
}

async function scanProjects(rootDir, metaMap = {}) {
  if (!rootDir || !fs.existsSync(rootDir)) {
    return [];
  }

  const dirEntries = fs.readdirSync(rootDir, { withFileTypes: true });
  const folders = listVisibleSubdirs(dirEntries);

  const nestedResults = await Promise.all(
    folders.map(async (folder) => {
      const fullPath = path.join(rootDir, folder.name);
      let entries = [];
      let mtimeMs = 0;

      try {
        entries = fs.readdirSync(fullPath, { withFileTypes: true });
        mtimeMs = fs.statSync(fullPath).mtimeMs;
      } catch {
        // Fallback if folder is unreadable
      }

      const subDirs = listVisibleSubdirs(entries);
      const isMarkedGroup = entries.some((e) => e.name === '.projecthub-group');
      let treatAsGroup = false;

      if (isMarkedGroup) {
        treatAsGroup = true;
      } else if (!hasProjectMarkers(entries) && subDirs.length > 0) {
        treatAsGroup = subDirs.some((sub) => {
          try {
            const subEntries = fs.readdirSync(path.join(fullPath, sub.name), { withFileTypes: true });
            return hasProjectMarkers(subEntries);
          } catch {
            return false;
          }
        });
      }

      if (treatAsGroup) {
        if (subDirs.length === 0) return [];
        return Promise.all(
          subDirs.map((sub) =>
            scanSingleProject({
              fullPath: path.join(fullPath, sub.name),
              id: `${folder.name}/${sub.name}`,
              folderName: sub.name,
              groupName: folder.name,
              groupPath: fullPath,
              metaMap,
            })
          )
        );
      }

      const single = await scanSingleProject({
        fullPath,
        id: folder.name,
        folderName: folder.name,
        groupName: '',
        groupPath: '',
        preReadEntries: entries,
        preStatMtime: mtimeMs,
        metaMap,
      });
      return [single];
    })
  );

  return nestedResults.flat().sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.mtimeMs - a.mtimeMs;
  });
}

module.exports = { scanProjects, readReadmeContent };
