const { app, BrowserWindow, ipcMain, shell, dialog, protocol, net, Tray, Menu, globalShortcut, nativeImage, Notification } = require('electron');
const { autoUpdater } = require('electron-updater');
const http = require('http');
const nodeNet = require('net');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { spawn, execFile } = require('child_process');
const { promisify } = require('util');
const { scanProjects, readReadmeContent } = require('./projectScanner.cjs');
const { detectInstalledEditors, openWithEditor } = require('./editors.cjs');
let nodePty = null;
try {
  nodePty = require('node-pty');
} catch {
  nodePty = null;
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'hub',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

const execFileAsync = promisify(execFile);

const GITHUB_REPO = 'LeandroBarbos-dev/Solario';

function compareSemver(a, b) {
  const pa = String(a || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i += 1) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}
const runningProcesses = new Map(); // projectId -> { child, command, logs: string[] }
const ptySessions = new Map(); // sessionId -> { pty, projectId, title, cwd, shellName, buffer }
let mainWindow = null;
let widgetWindow = null;
let appTray = null;
let isQuitting = false;
let rootWatchers = [];
let watchDebounceTimer = null;
let localServerUrl = null;
let pendingDeepLink = null;
const githubHealthCache = new Map(); // repoKey -> { ts, data }

function parseDeepLinkUrl(rawUrl) {
  if (
    !rawUrl ||
    typeof rawUrl !== 'string' ||
    (!rawUrl.toLowerCase().startsWith('projecthub://') && !rawUrl.toLowerCase().startsWith('solario://'))
  ) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl);
    const action = (parsed.hostname || '').toLowerCase();
    const target = decodeURIComponent((parsed.pathname || '').replace(/^\/+/, ''));
    if (!action) return null;
    return { action, target, rawUrl };
  } catch {
    return null;
  }
}

function dispatchDeepLink(rawUrl) {
  const parsed = parseDeepLinkUrl(rawUrl);
  if (!parsed) return;
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    if (mainWindow.webContents && !mainWindow.webContents.isLoading()) {
      mainWindow.webContents.send('ui:deepLink', parsed);
      pendingDeepLink = null;
      return;
    }
  }
  pendingDeepLink = parsed;
}

if (!app.isPackaged) {
  // Isolate Chromium cache/session in dev so `npm start` can run alongside the installed app
  app.setPath('sessionData', path.join(app.getPath('userData'), 'dev-session'));
}

const gotSingleInstanceLock = app.isPackaged ? app.requestSingleInstanceLock() : true;
if (!gotSingleInstanceLock) {
  app.quit();
} else if (app.isPackaged) {
  app.on('second-instance', (_event, argv) => {
    const deepArg = (argv || []).find(
      (a) => typeof a === 'string' && (a.toLowerCase().startsWith('projecthub://') || a.toLowerCase().startsWith('solario://'))
    );
    if (deepArg) {
      dispatchDeepLink(deepArg);
    } else if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

app.on('open-url', (event, url) => {
  event.preventDefault();
  dispatchDeepLink(url);
});

function startLocalStaticServer() {
  if (localServerUrl) return Promise.resolve(localServerUrl);
  const distDir = path.join(__dirname, '..', 'dist');
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.json': 'application/json',
  };

  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const fullPath = path.join(distDir, rel);
      if (!fullPath.startsWith(distDir) || !fs.existsSync(fullPath)) {
        const indexFile = path.join(distDir, 'index.html');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        fs.createReadStream(indexFile).pipe(res);
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.on('error', () => {
      server.listen(0, 'localhost', () => {
        const { port } = server.address();
        localServerUrl = `http://localhost:${port}`;
        resolve(localServerUrl);
      });
    });
    server.listen(41731, 'localhost', () => {
      const { port } = server.address();
      localServerUrl = `http://localhost:${port}`;
      resolve(localServerUrl);
    });
  });
}

function getAppIconPath(preferIco = false) {
  const filename = preferIco ? 'icon.ico' : 'icon.png';
  const candidates = [
    path.join(__dirname, '..', 'build', filename),
    path.join(__dirname, '..', 'dist', 'icon.png'),
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function createTrayIcon() {
  const iconPath = getAppIconPath(false);
  if (iconPath) {
    return nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6366f1"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs><rect width="30" height="30" x="1" y="1" rx="8" fill="url(#g)"/><path d="M9 12h14v2.5H9zm0 5h10v2.5H9z" fill="#fff"/></svg>`;
  const img = nativeImage.createFromDataURL(`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`);
  return img.resize({ width: 16, height: 16 });
}

function sendNativeNotification(title, body) {
  try {
    if (!Notification.isSupported()) return;
    const icon = getAppIconPath(false);
    new Notification({ title, body, icon: icon || undefined }).show();
  } catch {
    // ignore
  }
}

function broadcastToWindows(channel, payload) {
  mainWindow?.webContents.send(channel, payload);
  widgetWindow?.webContents.send(channel, payload);
}

function stopRootWatchers() {
  for (const w of rootWatchers) {
    try {
      w.close();
    } catch {
      // ignore
    }
  }
  rootWatchers = [];
}

function resolveProjectDir(rootDir, projectId) {
  if (!rootDir || !projectId) return '';
  const rootResolved = path.resolve(rootDir);
  const parts = String(projectId)
    .split(/[/\\]+/)
    .filter((seg) => seg && seg !== '.' && seg !== '..');
  if (parts.length === 0) return rootResolved;
  const target = path.resolve(rootResolved, ...parts);
  if (!target.startsWith(rootResolved + path.sep) && target !== rootResolved) {
    return '';
  }
  return target;
}

function sanitizeFolderSegment(raw) {
  return String(raw || '')
    .trim()
    .replace(/[<>:"/\\|?*]/g, '-')
    .replace(/^\.+/, '');
}

function startRootWatcher(rootDir) {
  stopRootWatchers();
  if (!rootDir || !fs.existsSync(rootDir)) return;

  const triggerRefresh = () => {
    clearTimeout(watchDebounceTimer);
    watchDebounceTimer = setTimeout(() => {
      broadcastToWindows('projects:changed');
    }, 450);
  };

  const watchHubDir = (projectDir) => {
    const hubDir = path.join(projectDir, '.projecthub');
    if (fs.existsSync(hubDir)) {
      try {
        rootWatchers.push(fs.watch(hubDir, { recursive: false }, triggerRefresh));
      } catch {
        // ignore
      }
    }
  };

  try {
    rootWatchers.push(fs.watch(rootDir, { recursive: false }, triggerRefresh));
    const entries = fs.readdirSync(rootDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const entryDir = path.join(rootDir, entry.name);
      watchHubDir(entryDir);

      // Watch immediate subfolders so adding/removing projects inside a group folder triggers refresh
      try {
        const subEntries = fs.readdirSync(entryDir, { withFileTypes: true });
        const subDirs = subEntries.filter(
          (sub) => sub.isDirectory() && !sub.name.startsWith('.') && sub.name !== 'node_modules' && sub.name !== '.venv' && sub.name !== 'venv'
        );
        if (!subEntries.some((e) => e.name === '.git' || e.name === 'package.json')) {
          rootWatchers.push(fs.watch(entryDir, { recursive: false }, triggerRefresh));
          for (const sub of subDirs) {
            watchHubDir(path.join(entryDir, sub.name));
          }
        }
      } catch {
        // ignore unreadable dir
      }
    }
  } catch {
    // Fallback silently
  }
}

function getStorePath(filename) {
  return path.join(app.getPath('userData'), filename);
}

function readJsonStore(filename, fallback) {
  try {
    const filePath = getStorePath(filename);
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJsonStore(filename, data) {
  const filePath = getStorePath(filename);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

const DEFAULT_AI_HANDOFF_INSTRUCTIONS =
  'Responda em português, seja objetivo no resumo do que foi implementado, liste 2 a 4 próximos passos práticos e registre se os testes/builds passaram.';

function buildAiGuideContent(customInstructions = '') {
  const instructions = (customInstructions || DEFAULT_AI_HANDOFF_INSTRUCTIONS).trim();
  return `# Solario (Project Hub) — Guia para IAs (.projecthub/project.json)

Este projeto usa o **Solario (Project Hub)** para gerenciar identidade visual, tarefas, links, comandos, anotações e resumo de retomada ("Onde eu parei?") na pasta \`.projecthub/\`.

## Como ler e atualizar este projeto
Qualquer agente de IA (Antigravity, Copilot, Cursor, Claude Code, etc.) pode acompanhar e registrar seu progresso de duas formas:

### Opção 1 (Recomendada): Executar o script \`handoff.cjs\`
Ao finalizar uma sessão ou tarefa importante, rode no terminal na raiz do projeto:

\`\`\`bash
node .projecthub/handoff.cjs --summary "Resumo claro do que foi feito" --next "Próximo passo 1" --next "Próximo passo 2" --agent "Antigravity"
\`\`\`

Flags disponíveis:
- \`--summary "..."\` (\`-s\`): resumo do estado atual / onde parou.
- \`--next "..."\` (\`-n\`): próximo passo sugerido (pode repetir várias vezes).
- \`--blocker "..."\` (\`-b\`): bloqueio ou pendência encontrada (use \`--clear-blockers\` para limpar).
- \`--done-task "trecho"\`: marca como concluída em \`tasks\` a tarefa que contiver esse texto.
- \`--agent "Nome"\` (\`-a\`): nome do agente/modelo que atualizou.

O script preserva os campos existentes, lê \`git status\` / último commit e atualiza automaticamente \`.projecthub/project.json\` (\`aiHandoff\`) e \`.projecthub/HANDOFF.md\`.

### Opção 2: Editar \`.projecthub/project.json\` diretamente
\`\`\`json
{
  "displayName": "Nome exibido no card",
  "description": "Resumo curto do projeto",
  "color": "#6366f1",
  "icon": "🚀",
  "status": "active",
  "tags": ["React", "Node.js"],
  "runCommand": "npm run dev",
  "pinned": false,
  "archived": false,
  "linkedProjectIds": [],
  "tasks": [
    {
      "id": "1734000000000",
      "text": "Descrição da tarefa",
      "done": false
    }
  ],
  "links": [
    {
      "id": "1734000000001",
      "label": "GitHub",
      "url": "https://github.com/..."
    }
  ],
  "notes": "Anotações gerais do projeto",
  "aiHandoff": {
    "summary": "Resumo objetivo de onde o desenvolvimento parou",
    "nextSteps": ["Próximo passo 1", "Próximo passo 2"],
    "blockers": "",
    "updatedBy": "Antigravity",
    "updatedAt": "2026-01-01T12:00:00.000Z"
  }
}
\`\`\`

### Regras ao editar via IA
1. **Sempre preserve os campos existentes** que você não precisa alterar.
2. **Para adicionar uma tarefa**: insira um objeto em \`tasks\` com \`id\` único (timestamp em string), \`text\` claro e \`done: false\`.
3. **Para concluir uma tarefa**: altere \`done\` de \`false\` para \`true\` no item correspondente.
4. **Valores válidos para \`status\`**: \`"active"\`, \`"paused"\` ou \`"done"\`.
5. Mantenha o JSON válido e codificado em UTF-8.

## Instruções personalizadas do usuário
${instructions}
`;
}

const AI_HANDOFF_SCRIPT_CONTENT = [
  "#!/usr/bin/env node",
  "const fs = require('fs');",
  "const path = require('path');",
  "const { execSync } = require('child_process');",
  "",
  "const hubDir = __dirname;",
  "const projectRoot = path.resolve(hubDir, '..');",
  "const jsonPath = path.join(hubDir, 'project.json');",
  "const handoffMdPath = path.join(hubDir, 'HANDOFF.md');",
  "",
  "const args = process.argv.slice(2);",
  "if (args.includes('--help') || args.includes('-h')) {",
  "  console.log('Uso: node .projecthub/handoff.cjs --summary \"...\" [--next \"...\"] [--blocker \"...\"] [--clear-blockers] [--done-task \"...\"] [--agent \"Antigravity\"]');",
  "  process.exit(0);",
  "}",
  "",
  "let summary = '';",
  "const nextSteps = [];",
  "let blocker = null;",
  "let clearBlockers = false;",
  "let agent = 'Agente IA';",
  "const doneMatches = [];",
  "",
  "for (let i = 0; i < args.length; i += 1) {",
  "  const arg = args[i];",
  "  const nextVal = args[i + 1];",
  "  if ((arg === '--summary' || arg === '-s') && nextVal !== undefined) { summary = nextVal; i += 1; }",
  "  else if ((arg === '--next' || arg === '-n') && nextVal !== undefined) { nextSteps.push(nextVal); i += 1; }",
  "  else if ((arg === '--blocker' || arg === '-b') && nextVal !== undefined) { blocker = nextVal; i += 1; }",
  "  else if (arg === '--clear-blockers') { clearBlockers = true; }",
  "  else if ((arg === '--agent' || arg === '-a') && nextVal !== undefined) { agent = nextVal; i += 1; }",
  "  else if (arg === '--done-task' && nextVal !== undefined) { doneMatches.push(nextVal.toLowerCase()); i += 1; }",
  "}",
  "",
  "function runGit(cmd) {",
  "  try { return execSync(cmd, { cwd: projectRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }",
  "  catch { return ''; }",
  "}",
  "",
  "const gitBranch = runGit('git rev-parse --abbrev-ref HEAD');",
  "const gitLastCommit = runGit('git log -1 --format=%h|%s');",
  "const gitStatusRaw = runGit('git status --short');",
  "const dirtyFiles = gitStatusRaw ? gitStatusRaw.split(/\\r?\\n/).filter(Boolean) : [];",
  "",
  "let data = {};",
  "if (fs.existsSync(jsonPath)) {",
  "  try { data = JSON.parse(fs.readFileSync(jsonPath, 'utf8')); } catch { data = {}; }",
  "}",
  "",
  "if (doneMatches.length > 0 && Array.isArray(data.tasks)) {",
  "  data.tasks = data.tasks.map((t) => {",
  "    const txt = String(t.text || '').toLowerCase();",
  "    if (doneMatches.some((m) => txt.includes(m))) return { ...t, done: true };",
  "    return t;",
  "  });",
  "}",
  "",
  "const prevHandoff = (data.aiHandoff && typeof data.aiHandoff === 'object') ? data.aiHandoff : {};",
  "const nowIso = new Date().toISOString();",
  "const nextHandoff = {",
  "  summary: summary || prevHandoff.summary || (gitLastCommit ? `Último commit: ${gitLastCommit}` : 'Sessão registrada'),",
  "  nextSteps: nextSteps.length > 0 ? nextSteps : (Array.isArray(prevHandoff.nextSteps) ? prevHandoff.nextSteps : []),",
  "  blockers: clearBlockers ? '' : (blocker !== null ? blocker : (prevHandoff.blockers || '')),",
  "  updatedBy: agent || prevHandoff.updatedBy || 'Agente IA',",
  "  updatedAt: nowIso,",
  "  gitBranch: gitBranch || '',",
  "  gitLastCommit: gitLastCommit || '',",
  "  dirtyFilesCount: dirtyFiles.length,",
  "};",
  "",
  "data.aiHandoff = nextHandoff;",
  "fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2), 'utf8');",
  "",
  "const pendingTasks = Array.isArray(data.tasks) ? data.tasks.filter((t) => !t.done).map((t) => `- [ ] ${t.text}`) : [];",
  "const mdLines = [",
  "  `# Onde eu parei — ${data.displayName || path.basename(projectRoot)}`,",
  "  `Atualizado em **${nowIso}** por **${nextHandoff.updatedBy}**`,",
  "  '',",
  "  '## Resumo',",
  "  nextHandoff.summary,",
  "  '',",
  "  '## Próximos passos',",
  "  ...(nextHandoff.nextSteps.length ? nextHandoff.nextSteps.map((s) => `- ${s}`) : ['- Nenhum próximo passo informado.']),",
  "  ...(nextHandoff.blockers ? ['', '## Bloqueios', nextHandoff.blockers] : []),",
  "  '',",
  "  '## Estado do Git',",
  "  gitBranch ? `- Branch: \\`${gitBranch}\\`` : '- Sem repositório Git detectado',",
  "  ...(gitLastCommit ? [`- Último commit: \\`${gitLastCommit}\\``] : []),",
  "  `- Arquivos modificados no momento: ${dirtyFiles.length}`,",
  "  ...(pendingTasks.length ? ['', '## Tarefas pendentes (.projecthub/project.json)', ...pendingTasks] : []),",
  "];",
  "fs.writeFileSync(handoffMdPath, mdLines.join('\\n') + '\\n', 'utf8');",
  "console.log('Handoff atualizado em .projecthub/project.json e .projecthub/HANDOFF.md');",
  "",
].join('\n');

function dehydrateAssetUrl(projectPath, value) {
  if (typeof value !== 'string') return value;
  if (value.startsWith('hub://local-asset/?p=')) {
    try {
      const abs = decodeURIComponent(new URL(value).searchParams.get('p') || '');
      if (abs.startsWith(projectPath)) {
        return path.relative(projectPath, abs).replace(/\\/g, '/');
      }
    } catch {
      return value;
    }
  }
  return value;
}

function getDefaultWorkspaces(saved) {
  if (Array.isArray(saved.workspaces)) {
    return saved.workspaces;
  }
  if (saved.rootDir) {
    return [
      {
        id: 'default',
        name: path.basename(saved.rootDir) || 'Projetos',
        path: saved.rootDir,
      },
    ];
  }
  return [];
}

async function getDirSizeBytesAsync(dirPath, maxDepth = 5, depth = 0) {
  if (depth > maxDepth) return 0;
  let total = 0;
  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    await Promise.all(
      entries.map(async (entry) => {
        const full = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
          total += await getDirSizeBytesAsync(full, maxDepth, depth + 1);
        } else if (entry.isFile()) {
          try {
            const st = await fs.promises.stat(full);
            total += st.size;
          } catch {
            // ignore
          }
        }
      })
    );
  } catch {
    // ignore
  }
  return total;
}

function writeLocalProjectHub(projectPath, data, { forceRefreshKit = false } = {}) {
  const hubDir = path.join(projectPath, '.projecthub');
  fs.mkdirSync(hubDir, { recursive: true });
  const cleanData = {
    ...data,
    icon: dehydrateAssetUrl(projectPath, data.icon),
    banner: dehydrateAssetUrl(projectPath, data.banner),
  };
  delete cleanData.storageMode;
  fs.writeFileSync(path.join(hubDir, 'project.json'), JSON.stringify(cleanData, null, 2), 'utf8');
  const settings = readJsonStore('settings.json', {});
  const guidePath = path.join(hubDir, 'AI_GUIDE.md');
  if (forceRefreshKit || !fs.existsSync(guidePath)) {
    fs.writeFileSync(guidePath, buildAiGuideContent(settings.aiHandoffInstructions), 'utf8');
  }
  const scriptPath = path.join(hubDir, 'handoff.cjs');
  if (forceRefreshKit || !fs.existsSync(scriptPath)) {
    fs.writeFileSync(scriptPath, AI_HANDOFF_SCRIPT_CONTENT, 'utf8');
  }
}

function findAntigravityExe() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const candidates = [
    path.join(localAppData, 'Programs', 'Antigravity IDE', 'Antigravity IDE.exe'),
    path.join(localAppData, 'Programs', 'antigravity', 'Antigravity.exe'),
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function spawnDetached(command, args, options = {}) {
  const child = spawn(command, args, {
    detached: true,
    stdio: 'ignore',
    ...options,
  });
  child.unref();
}

async function runGitCommand(projectPath, args) {
  try {
    const { stdout, stderr } = await execFileAsync('git', args, {
      cwd: projectPath,
      timeout: 20000,
      windowsHide: true,
    });
    return {
      ok: true,
      output: [stdout, stderr].filter(Boolean).join('\n').trim() || 'Comando executado com sucesso.',
    };
  } catch (err) {
    return {
      ok: false,
      output: [err.stdout, err.stderr, err.message].filter(Boolean).join('\n').trim(),
    };
  }
}

function createWindow() {
  const iconPath = getAppIconPath(true) || getAppIconPath(false);
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 940,
    minHeight: 620,
    icon: iconPath || undefined,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const isDev = process.argv.includes('--dev');
  if (isDev) {
    win.loadURL('http://localhost:5173').catch(() => {});
  } else {
    startLocalStaticServer().then((baseUrl) => {
      if (!win.isDestroyed()) win.loadURL(baseUrl).catch(() => {});
    });
  }

  const cleanUA = win.webContents
    .getUserAgent()
    .replace(/Electron\/\S+\s?/g, '')
    .replace(/project-hub\/\S+\s?/g, '');
  win.webContents.setUserAgent(cleanUA);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (
      url.includes('accounts.google.com') ||
      url.includes('firebaseapp.com') ||
      url.includes('googleapis.com')
    ) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 500,
          height: 660,
          autoHideMenuBar: true,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
          },
        },
      };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  win.webContents.on('did-create-window', (childWin) => {
    childWin.webContents.setUserAgent(cleanUA);
  });

  win.on('close', (e) => {
    const settings = readJsonStore('settings.json', {});
    if (!isQuitting && settings.minimizeToTray) {
      e.preventDefault();
      win.hide();
    }
  });

  mainWindow = win;
}

function createWidgetWindow() {
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.show();
    return widgetWindow;
  }

  const settings = readJsonStore('settings.json', {});
  const savedPos = settings.widgetPos || {};
  const alwaysOnTop = Boolean(settings.widgetAlwaysOnTop);

  const w = new BrowserWindow({
    width: 316,
    height: 430,
    x: typeof savedPos.x === 'number' ? savedPos.x : undefined,
    y: typeof savedPos.y === 'number' ? savedPos.y : undefined,
    frame: false,
    transparent: true,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const isDev = process.argv.includes('--dev');
  if (isDev) {
    w.loadURL('http://localhost:5173/#widget').catch(() => {});
  } else {
    startLocalStaticServer().then((baseUrl) => {
      if (!w.isDestroyed()) w.loadURL(`${baseUrl}/#widget`).catch(() => {});
    });
  }

  w.on('moved', () => {
    if (w.isDestroyed()) return;
    const [x, y] = w.getPosition();
    const cur = readJsonStore('settings.json', {});
    writeJsonStore('settings.json', { ...cur, widgetPos: { x, y } });
  });

  w.on('closed', () => {
    widgetWindow = null;
  });

  widgetWindow = w;
  return w;
}

function refreshTrayMenu(projects = []) {
  if (!appTray) return;
  const favorites = projects.filter((p) => !p.archived && p.pinned).slice(0, 5);
  const favItems =
    favorites.length > 0
      ? [
          { type: 'separator' },
          { label: 'Projetos Favoritos', enabled: false },
          ...favorites.map((p) => ({
            label: p.displayName,
            submenu: [
              {
                label: 'Abrir no Antigravity IDE',
                click: () => {
                  const exe = findAntigravityExe();
                  if (exe) spawnDetached(exe, [p.path], { windowsHide: false });
                  else spawnDetached('agy', [p.path], { shell: true, windowsHide: true });
                },
              },
              {
                label: 'Abrir no VS Code',
                click: () => spawnDetached('code', [p.path], { shell: true, windowsHide: true }),
              },
              {
                label: 'Abrir no Explorer',
                click: () => shell.openPath(p.path),
              },
            ],
          })),
        ]
      : [];

  const menu = Menu.buildFromTemplate([
    {
      label: 'Abrir Solario',
      click: () => {
        if (!mainWindow || mainWindow.isDestroyed()) createWindow();
        mainWindow.show();
        mainWindow.focus();
      },
    },
    {
      label: 'Busca Rápida (Alt+Space)',
      click: () => {
        if (!mainWindow || mainWindow.isDestroyed()) createWindow();
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send('ui:openPalette');
      },
    },
    {
      label: 'Mostrar / Ocultar Widget de Desktop',
      click: () => {
        if (widgetWindow && !widgetWindow.isDestroyed() && widgetWindow.isVisible()) {
          widgetWindow.hide();
        } else {
          createWidgetWindow();
        }
      },
    },
    ...favItems,
    { type: 'separator' },
    {
      label: 'Sair do Solario',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  appTray.setContextMenu(menu);
}

function setupTray() {
  if (appTray) return;
  try {
    appTray = new Tray(createTrayIcon());
    appTray.setToolTip('Solario - Project Hub');
    refreshTrayMenu([]);
    appTray.on('click', () => {
      if (!mainWindow || mainWindow.isDestroyed()) createWindow();
      if (mainWindow.isVisible()) {
        mainWindow.focus();
      } else {
        mainWindow.show();
      }
    });
  } catch {
    // Tray optional fallback
  }
}

function setupAutoUpdater() {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = false;
  autoUpdater.on('download-progress', (prog) => {
    broadcastToWindows('updater:status', { state: 'downloading', percent: Math.round(prog.percent || 0) });
  });
  autoUpdater.on('update-downloaded', (info) => {
    broadcastToWindows('updater:status', { state: 'downloaded', version: info.version });
  });
  autoUpdater.on('error', (err) => {
    broadcastToWindows('updater:status', { state: 'error', message: err?.message || 'Erro ao atualizar' });
  });
}

function copyTemplateDir(src, dest) {
  const skip = new Set(['node_modules', '.git', 'dist', '.venv', 'venv', '__pycache__', 'release', '.projecthub']);
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyTemplateDir(s, d);
    else if (entry.isFile()) fs.copyFileSync(s, d);
  }
}

function registerGlobalShortcuts() {
  globalShortcut.unregisterAll();
  const settings = readJsonStore('settings.json', {});
  if (settings.globalShortcutEnabled !== false) {
    try {
      globalShortcut.register('Alt+Space', () => {
        if (!mainWindow || mainWindow.isDestroyed()) createWindow();
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send('ui:openPalette');
      });
    } catch {
      // Ignore if Alt+Space is claimed by another app
    }
  }
}

app.whenReady().then(() => {
  if (!gotSingleInstanceLock) {
    app.quit();
    return;
  }
  if (app.isPackaged) {
    app.setAsDefaultProtocolClient('projecthub');
    app.setAsDefaultProtocolClient('solario');
  }
  const initialDeepArg = (process.argv || []).find(
    (a) => typeof a === 'string' && (a.toLowerCase().startsWith('projecthub://') || a.toLowerCase().startsWith('solario://'))
  );
  if (initialDeepArg) {
    pendingDeepLink = parseDeepLinkUrl(initialDeepArg);
  }

  protocol.handle('hub', (request) => {
    const url = new URL(request.url);
    let resolvedTarget = '';

    if (url.hostname === 'local-asset') {
      const target = url.searchParams.get('p');
      if (!target || !fs.existsSync(target)) {
        return new Response('Not Found', { status: 404 });
      }
      resolvedTarget = path.resolve(target);
    } else {
      const relativePath = decodeURIComponent(url.hostname + url.pathname).replace(/^\/+/, '');
      const targetPath = path.join(app.getPath('userData'), relativePath);
      const normalizedRoot = path.resolve(app.getPath('userData'));
      resolvedTarget = path.resolve(targetPath);
      if (!resolvedTarget.startsWith(normalizedRoot)) {
        return new Response('Forbidden', { status: 403 });
      }
      if (!fs.existsSync(resolvedTarget)) {
        return new Response('Not Found', { status: 404 });
      }
    }

    const ext = path.extname(resolvedTarget).toLowerCase();
    const videoMimes = {
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.mov': 'video/quicktime',
      '.mkv': 'video/x-matroska',
    };

    if (videoMimes[ext]) {
      const stat = fs.statSync(resolvedTarget);
      const fileSize = stat.size;
      const rangeHeader = request.headers.get('range');
      const contentType = videoMimes[ext];

      if (rangeHeader) {
        const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
        const start = match ? parseInt(match[1], 10) : 0;
        const end = match && match[2] ? Math.min(parseInt(match[2], 10), fileSize - 1) : Math.min(start + 2 * 1024 * 1024, fileSize - 1);
        const chunkSize = end - start + 1;
        const stream = fs.createReadStream(resolvedTarget, { start, end });
        return new Response(stream, {
          status: 206,
          headers: {
            'Content-Range': `bytes ${start}-${end}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': String(chunkSize),
            'Content-Type': contentType,
          },
        });
      }

      const stream = fs.createReadStream(resolvedTarget);
      return new Response(stream, {
        status: 200,
        headers: {
          'Accept-Ranges': 'bytes',
          'Content-Length': String(fileSize),
          'Content-Type': contentType,
        },
      });
    }

    return net.fetch(pathToFileURL(resolvedTarget).toString());
  });

  const initialSettings = readJsonStore('settings.json', {});
  if (initialSettings.rootDir) {
    startRootWatcher(initialSettings.rootDir);
  }

  ipcMain.handle('settings:get', () => {
    const saved = readJsonStore('settings.json', {});
    return {
      rootDir: saved.rootDir || '',
      workspaces: getDefaultWorkspaces(saved),
      theme: saved.theme || 'dark',
      accentColor: saved.accentColor || '',
      customTheme: saved.customTheme && typeof saved.customTheme === 'object'
        ? saved.customTheme
        : { base: 'dark', bg: '#0d1117', card: '#161b22', accent: '#58a6ff' },
      wallpaper: saved.wallpaper || '',
      recentWallpapers: Array.isArray(saved.recentWallpapers) ? saved.recentWallpapers.slice(0, 3) : [],
      wallpaperBlur: typeof saved.wallpaperBlur === 'number' ? saved.wallpaperBlur : 8,
      wallpaperOpacity: typeof saved.wallpaperOpacity === 'number' ? saved.wallpaperOpacity : 72,
      bgMaterial: saved.bgMaterial || 'none',
      glassOpacity: typeof saved.glassOpacity === 'number' ? saved.glassOpacity : 45,
      fontPreset: saved.fontPreset || 'system',
      viewMode: saved.viewMode || 'grid',
      gridSize: saved.gridSize || 'medium',
      fullWidth: Boolean(saved.fullWidth),
      sortBy: saved.sortBy || 'recent',
      customOrder: Array.isArray(saved.customOrder) ? saved.customOrder : [],
      showSummary: saved.showSummary !== false,
      lastOpenedProjectId: saved.lastOpenedProjectId || '',
      defaultStorage: saved.defaultStorage || 'central',
      terminal: saved.terminal || 'cmd',
      primaryEditor: saved.primaryEditor || (detectInstalledEditors().find((e) => e.installed)?.id || 'antigravity'),
      secondaryEditor:
        saved.secondaryEditor !== undefined
          ? saved.secondaryEditor
          : detectInstalledEditors().filter((e) => e.installed)[1]?.id || 'vscode',
      customEditors: Array.isArray(saved.customEditors) ? saved.customEditors : [],
      commitTemplate: saved.commitTemplate || 'chore({project}): atualização {date} {time} ({files} arq)',
      minimizeToTray: Boolean(saved.minimizeToTray),
      globalShortcutEnabled: saved.globalShortcutEnabled !== false,
      widgetAlwaysOnTop: Boolean(saved.widgetAlwaysOnTop),
      autoLaunch: Boolean(saved.autoLaunch),
      dayflowAutoFocus: Boolean(saved.dayflowAutoFocus),
      snippets: Array.isArray(saved.snippets) ? saved.snippets : null,
      ignoredPortProcesses: Array.isArray(saved.ignoredPortProcesses) ? saved.ignoredPortProcesses : [],
      routines: Array.isArray(saved.routines) ? saved.routines : [],
      aiHandoffInstructions: typeof saved.aiHandoffInstructions === 'string' && saved.aiHandoffInstructions.trim()
        ? saved.aiHandoffInstructions
        : DEFAULT_AI_HANDOFF_INSTRUCTIONS,
      githubToken: saved.githubToken || '',
      githubUser: saved.githubUser || '',
    };
  });

  ipcMain.handle('settings:save', (_event, settings) => {
    const current = readJsonStore('settings.json', {});
    const next = { ...current, ...settings };
    writeJsonStore('settings.json', next);
    if (settings.rootDir) {
      startRootWatcher(settings.rootDir);
    }
    if ('globalShortcutEnabled' in settings) {
      registerGlobalShortcuts();
    }
    if ('widgetAlwaysOnTop' in settings && widgetWindow && !widgetWindow.isDestroyed()) {
      widgetWindow.setAlwaysOnTop(Boolean(settings.widgetAlwaysOnTop));
    }
    return next;
  });

  ipcMain.handle('widget:toggle', () => {
    if (widgetWindow && !widgetWindow.isDestroyed() && widgetWindow.isVisible()) {
      widgetWindow.hide();
      return { visible: false };
    }
    createWidgetWindow();
    return { visible: true };
  });

  ipcMain.handle('widget:state', () => {
    const settings = readJsonStore('settings.json', {});
    return {
      visible: Boolean(widgetWindow && !widgetWindow.isDestroyed() && widgetWindow.isVisible()),
      alwaysOnTop: Boolean(settings.widgetAlwaysOnTop),
    };
  });

  ipcMain.handle('widget:setAlwaysOnTop', (_event, val) => {
    const current = readJsonStore('settings.json', {});
    writeJsonStore('settings.json', { ...current, widgetAlwaysOnTop: Boolean(val) });
    if (widgetWindow && !widgetWindow.isDestroyed()) {
      widgetWindow.setAlwaysOnTop(Boolean(val));
    }
    return { alwaysOnTop: Boolean(val) };
  });

  ipcMain.handle('window:focusMain', () => {
    if (!mainWindow || mainWindow.isDestroyed()) createWindow();
    mainWindow.show();
    mainWindow.focus();
    return { ok: true };
  });

  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.handle('window:maximize', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  });

  ipcMain.handle('window:close', () => {
    mainWindow?.close();
  });

  ipcMain.handle('window:showDesktopBehind', async () => {
    try {
      await execFileAsync(
        'powershell.exe',
        ['-NoProfile', '-Command', '(New-Object -ComObject Shell.Application).MinimizeAll()'],
        { windowsHide: true }
      );
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.restore();
          mainWindow.show();
          mainWindow.focus();
        }
      }, 140);
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });

  ipcMain.handle('settings:pickFolder', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: 'Selecionar pasta de projetos',
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  ipcMain.handle('settings:pickWallpaper', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Escolher imagem ou vídeo de plano de fundo',
      properties: ['openFile'],
      filters: [
        { name: 'Imagens e Vídeos', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'mp4', 'webm', 'mov'] },
      ],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    const src = result.filePaths[0];
    const ext = path.extname(src) || '.png';
    const wallDir = path.join(app.getPath('userData'), 'wallpapers');
    fs.mkdirSync(wallDir, { recursive: true });
    const fileName = `wallpaper-${Date.now()}${ext}`;
    fs.copyFileSync(src, path.join(wallDir, fileName));
    return `hub://wallpapers/${fileName}`;
  });

  ipcMain.handle('projects:scan', async () => {
    const settings = readJsonStore('settings.json', {});
    const rootDir = settings.rootDir || '';
    const metaMap = readJsonStore('projects-meta.json', {});
    const projects = await scanProjects(rootDir, metaMap);
    refreshTrayMenu(projects);
    return { rootDir, projects };
  });

  ipcMain.handle('projects:saveMeta', (_event, projectId, meta) => {
    const settings = readJsonStore('settings.json', {});
    const rootDir = settings.rootDir || '';
    const projectPath = resolveProjectDir(rootDir, projectId);
    const metaMap = readJsonStore('projects-meta.json', {});
    const centralCurrent = metaMap[projectId] || {};

    const localJsonPath = projectPath ? path.join(projectPath, '.projecthub', 'project.json') : '';
    let localCurrent = {};
    if (localJsonPath && fs.existsSync(localJsonPath)) {
      try {
        localCurrent = JSON.parse(fs.readFileSync(localJsonPath, 'utf8'));
      } catch {
        localCurrent = {};
      }
    }

    const effectiveMode =
      meta.storageMode ||
      centralCurrent.storageMode ||
      (localJsonPath && fs.existsSync(localJsonPath) ? 'local' : settings.defaultStorage || 'central');

    const merged = { ...centralCurrent, ...localCurrent, ...meta, storageMode: effectiveMode };

    if (effectiveMode === 'local' && projectPath && fs.existsSync(projectPath)) {
      writeLocalProjectHub(projectPath, merged);
      metaMap[projectId] = { ...centralCurrent, storageMode: 'local' };
      writeJsonStore('projects-meta.json', metaMap);
      return merged;
    }

    metaMap[projectId] = merged;
    writeJsonStore('projects-meta.json', metaMap);
    return merged;
  });

  ipcMain.handle('projects:refreshAiKit', (_event, projectId) => {
    try {
      const settings = readJsonStore('settings.json', {});
      const rootDir = settings.rootDir || '';
      const projectPath = resolveProjectDir(rootDir, projectId);
      if (!rootDir || !projectPath || !fs.existsSync(projectPath)) {
        return { ok: false, error: 'Pasta do projeto não encontrada.' };
      }
      const metaMap = readJsonStore('projects-meta.json', {});
      const centralCurrent = metaMap[projectId] || {};
      const localJsonPath = path.join(projectPath, '.projecthub', 'project.json');
      let localCurrent = {};
      if (fs.existsSync(localJsonPath)) {
        try {
          localCurrent = JSON.parse(fs.readFileSync(localJsonPath, 'utf8'));
        } catch {
          localCurrent = {};
        }
      }
      const merged = { ...centralCurrent, ...localCurrent, storageMode: 'local' };
      writeLocalProjectHub(projectPath, merged, { forceRefreshKit: true });
      metaMap[projectId] = { ...centralCurrent, storageMode: 'local' };
      writeJsonStore('projects-meta.json', metaMap);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('projects:setGitIgnore', (_event, projectPath, ignore) => {
    if (!projectPath || !fs.existsSync(projectPath)) return { ok: false };
    const gitignorePath = path.join(projectPath, '.gitignore');
    let lines = [];
    if (fs.existsSync(gitignorePath)) {
      lines = fs.readFileSync(gitignorePath, 'utf8').split(/\r?\n/);
    }
    const filtered = lines.filter((l) => {
      const t = l.trim();
      return t !== '.projecthub' && t !== '.projecthub/' && t !== '/.projecthub' && t !== '/.projecthub/';
    });
    if (ignore) {
      if (filtered.length > 0 && filtered[filtered.length - 1].trim() !== '') {
        filtered.push('');
      }
      filtered.push('.projecthub/');
    }
    fs.writeFileSync(gitignorePath, filtered.join('\n').replace(/\n+$/, '\n'), 'utf8');
    return { ok: true, gitIgnored: Boolean(ignore) };
  });

  ipcMain.handle('projects:readReadme', (_event, projectPath) => {
    return readReadmeContent(projectPath);
  });

  ipcMain.handle('projects:saveReadme', (_event, projectPath, content) => {
    try {
      fs.writeFileSync(path.join(projectPath, 'README.md'), content, 'utf8');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('settings:export', async () => {
    const result = await dialog.showSaveDialog({
      title: 'Exportar configurações do Solario',
      defaultPath: 'solario-backup.json',
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePath) return { ok: false };
    const settings = readJsonStore('settings.json', {});
    const safeSettings = { ...settings };
    delete safeSettings.githubToken; // Não exportar token sensível no backup
    const meta = readJsonStore('projects-meta.json', {});
    fs.writeFileSync(
      result.filePath,
      JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), settings: safeSettings, projectsMeta: meta }, null, 2),
      'utf8'
    );
    return { ok: true, filePath: result.filePath };
  });

  ipcMain.handle('settings:import', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Importar backup do Solario',
      properties: ['openFile'],
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return { ok: false };
    try {
      const data = JSON.parse(fs.readFileSync(result.filePaths[0], 'utf8'));
      if (data.settings) {
        const cur = readJsonStore('settings.json', {});
        writeJsonStore('settings.json', { ...cur, ...data.settings });
      }
      if (data.projectsMeta) {
        const curMeta = readJsonStore('projects-meta.json', {});
        writeJsonStore('projects-meta.json', { ...curMeta, ...data.projectsMeta });
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('settings:setAutoLaunch', (_event, enabled) => {
    const current = readJsonStore('settings.json', {});
    writeJsonStore('settings.json', { ...current, autoLaunch: Boolean(enabled) });
    try {
      app.setLoginItemSettings({
        openAtLogin: Boolean(enabled),
        path: process.execPath,
        args: app.isPackaged ? [] : [path.join(__dirname, '..')],
      });
    } catch {
      // ignore if unsupported
    }
    return { ok: true, autoLaunch: Boolean(enabled) };
  });

  ipcMain.handle('app:getVersion', () => {
    return { version: app.getVersion(), isPackaged: app.isPackaged };
  });

  ipcMain.handle('app:checkUpdates', async () => {
    const currentVersion = app.getVersion();
    const settings = readJsonStore('settings.json', {});
    const token = (settings.githubToken || '').trim();
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ProjectHub-Updater',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
    try {
      const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, { headers });
      if (res.status === 404) {
        return { ok: true, hasUpdate: false, currentVersion, message: 'Nenhuma release publicada ainda.' };
      }
      if (!res.ok) {
        return { ok: false, currentVersion, error: `GitHub HTTP ${res.status}` };
      }
      const release = await res.json();
      const latestVersion = (release.tag_name || '').replace(/^v/i, '');
      const hasUpdate = compareSemver(latestVersion, currentVersion) > 0;
      const exeAsset = (release.assets || []).find((a) => /\.exe$/i.test(a.name));
      return {
        ok: true,
        hasUpdate,
        currentVersion,
        latestVersion,
        releaseName: release.name || release.tag_name,
        releaseNotes: release.body || '',
        releaseUrl: release.html_url,
        downloadUrl: exeAsset?.browser_download_url || release.html_url,
      };
    } catch (err) {
      return { ok: false, currentVersion, error: err.message };
    }
  });

  ipcMain.handle('app:downloadUpdate', async () => {
    if (!app.isPackaged) {
      return { ok: false, error: 'Download automático funciona na versão instalada (.exe).' };
    }
    try {
      await autoUpdater.checkForUpdates();
      await autoUpdater.downloadUpdate();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('app:installUpdate', () => {
    isQuitting = true;
    autoUpdater.quitAndInstall();
    return { ok: true };
  });

  // Cloud Workspace Sync (via private GitHub repo 'projecthub-sync')
  ipcMain.handle('workspace:syncPush', async () => {
    const settings = readJsonStore('settings.json', {});
    const token = (settings.githubToken || '').trim();
    const owner = (settings.githubUser || '').trim();
    const rootDir = settings.rootDir || '';
    if (!token || !owner) return { ok: false, error: 'Conecte sua conta do GitHub em Configurações primeiro.' };
    if (!rootDir) return { ok: false, error: 'Nenhum workspace ativo.' };

    const metaMap = readJsonStore('projects-meta.json', {});
    const projects = await scanProjects(rootDir, metaMap);
    const gitItems = [];
    const nonGitFolders = [];

    for (const p of projects) {
      if (p.archived) continue;
      if (p.git?.isGit && p.git.remoteUrl) {
        gitItems.push({
          folderName: p.folderName,
          relativePath: p.relativePath || p.folderName,
          groupName: p.groupName || '',
          remoteUrl: p.git.remoteUrl.endsWith('.git') ? p.git.remoteUrl : `${p.git.remoteUrl}.git`,
          branch: p.git.branch || 'main',
          meta: {
            displayName: p.displayName,
            description: p.description,
            color: p.color,
            icon: p.icon?.startsWith('hub://') ? '📁' : p.icon,
            tags: p.tags,
            pinned: p.pinned,
            status: p.status,
            runCommand: p.runCommand,
            stackCommands: p.stackCommands || [],
            tasks: p.tasks || [],
            links: p.links || [],
            notes: p.notes || '',
          },
        });
      } else {
        nonGitFolders.push(p.relativePath || p.folderName);
      }
    }

    const sanitizedGroupMeta = {};
    for (const [gName, gVal] of Object.entries(settings.groupMeta || {})) {
      if (!gVal || typeof gVal !== 'object') continue;
      sanitizedGroupMeta[gName] = {
        ...gVal,
        icon: gVal.icon?.startsWith('hub://') ? '📁' : gVal.icon || '📁',
        banner: gVal.banner?.startsWith('hub://') ? '' : gVal.banner || '',
      };
    }

    const payload = {
      version: 1,
      updatedAt: new Date().toISOString(),
      workspaceName: path.basename(rootDir),
      gitProjects: gitItems,
      nonGitFolders,
      groupMeta: sanitizedGroupMeta,
    };

    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'ProjectHub-Sync',
    };

    const syncRepo = 'projecthub-sync';
    try {
      const repoCheck = await fetch(`https://api.github.com/repos/${owner}/${syncRepo}`, { headers });
      if (repoCheck.status === 404) {
        const cr = await fetch('https://api.github.com/user/repos', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            name: syncRepo,
            description: 'Sincronização automática de Workspaces do Project Hub',
            private: true,
            auto_init: true,
          }),
        });
        if (!cr.ok) {
          const e = await cr.json();
          return { ok: false, error: e.message || 'Erro ao criar repo projecthub-sync' };
        }
        await new Promise((r) => setTimeout(r, 1200));
      }

      const fileApi = `https://api.github.com/repos/${owner}/${syncRepo}/contents/workspace-sync.json`;
      let existingSha;
      const fileCheck = await fetch(fileApi, { headers });
      if (fileCheck.ok) {
        const fd = await fileCheck.json();
        existingSha = fd.sha;
      }

      const contentB64 = Buffer.from(JSON.stringify(payload, null, 2), 'utf8').toString('base64');
      const putRes = await fetch(fileApi, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `sync: ${payload.workspaceName} (${gitItems.length} projetos)`,
          content: contentB64,
          ...(existingSha ? { sha: existingSha } : {}),
        }),
      });
      if (!putRes.ok) {
        const e = await putRes.json();
        return { ok: false, error: e.message || 'Erro ao enviar workspace-sync.json' };
      }

      return { ok: true, syncedCount: gitItems.length, nonGitCount: nonGitFolders.length };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('workspace:syncPullPreview', async () => {
    const settings = readJsonStore('settings.json', {});
    const token = (settings.githubToken || '').trim();
    const owner = (settings.githubUser || '').trim();
    const rootDir = settings.rootDir || '';
    if (!token || !owner) return { ok: false, error: 'Conecte sua conta do GitHub primeiro.' };
    if (!rootDir) return { ok: false, error: 'Escolha uma pasta de workspace primeiro.' };

    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ProjectHub-Sync',
    };
    try {
      const res = await fetch(`https://api.github.com/repos/${owner}/projecthub-sync/contents/workspace-sync.json`, {
        headers,
      });
      if (res.status === 404) {
        return { ok: false, error: 'Nenhum backup de workspace encontrado na nuvem ainda. Salve primeiro no outro PC!' };
      }
      if (!res.ok) return { ok: false, error: `Erro GitHub (HTTP ${res.status})` };
      const data = await res.json();
      const manifest = JSON.parse(Buffer.from(data.content, 'base64').toString('utf8'));
      const missing = [];
      const existing = [];
      for (const item of manifest.gitProjects || []) {
        const relPath = item.relativePath || item.folderName;
        const target = resolveProjectDir(rootDir, relPath);
        if (target && fs.existsSync(target)) existing.push(item);
        else missing.push(item);
      }
      return {
        ok: true,
        updatedAt: manifest.updatedAt,
        workspaceName: manifest.workspaceName,
        missing,
        existing,
        nonGitFolders: manifest.nonGitFolders || [],
        groupMeta: manifest.groupMeta || {},
      };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('workspace:syncRestore', async (_event, { missing = [], existing = [], groupMeta = null, pullExisting = true }) => {
    const settings = readJsonStore('settings.json', {});
    const rootDir = settings.rootDir || '';
    if (!rootDir) return { ok: false, error: 'Workspace não configurado.' };

    const metaMap = readJsonStore('projects-meta.json', {});
    let cloned = 0;
    let pulled = 0;
    let failed = 0;

    for (const item of missing) {
      const relPath = item.relativePath || item.folderName;
      const target = resolveProjectDir(rootDir, relPath);
      if (!target) {
        failed += 1;
        continue;
      }
      const parentDir = path.dirname(target);
      fs.mkdirSync(parentDir, { recursive: true });
      const res = await runGitCommand(parentDir, ['clone', item.remoteUrl, path.basename(target)]);
      if (res.ok) {
        cloned += 1;
        if (item.meta) metaMap[relPath] = { ...(metaMap[relPath] || {}), ...item.meta };
      } else {
        failed += 1;
      }
    }

    if (pullExisting) {
      for (const item of existing) {
        const relPath = item.relativePath || item.folderName;
        const target = resolveProjectDir(rootDir, relPath);
        if (!target) continue;
        const res = await runGitCommand(target, ['pull']);
        if (res.ok) pulled += 1;
        if (item.meta) metaMap[relPath] = { ...(metaMap[relPath] || {}), ...item.meta };
      }
    }

    writeJsonStore('projects-meta.json', metaMap);
    if (groupMeta && typeof groupMeta === 'object' && Object.keys(groupMeta).length > 0) {
      const curSettings = readJsonStore('settings.json', {});
      writeJsonStore('settings.json', {
        ...curSettings,
        groupMeta: { ...(curSettings.groupMeta || {}), ...groupMeta },
      });
    }
    return { ok: true, cloned, pulled, failed };
  });

  // Port Killer & Port Conflict / Wait Helpers
  const getTcpListeningEntries = async () => {
    const [netRes, taskRes] = await Promise.all([
      execFileAsync('netstat', ['-ano', '-p', 'TCP'], { windowsHide: true, timeout: 5000 }),
      execFileAsync('tasklist', ['/FO', 'CSV', '/NH'], { windowsHide: true, timeout: 5000 }),
    ]);
    const pidNames = {};
    for (const line of taskRes.stdout.split(/\r?\n/)) {
      const m = line.match(/^"([^"]+)","(\d+)"/);
      if (m) pidNames[m[2]] = m[1];
    }

    const metaMap = readJsonStore('projects-meta.json', {});
    const hubByPort = new Map();
    const hubByPid = new Map();
    for (const [procId, entry] of runningProcesses.entries()) {
      const baseId = procId.split('::')[0];
      const meta = metaMap[baseId] || {};
      const info = {
        projectId: baseId,
        projectName: meta.displayName || baseId,
        command: entry.command || '',
      };
      if (entry.detectedPort) hubByPort.set(entry.detectedPort, info);
      if (entry.pid) hubByPid.set(String(entry.pid), info);
    }

    const devPorts = new Set([
      3000, 3001, 3002, 3306, 4000, 4173, 4200, 4321, 5000, 5001, 5173, 5174, 5175,
      5432, 5500, 5555, 6379, 7000, 8000, 8001, 8080, 8081, 8088, 8443, 8888, 9000, 9090, 27017,
    ]);
    const devProcessPattern = /^(node|python|pythonw|uvicorn|gunicorn|java|javaw|go|cargo|dotnet|ruby|php|php-cgi|docker|com\.docker|postgres|mysqld|mariadbd|mongod|redis-server|nginx|caddy|bun|deno|esbuild|vite|electron|wslrelay)(\.exe)?$/i;
    const systemProcessPattern = /^(system|idle|svchost|lsass|services|wininit|spoolsv|smss|csrss|dwm|fontdrvhost|searchhost|runtimebroker|taskhostw|sihost|ctfmon|dllhost|dashost|conhost|msdtc|winlogon)(\.exe)?$/i;

    const seen = new Set();
    const ports = [];
    for (const line of netRes.stdout.split(/\r?\n/)) {
      if (!line.includes('LISTENING')) continue;
      const parts = line.trim().split(/\s+/);
      if (parts.length < 5) continue;
      const localAddr = parts[1];
      const pid = parts[4];
      const portMatch = localAddr.match(/:(\d+)$/);
      if (!portMatch) continue;
      const port = parseInt(portMatch[1], 10);
      if (port < 1024 || port === 41731) continue;
      const key = `${port}-${pid}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const processName = pidNames[pid] || 'Desconhecido';
      const hubMatch = hubByPort.get(port) || hubByPid.get(pid) || null;
      const isDevRuntime = devProcessPattern.test(processName);
      const isSystemProc = systemProcessPattern.test(processName) || Number(pid) <= 4;

      let category = 'system';
      if (hubMatch) {
        category = 'hub';
      } else if (!isSystemProc && (isDevRuntime || (devPorts.has(port) && port < 49152))) {
        category = 'dev';
      }

      ports.push({
        port,
        pid,
        processName,
        category,
        projectId: hubMatch ? hubMatch.projectId : '',
        projectName: hubMatch ? hubMatch.projectName : '',
      });
    }

    const categoryRank = { hub: 0, dev: 1, system: 2 };
    ports.sort((a, b) => {
      const ca = categoryRank[a.category] ?? 2;
      const cb = categoryRank[b.category] ?? 2;
      if (ca !== cb) return ca - cb;
      return a.port - b.port;
    });
    return ports;
  };

  const extractTargetPort = (projectId, command) => {
    const cmd = String(command || '');
    const explicitMatch =
      cmd.match(/(?:--port|-p|PORT\s*=)\s*([1-9]\d{2,4})\b/i) ||
      cmd.match(/(?:localhost|127\.0\.0\.1|0\.0\.0\.0):([1-9]\d{2,4})\b/i);
    if (explicitMatch) {
      const p = parseInt(explicitMatch[1], 10);
      if (p >= 1024 && p <= 65535) return p;
    }
    const baseId = String(projectId || '').split('::')[0];
    const portCache = readJsonStore('project-ports.json', {});
    return portCache[baseId] || null;
  };

  const isPortAcceptingTcp = (port) =>
    new Promise((resolve) => {
      const socket = new nodeNet.Socket();
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        resolve(ok);
      };
      socket.setTimeout(350);
      socket.once('connect', () => done(true));
      socket.once('timeout', () => done(false));
      socket.once('error', () => done(false));
      socket.connect(port, '127.0.0.1');
    });

  ipcMain.handle('system:listPorts', async () => {
    try {
      const ports = await getTcpListeningEntries();
      return { ok: true, ports: ports.slice(0, 120) };
    } catch (err) {
      return { ok: false, ports: [], error: err.message };
    }
  });

  ipcMain.handle('system:checkPortConflict', async (_event, projectId, command) => {
    try {
      const targetPort = extractTargetPort(projectId, command);
      if (!targetPort) return { conflict: false, port: null };
      const ports = await getTcpListeningEntries();
      const baseId = String(projectId || '').split('::')[0];
      const match = ports.find((p) => p.port === targetPort && p.projectId !== baseId);
      if (!match) return { conflict: false, port: targetPort };
      return {
        conflict: true,
        port: targetPort,
        pid: match.pid,
        processName: match.processName,
        projectName: match.projectName || '',
      };
    } catch {
      return { conflict: false, port: null };
    }
  });

  ipcMain.handle('system:waitForPort', async (_event, port, timeoutMs = 15000) => {
    const p = parseInt(port, 10);
    if (!p || p < 1 || p > 65535) return { ready: false };
    const deadline = Date.now() + Math.min(Math.max(Number(timeoutMs) || 15000, 1000), 60000);
    while (Date.now() < deadline) {
      const ok = await isPortAcceptingTcp(p);
      if (ok) return { ready: true, port: p };
      await new Promise((r) => setTimeout(r, 350));
    }
    return { ready: false, port: p };
  });

  ipcMain.handle('system:killPid', async (_event, pid) => {
    try {
      await execFileAsync('taskkill', ['/PID', String(pid), '/F', '/T'], { windowsHide: true });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('system:notify', (_event, title, body) => {
    sendNativeNotification(title, body);
    return { ok: true };
  });

  // Custom Project Templates
  ipcMain.handle('templates:list', () => {
    const dir = path.join(app.getPath('userData'), 'templates');
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name);
  });

  ipcMain.handle('templates:saveFromProject', (_event, projectPath, templateName) => {
    const clean = (templateName || '').trim().replace(/[<>:"/\\|?*]/g, '-');
    if (!clean || !projectPath || !fs.existsSync(projectPath)) {
      return { ok: false, error: 'Nome ou projeto inválido.' };
    }
    try {
      const dest = path.join(app.getPath('userData'), 'templates', clean);
      if (fs.existsSync(dest)) fs.rmSync(dest, { recursive: true, force: true });
      copyTemplateDir(projectPath, dest);
      return { ok: true, name: clean };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('templates:delete', (_event, templateName) => {
    const dest = path.join(app.getPath('userData'), 'templates', templateName);
    if (fs.existsSync(dest)) fs.rmSync(dest, { recursive: true, force: true });
    return { ok: true };
  });

  ipcMain.handle('app:createDesktopShortcut', async () => {
    try {
      const desktopDir = app.getPath('desktop');
      const lnkPath = path.join(desktopDir, 'Solario - Project Hub.lnk');
      const icoPath = getAppIconPath(true);
      const iconClause = icoPath ? `$s.IconLocation = '${icoPath.replace(/'/g, "''")}';` : '';
      let psCmd = '';
      if (app.isPackaged) {
        const exePath = process.execPath;
        psCmd = `$s = (New-Object -COM WScript.Shell).CreateShortcut('${lnkPath.replace(/'/g, "''")}'); $s.TargetPath = '${exePath.replace(/'/g, "''")}'; $s.WorkingDirectory = '${path.dirname(exePath).replace(/'/g, "''")}'; ${iconClause} $s.Description = 'Solario - Project Hub'; $s.Save()`;
      } else {
        const projectDir = path.join(__dirname, '..');
        const vbsPath = path.join(projectDir, 'launch-silent.vbs');
        const vbsContent = `Set WshShell = CreateObject("WScript.Shell")\r\nWshShell.CurrentDirectory = "${projectDir.replace(/\\/g, '\\\\')}"\r\nWshShell.Run "cmd /c npx electron .", 0, False\r\n`;
        fs.writeFileSync(vbsPath, vbsContent, 'utf8');
        psCmd = `$s = (New-Object -COM WScript.Shell).CreateShortcut('${lnkPath.replace(/'/g, "''")}'); $s.TargetPath = 'wscript.exe'; $s.Arguments = '"${vbsPath}"'; $s.WorkingDirectory = '${projectDir.replace(/'/g, "''")}'; ${iconClause} $s.Description = 'Solario - Project Hub'; $s.Save()`;
      }
      await execFileAsync('powershell.exe', ['-NoProfile', '-Command', psCmd], { windowsHide: true });
      return { ok: true, path: lnkPath };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('projects:pickBanner', async (_event, projectId, storageMode) => {
    const result = await dialog.showOpenDialog({
      title: 'Escolher imagem de banner',
      properties: ['openFile'],
      filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const src = result.filePaths[0];
    const ext = path.extname(src) || '.png';
    if (storageMode === 'local') {
      const settings = readJsonStore('settings.json', {});
      const rootDir = settings.rootDir || '';
      const projectDir = resolveProjectDir(rootDir, projectId);
      if (!projectDir) return null;
      const assetsDir = path.join(projectDir, '.projecthub', 'assets');
      fs.mkdirSync(assetsDir, { recursive: true });
      const fileName = `banner-${Date.now()}${ext}`;
      fs.copyFileSync(src, path.join(assetsDir, fileName));
      return `.projecthub/assets/${fileName}`;
    }

    const bannersDir = path.join(app.getPath('userData'), 'banners');
    fs.mkdirSync(bannersDir, { recursive: true });
    const safeId = projectId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${safeId}-${Date.now()}${ext}`;
    const dest = path.join(bannersDir, fileName);
    fs.copyFileSync(src, dest);
    return `hub://banners/${fileName}`;
  });

  ipcMain.handle('projects:pickIcon', async (_event, projectId, storageMode) => {
    const result = await dialog.showOpenDialog({
      title: 'Escolher imagem de ícone',
      properties: ['openFile'],
      filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'ico'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const src = result.filePaths[0];
    const ext = path.extname(src) || '.png';
    if (storageMode === 'local') {
      const settings = readJsonStore('settings.json', {});
      const rootDir = settings.rootDir || '';
      const projectDir = resolveProjectDir(rootDir, projectId);
      if (!projectDir) return null;
      const assetsDir = path.join(projectDir, '.projecthub', 'assets');
      fs.mkdirSync(assetsDir, { recursive: true });
      const fileName = `icon-${Date.now()}${ext}`;
      fs.copyFileSync(src, path.join(assetsDir, fileName));
      return `.projecthub/assets/${fileName}`;
    }

    const iconsDir = path.join(app.getPath('userData'), 'icons');
    fs.mkdirSync(iconsDir, { recursive: true });
    const safeId = projectId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${safeId}-${Date.now()}${ext}`;
    fs.copyFileSync(src, path.join(iconsDir, fileName));
    return `hub://icons/${fileName}`;
  });

  ipcMain.handle('projects:listFiles', async (_event, dirPath) => {
    try {
      if (!dirPath || !fs.existsSync(dirPath)) return [];
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      const items = entries
        .filter((e) => e.name !== 'node_modules' && e.name !== '.git' && e.name !== '__pycache__')
        .map((e) => {
          const fullPath = path.join(dirPath, e.name);
          let size = 0;
          try {
            if (e.isFile()) size = fs.statSync(fullPath).size;
          } catch {
            // ignore stat error
          }
          return {
            name: e.name,
            path: fullPath,
            isDir: e.isDirectory(),
            size,
          };
        });
      return items.sort((a, b) => {
        if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
    } catch {
      return [];
    }
  });

  ipcMain.handle('projects:readFilePreview', async (_event, filePath) => {
    try {
      const stat = fs.statSync(filePath);
      if (stat.size > 256 * 1024) {
        return { ok: false, content: 'Arquivo muito grande para preview (> 256 KB).' };
      }
      const ext = path.extname(filePath).toLowerCase();
      const binaryExts = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.pdf', '.zip', '.exe', '.dll']);
      if (binaryExts.has(ext)) {
        return { ok: false, content: `Arquivo binário (${ext}). Clique em "Abrir" para visualizar.` };
      }
      const content = fs.readFileSync(filePath, 'utf8');
      return { ok: true, content };
    } catch (err) {
      return { ok: false, content: `Não foi possível ler o arquivo: ${err.message}` };
    }
  });

  ipcMain.handle('projects:readEnv', (_event, projectPath) => {
    const envPath = path.join(projectPath, '.env');
    if (!fs.existsSync(envPath)) {
      return { exists: false, content: '' };
    }
    try {
      return { exists: true, content: fs.readFileSync(envPath, 'utf8') };
    } catch (err) {
      return { exists: false, content: '', error: err.message };
    }
  });

  ipcMain.handle('projects:saveEnv', (_event, projectPath, content) => {
    try {
      fs.writeFileSync(path.join(projectPath, '.env'), content, 'utf8');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('projects:syncEnvFromExample', (_event, projectPath) => {
    try {
      const candidates = ['.env.example', '.env.sample', '.env.template'];
      const files = fs.readdirSync(projectPath);
      const exampleName = files.find((f) => candidates.includes(f.toLowerCase()));
      if (!exampleName) {
        return { ok: false, error: 'Nenhum arquivo .env.example encontrado.' };
      }

      const exampleRaw = fs.readFileSync(path.join(projectPath, exampleName), 'utf8');
      const envPath = path.join(projectPath, '.env');
      const currentRaw = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';

      const existingKeys = new Set();
      for (const rawLine of currentRaw.split(/\r?\n/)) {
        const trimmed = rawLine.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const clean = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed;
        const eqIdx = clean.indexOf('=');
        if (eqIdx > 0) existingKeys.add(clean.slice(0, eqIdx).trim());
      }

      const linesToAdd = [];
      const addedKeys = [];
      for (const rawLine of exampleRaw.split(/\r?\n/)) {
        const trimmed = rawLine.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const clean = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed;
        const eqIdx = clean.indexOf('=');
        if (eqIdx > 0) {
          const key = clean.slice(0, eqIdx).trim();
          const val = clean.slice(eqIdx + 1);
          if (key && !existingKeys.has(key)) {
            existingKeys.add(key);
            addedKeys.push(key);
            linesToAdd.push(`${key}=${val}`);
          }
        }
      }

      if (addedKeys.length === 0) {
        return { ok: true, addedKeys: [], content: currentRaw };
      }

      const base = currentRaw.replace(/\s+$/, '');
      const nextContent = (base ? `${base}\n` : '') + linesToAdd.join('\n') + '\n';
      fs.writeFileSync(envPath, nextContent, 'utf8');
      return { ok: true, addedKeys, content: nextContent };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('projects:ignoreEnvInGit', (_event, projectPath) => {
    try {
      const gitignorePath = path.join(projectPath, '.gitignore');
      const current = fs.existsSync(gitignorePath) ? fs.readFileSync(gitignorePath, 'utf8') : '';
      const already = current.split(/\r?\n/).some((line) => {
        const t = line.trim();
        return t === '.env' || t === '/.env' || t === '.env*' || t === '.env.*' || t === '*.env';
      });
      if (already) return { ok: true, already: true };
      const prefix = current && !current.endsWith('\n') ? '\n' : '';
      fs.writeFileSync(gitignorePath, `${current}${prefix}.env\n`, 'utf8');
      return { ok: true, already: false };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('projects:getDiskInfo', async (_event, projectPath) => {
    const targets = ['node_modules', '.venv', 'venv', '__pycache__'];
    const found = [];
    for (const dirName of targets) {
      const targetPath = path.join(projectPath, dirName);
      if (fs.existsSync(targetPath)) {
        const bytes = await getDirSizeBytesAsync(targetPath, 5);
        found.push({ name: dirName, bytes });
      }
    }
    return { items: found };
  });

  ipcMain.handle('projects:cleanDeps', (_event, projectPath, dirName) => {
    const allowed = new Set(['node_modules', '.venv', 'venv', '__pycache__']);
    if (!allowed.has(dirName)) return { ok: false, error: 'Pasta não permitida.' };
    const targetPath = path.join(projectPath, dirName);
    if (!fs.existsSync(targetPath)) return { ok: false, error: 'Pasta não encontrada.' };
    try {
      fs.rmSync(targetPath, { recursive: true, force: true });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('github:verifyToken', async (_event, token) => {
    if (!token || !token.trim()) return { ok: false, error: 'Token vazio.' };
    try {
      const res = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'ProjectHub-Electron',
        },
      });
      if (!res.ok) {
        return { ok: false, error: `Token inválido (HTTP ${res.status}).` };
      }
      const user = await res.json();
      const current = readJsonStore('settings.json', {});
      writeJsonStore('settings.json', {
        ...current,
        githubToken: token.trim(),
        githubUser: user.login || '',
      });
      return { ok: true, login: user.login, avatar: user.avatar_url };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('github:listRepos', async () => {
    const settings = readJsonStore('settings.json', {});
    const token = (settings.githubToken || '').trim();
    if (!token) return { ok: false, error: 'GitHub não conectado.', repos: [] };
    try {
      const res = await fetch(
        'https://api.github.com/user/repos?sort=updated&per_page=100&affiliation=owner,collaborator',
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'User-Agent': 'ProjectHub-Electron',
          },
        }
      );
      if (!res.ok) {
        return { ok: false, error: `Erro GitHub (HTTP ${res.status})`, repos: [] };
      }
      const raw = await res.json();
      const repos = (Array.isArray(raw) ? raw : []).map((r) => ({
        id: r.id,
        name: r.name,
        fullName: r.full_name,
        description: r.description || '',
        cloneUrl: r.clone_url,
        htmlUrl: r.html_url,
        isPrivate: Boolean(r.private),
        language: r.language || '',
        updatedAt: r.updated_at || '',
      }));
      return { ok: true, repos };
    } catch (err) {
      return { ok: false, error: err.message, repos: [] };
    }
  });

  ipcMain.handle('github:publish', async (_event, { projectPath, repoName, description, isPrivate }) => {
    const settings = readJsonStore('settings.json', {});
    const token = (settings.githubToken || '').trim();
    if (!token) {
      return { ok: false, error: 'Configure seu GitHub Token em "Tema / Configurações" primeiro.' };
    }

    const cleanRepoName = (repoName || path.basename(projectPath)).trim().replace(/\s+/g, '-');
    try {
      const res = await fetch('https://api.github.com/user/repos', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'ProjectHub-Electron',
        },
        body: JSON.stringify({
          name: cleanRepoName,
          description: description || '',
          private: Boolean(isPrivate),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.message || `Erro GitHub (HTTP ${res.status})` };
      }

      const cloneUrl = data.clone_url;
      const htmlUrl = data.html_url;

      if (!fs.existsSync(path.join(projectPath, '.git'))) {
        await runGitCommand(projectPath, ['init']);
      }
      await runGitCommand(projectPath, ['branch', '-M', 'main']);

      const gitignorePath = path.join(projectPath, '.gitignore');
      if (!fs.existsSync(gitignorePath) && fs.existsSync(path.join(projectPath, 'package.json'))) {
        fs.writeFileSync(gitignorePath, 'node_modules/\ndist/\n.DS_Store\n*.log\n', 'utf8');
      }

      const existingRemote = await runGitCommand(projectPath, ['remote', 'get-url', 'origin']);
      if (existingRemote.ok) {
        await runGitCommand(projectPath, ['remote', 'set-url', 'origin', cloneUrl]);
      } else {
        await runGitCommand(projectPath, ['remote', 'add', 'origin', cloneUrl]);
      }

      const hasCommits = await runGitCommand(projectPath, ['rev-parse', '--verify', 'HEAD']);
      if (!hasCommits.ok) {
        await runGitCommand(projectPath, ['add', '.']);
        await runGitCommand(projectPath, ['commit', '-m', 'Initial commit']);
      }

      const pushRes = await runGitCommand(projectPath, ['push', '-u', 'origin', 'main']);
      if (!pushRes.ok) {
        return { ok: false, error: `Repo criado (${htmlUrl}), mas falhou o push: ${pushRes.output}`, htmlUrl };
      }

      return { ok: true, htmlUrl, cloneUrl };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('app:consumePendingDeepLink', () => {
    const next = pendingDeepLink;
    pendingDeepLink = null;
    return next;
  });

  const parseGitHubOwnerRepo = (remoteUrl) => {
    if (!remoteUrl || typeof remoteUrl !== 'string') return null;
    const m = remoteUrl.match(/github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?\/?$/i);
    if (!m) return null;
    return { owner: m[1], repo: m[2] };
  };

  const fetchGitHubRepoHealth = async (remoteUrl, token, forceRefresh = false) => {
    const parsed = parseGitHubOwnerRepo(remoteUrl);
    if (!parsed) return { ok: false, error: 'URL não é do GitHub.' };
    const cacheKey = `${parsed.owner}/${parsed.repo}`.toLowerCase();
    const cached = githubHealthCache.get(cacheKey);
    const ttl = cached?.data?.ok ? 5 * 60 * 1000 : 2 * 60 * 1000;
    if (!forceRefresh && cached && Date.now() - cached.ts < ttl) {
      return cached.data;
    }

    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ProjectHub-Electron',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    try {
      const base = `https://api.github.com/repos/${parsed.owner}/${parsed.repo}`;
      const [repoRes, pullsRes, runsRes] = await Promise.all([
        fetch(base, { headers }),
        fetch(`${base}/pulls?state=open&per_page=30`, { headers }),
        fetch(`${base}/actions/runs?per_page=1`, { headers }),
      ]);

      if (!repoRes.ok) {
        const errData = { ok: false, error: `GitHub HTTP ${repoRes.status}` };
        githubHealthCache.set(cacheKey, { ts: Date.now(), data: errData });
        return errData;
      }
      const repoJson = await repoRes.json();
      const pullsJson = pullsRes.ok ? await pullsRes.json() : [];
      const runsJson = runsRes.ok ? await runsRes.json() : { workflow_runs: [] };

      const openPrs = Array.isArray(pullsJson) ? pullsJson.length : 0;
      const totalOpen = Number(repoJson.open_issues_count) || 0;
      const openIssues = Math.max(0, totalOpen - openPrs);

      const latestRun = Array.isArray(runsJson.workflow_runs) ? runsJson.workflow_runs[0] : null;
      let ciStatus = 'none';
      if (latestRun) {
        if (latestRun.status !== 'completed') ciStatus = 'in_progress';
        else if (latestRun.conclusion === 'success') ciStatus = 'success';
        else if (latestRun.conclusion === 'failure' || latestRun.conclusion === 'timed_out') ciStatus = 'failure';
        else if (latestRun.conclusion === 'cancelled') ciStatus = 'cancelled';
      }

      const data = {
        ok: true,
        owner: parsed.owner,
        repo: parsed.repo,
        htmlUrl: repoJson.html_url || `https://github.com/${parsed.owner}/${parsed.repo}`,
        openPrs,
        openIssues,
        ciStatus,
        ciName: latestRun?.name || '',
        ciUrl: latestRun?.html_url || `${repoJson.html_url || ''}/actions`,
      };
      githubHealthCache.set(cacheKey, { ts: Date.now(), data });
      return data;
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  ipcMain.handle('github:repoHealth', async (_event, remoteUrl, forceRefresh = false) => {
    const settings = readJsonStore('settings.json', {});
    const token = (settings.githubToken || '').trim();
    return fetchGitHubRepoHealth(remoteUrl, token, forceRefresh);
  });

  ipcMain.handle('github:batchHealth', async (_event, items = [], forceRefresh = false) => {
    const settings = readJsonStore('settings.json', {});
    const token = (settings.githubToken || '').trim();
    const list = (Array.isArray(items) ? items : []).slice(0, 24);
    const results = {};
    const chunkSize = 4;
    for (let i = 0; i < list.length; i += chunkSize) {
      const chunk = list.slice(i, i + chunkSize);
      await Promise.all(
        chunk.map(async (item) => {
          if (!item?.id || !item?.remoteUrl) return;
          const res = await fetchGitHubRepoHealth(item.remoteUrl, token, forceRefresh);
          if (res.ok) results[item.id] = res;
        })
      );
    }
    return { ok: true, results };
  });

  ipcMain.handle('docker:status', async (_event, projectPath) => {
    try {
      const { stdout } = await execFileAsync('docker', ['compose', 'ps', '--format', 'json'], {
        cwd: projectPath,
        timeout: 4500,
        windowsHide: true,
      });
      const raw = (stdout || '').trim();
      let parsedList = [];
      if (raw) {
        if (raw.startsWith('[')) {
          parsedList = JSON.parse(raw);
        } else {
          parsedList = raw
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)
            .map((l) => {
              try {
                return JSON.parse(l);
              } catch {
                return null;
              }
            })
            .filter(Boolean);
        }
      }
      const services = parsedList.map((s) => ({
        name: s.Service || s.Name || 'service',
        state: (s.State || '').toLowerCase(),
        status: s.Status || s.State || '',
        ports: s.Ports || '',
      }));
      return { ok: true, available: true, services };
    } catch (err) {
      const msg = String(err.stderr || err.message || '');
      const offline = /cannot connect|is the docker daemon running|not recognized|enoent/i.test(msg);
      return { ok: false, available: !offline, services: [], error: msg.trim() };
    }
  });

  ipcMain.handle('docker:action', async (_event, projectPath, action) => {
    const allowed = {
      up: ['compose', 'up', '-d'],
      down: ['compose', 'down'],
      restart: ['compose', 'restart'],
    };
    const args = allowed[action];
    if (!args) return { ok: false, error: 'Ação Docker inválida.' };
    try {
      const { stdout, stderr } = await execFileAsync('docker', args, {
        cwd: projectPath,
        timeout: 60000,
        windowsHide: true,
      });
      return { ok: true, output: [stdout, stderr].filter(Boolean).join('\n').trim() || `docker ${args.join(' ')} concluído.` };
    } catch (err) {
      return { ok: false, error: [err.stderr, err.message].filter(Boolean).join('\n').trim() };
    }
  });

  ipcMain.handle('projects:clone', async (_event, { repoUrl, folderName, groupName, openWith }) => {
    const url = (repoUrl || '').trim();
    if (!url) return { ok: false, error: 'URL do repositório vazia.' };

    const settings = readJsonStore('settings.json', {});
    const rootDir = settings.rootDir || '';
    const derivedName = sanitizeFolderSegment(
      folderName || url.split('/').pop()?.replace(/\.git$/i, '') || 'projeto-clonado'
    );
    const cleanGroup = sanitizeFolderSegment(groupName);
    const parentDir = cleanGroup ? path.join(rootDir, cleanGroup) : rootDir;
    const targetDir = path.join(parentDir, derivedName);

    if (fs.existsSync(targetDir)) {
      return { ok: false, error: `A pasta "${cleanGroup ? `${cleanGroup}/${derivedName}` : derivedName}" já existe.` };
    }

    if (cleanGroup) {
      fs.mkdirSync(parentDir, { recursive: true });
    }

    const cloneRes = await runGitCommand(parentDir, ['clone', url, derivedName]);
    if (!cloneRes.ok) {
      return { ok: false, error: cloneRes.output };
    }

    if (openWith && openWith !== 'none') {
      openWithEditor(targetDir, openWith, settings.customEditors || []);
    }

    return { ok: true, name: derivedName, groupName: cleanGroup, path: targetDir };
  });

  ipcMain.handle('projects:create', async (_event, { name, groupName, template, initGit, createReadme, openWith }) => {
    const cleanName = sanitizeFolderSegment(name);
    if (!cleanName) return { ok: false, error: 'Nome inválido.' };

    const settings = readJsonStore('settings.json', {});
    const rootDir = settings.rootDir || '';
    const cleanGroup = sanitizeFolderSegment(groupName);
    const parentDir = cleanGroup ? path.join(rootDir, cleanGroup) : rootDir;
    const targetDir = path.join(parentDir, cleanName);

    if (fs.existsSync(targetDir)) {
      return { ok: false, error: 'Já existe uma pasta com esse nome.' };
    }

    if (cleanGroup) {
      fs.mkdirSync(parentDir, { recursive: true });
      const groupMarker = path.join(parentDir, '.projecthub-group');
      if (!fs.existsSync(groupMarker)) {
        fs.writeFileSync(groupMarker, '', 'utf8');
      }
    }

    fs.mkdirSync(targetDir, { recursive: true });

    if (createReadme) {
      fs.writeFileSync(
        path.join(targetDir, 'README.md'),
        `# ${cleanName}\n\nProjeto criado via Solario - Project Hub.\n`,
        'utf8'
      );
    }

    if (template && template.startsWith('custom:')) {
      const tplName = template.slice('custom:'.length);
      const tplDir = path.join(app.getPath('userData'), 'templates', tplName);
      if (fs.existsSync(tplDir)) {
        copyTemplateDir(tplDir, targetDir);
      }
    } else if (template === 'web') {
      fs.writeFileSync(
        path.join(targetDir, 'index.html'),
        `<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${cleanName}</title>\n  <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n  <h1>${cleanName}</h1>\n  <script src="script.js"></script>\n</body>\n</html>\n`,
        'utf8'
      );
      fs.writeFileSync(path.join(targetDir, 'style.css'), `body {\n  font-family: system-ui, sans-serif;\n  margin: 2rem;\n}\n`, 'utf8');
      fs.writeFileSync(path.join(targetDir, 'script.js'), `console.log('${cleanName} pronto!');\n`, 'utf8');
    } else if (template === 'python') {
      fs.writeFileSync(
        path.join(targetDir, 'main.py'),
        `def main():\n    print("Olá de ${cleanName}!")\n\nif __name__ == "__main__":\n    main()\n`,
        'utf8'
      );
      fs.writeFileSync(path.join(targetDir, 'requirements.txt'), '', 'utf8');
    } else if (template === 'node') {
      fs.writeFileSync(
        path.join(targetDir, 'package.json'),
        JSON.stringify(
          {
            name: cleanName.toLowerCase().replace(/\s+/g, '-'),
            version: '1.0.0',
            main: 'index.js',
            scripts: { start: 'node index.js' },
          },
          null,
          2
        ),
        'utf8'
      );
      fs.writeFileSync(path.join(targetDir, 'index.js'), `console.log('${cleanName} iniciado!');\n`, 'utf8');
    } else if (template === 'react-vite') {
      fs.writeFileSync(
        path.join(targetDir, 'package.json'),
        JSON.stringify(
          {
            name: cleanName.toLowerCase().replace(/\s+/g, '-'),
            version: '1.0.0',
            type: 'module',
            scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
            dependencies: { react: '^18.3.1', 'react-dom': '^18.3.1' },
            devDependencies: { '@vitejs/plugin-react': '^4.3.4', vite: '^6.0.3' },
          },
          null,
          2
        ),
        'utf8'
      );
      fs.writeFileSync(
        path.join(targetDir, 'index.html'),
        `<!DOCTYPE html>\n<html lang="pt-BR">\n<head><meta charset="UTF-8" /><title>${cleanName}</title></head>\n<body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body>\n</html>\n`,
        'utf8'
      );
      fs.mkdirSync(path.join(targetDir, 'src'), { recursive: true });
      fs.writeFileSync(
        path.join(targetDir, 'src', 'main.jsx'),
        `import React from 'react';\nimport ReactDOM from 'react-dom/client';\nimport App from './App.jsx';\n\nReactDOM.createRoot(document.getElementById('root')).render(<App />);\n`,
        'utf8'
      );
      fs.writeFileSync(
        path.join(targetDir, 'src', 'App.jsx'),
        `export default function App() {\n  return <h1>${cleanName}</h1>;\n}\n`,
        'utf8'
      );
    }

    if (initGit) {
      await runGitCommand(targetDir, ['init']);
    }

    if (openWith && openWith !== 'none') {
      openWithEditor(targetDir, openWith, settings.customEditors || []);
    }

    return { ok: true, path: targetDir, name: cleanName, groupName: cleanGroup };
  });

  ipcMain.handle('projects:moveToGroup', (_event, { projectId, targetGroup }) => {
    try {
      const settings = readJsonStore('settings.json', {});
      const rootDir = settings.rootDir || '';
      if (!rootDir || !projectId) return { ok: false, error: 'Projeto ou workspace inválido.' };

      for (const procId of runningProcesses.keys()) {
        if (procId === projectId || procId.startsWith(`${projectId}::`)) {
          return { ok: false, error: 'Pare os processos em execução deste projeto antes de mover a pasta.' };
        }
      }

      const srcDir = resolveProjectDir(rootDir, projectId);
      if (!srcDir || !fs.existsSync(srcDir)) {
        return { ok: false, error: 'Pasta do projeto não encontrada.' };
      }

      const folderName = path.basename(srcDir);
      const cleanGroup = sanitizeFolderSegment(targetGroup);
      const destParent = cleanGroup ? path.join(rootDir, cleanGroup) : rootDir;
      const destDir = path.join(destParent, folderName);

      if (path.resolve(srcDir) === path.resolve(destDir)) {
        return { ok: true, unchanged: true, newId: projectId, newPath: srcDir, groupName: cleanGroup };
      }
      if (fs.existsSync(destDir)) {
        return { ok: false, error: `Já existe uma pasta "${folderName}" no destino.` };
      }

      if (cleanGroup) {
        fs.mkdirSync(destParent, { recursive: true });
        const groupMarker = path.join(destParent, '.projecthub-group');
        if (!fs.existsSync(groupMarker)) {
          fs.writeFileSync(groupMarker, '', 'utf8');
        }
      }

      fs.renameSync(srcDir, destDir);
      const newId = cleanGroup ? `${cleanGroup}/${folderName}` : folderName;

      // Migrate central metadata key cleanly
      const metaMap = readJsonStore('projects-meta.json', {});
      if (metaMap[projectId]) {
        metaMap[newId] = metaMap[projectId];
        delete metaMap[projectId];
        writeJsonStore('projects-meta.json', metaMap);
      }

      // Migrate routine step references if any
      if (Array.isArray(settings.routines) && settings.routines.length > 0) {
        let changed = false;
        const nextRoutines = settings.routines.map((r) => ({
          ...r,
          steps: (r.steps || []).map((s) => {
            if (s.projectId === projectId) {
              changed = true;
              return { ...s, projectId: newId };
            }
            return s;
          }),
        }));
        if (changed) {
          writeJsonStore('settings.json', { ...settings, routines: nextRoutines });
        }
      }

      startRootWatcher(rootDir);
      return { ok: true, newId, newPath: destDir, groupName: cleanGroup };
    } catch (err) {
      return {
        ok: false,
        error:
          err.code === 'EPERM' || err.code === 'EBUSY'
            ? 'A pasta está em uso por algum editor ou terminal. Feche o editor/terminal e tente novamente.'
            : err.message,
      };
    }
  });

  ipcMain.handle('editors:detect', (_event, forceRefresh = false) => {
    const settings = readJsonStore('settings.json', {});
    const detected = detectInstalledEditors(Boolean(forceRefresh));
    const custom = (settings.customEditors || []).map((c) => ({
      id: c.id,
      name: c.name,
      cli: '',
      installed: Boolean(c.exePath && fs.existsSync(c.exePath)),
      exePath: c.exePath || '',
      custom: true,
    }));
    return [...detected, ...custom];
  });

  ipcMain.handle('editors:pickExe', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Selecionar executável da IDE / Editor (.exe)',
      properties: ['openFile'],
      filters: [{ name: 'Executáveis', extensions: ['exe', 'cmd', 'bat'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    const exePath = result.filePaths[0];
    const name = path.basename(exePath, path.extname(exePath));
    return { id: `custom-${Date.now()}`, name, exePath };
  });

  ipcMain.handle('actions:openEditor', (_event, projectPath, editorId) => {
    const settings = readJsonStore('settings.json', {});
    return openWithEditor(projectPath, editorId, settings.customEditors || []);
  });

  ipcMain.handle('actions:openVSCode', (_event, projectPath) => {
    spawnDetached('code', [projectPath], { shell: true, windowsHide: true });
    return { ok: true };
  });

  ipcMain.handle('actions:openAntigravity', (_event, projectPath) => {
    const exe = findAntigravityExe();
    if (exe) {
      spawnDetached(exe, [projectPath], { windowsHide: false });
      return { ok: true };
    }
    spawnDetached('agy', [projectPath], { shell: true, windowsHide: true });
    return { ok: true };
  });

  ipcMain.handle('actions:openTerminal', (_event, projectPath, shellType) => {
    const targetDir = projectPath && fs.existsSync(projectPath) ? projectPath : app.getPath('home');
    const settings = readJsonStore('settings.json', {});
    const chosen = shellType || settings.terminal || 'cmd';
    if (chosen === 'wt') {
      spawnDetached('wt.exe', ['-d', targetDir], { cwd: targetDir, windowsHide: false });
    } else if (chosen === 'powershell') {
      spawnDetached('cmd.exe', ['/c', 'start', '/D', targetDir, 'powershell.exe', '-NoExit'], {
        cwd: targetDir,
        windowsHide: true,
      });
    } else {
      spawnDetached('cmd.exe', ['/c', 'start', '/D', targetDir, 'cmd.exe', '/k'], {
        cwd: targetDir,
        windowsHide: true,
      });
    }
    return { ok: true };
  });

  ipcMain.handle('actions:openExplorer', async (_event, projectPath) => {
    await shell.openPath(projectPath);
    return { ok: true };
  });

  ipcMain.handle('actions:openUrl', async (_event, url) => {
    if (!url || !/^https?:\/\//i.test(url)) return { ok: false };
    await shell.openExternal(url);
    return { ok: true };
  });

  ipcMain.handle('actions:runCommand', (_event, projectPath, command) => {
    if (!command || !command.trim()) return { ok: false, error: 'Comando vazio' };
    const targetDir = projectPath && fs.existsSync(projectPath) ? projectPath : app.getPath('home');
    spawnDetached('cmd.exe', ['/c', 'start', '/D', targetDir, 'cmd.exe', '/k', command], {
      cwd: targetDir,
      windowsHide: true,
    });
    return { ok: true };
  });

  const recordRunnerTimeSession = (projectId, entry) => {
    if (!entry || !entry.startedAt) return;
    const endTime = Date.now();
    const durationSeconds = Math.round((endTime - entry.startedAt) / 1000);
    if (durationSeconds < 5) return;
    const baseProjectId = String(projectId).split('::')[0];
    const store = readJsonStore('time-tracking.json', { entries: [] });
    const entries = Array.isArray(store.entries) ? store.entries : [];
    const cutoff = endTime - 90 * 24 * 60 * 60 * 1000;
    const pruned = entries.filter((e) => (e.endTime || 0) >= cutoff).slice(-1999);
    pruned.push({
      id: `rt_${endTime}_${Math.random().toString(36).slice(2, 6)}`,
      projectId,
      baseProjectId,
      startTime: entry.startedAt,
      endTime,
      durationSeconds,
      date: new Date(entry.startedAt).toISOString().slice(0, 10),
      command: entry.command || '',
    });
    writeJsonStore('time-tracking.json', { entries: pruned });
  };

  const startRunnerProcess = (projectId, projectPath, command) => {
    if (!command || !command.trim()) return { ok: false, error: 'Comando vazio' };
    if (runningProcesses.has(projectId)) {
      return { ok: false, error: 'Já existe um processo rodando para este projeto.' };
    }

    const child = spawn(command, {
      cwd: projectPath,
      shell: true,
      windowsHide: true,
    });

    const entry = {
      child,
      pid: child.pid,
      projectPath,
      command,
      startedAt: Date.now(),
      logs: [`$ ${command}\n`],
      detectedUrl: null,
      detectedPort: null,
    };
    runningProcesses.set(projectId, entry);

    const stripAnsi = (str) => str.replace(/\x1B\[[0-?]*[ -/]*[@-~]/g, '');

    const pushLog = (chunk) => {
      const text = chunk.toString();
      entry.logs.push(text);
      if (entry.logs.length > 300) entry.logs.shift();
      mainWindow?.webContents.send('runner:log', { projectId, text });

      if (!entry.detectedUrl) {
        const clean = stripAnsi(text);
        const match = clean.match(/https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0):\d+(?:\/[^\s"'<>]*)?/i);
        if (match) {
          entry.detectedUrl = match[0].replace('0.0.0.0', 'localhost').replace(/[.,;)]+$/, '');
          try {
            const parsedPort = parseInt(new URL(entry.detectedUrl).port, 10);
            if (parsedPort) {
              entry.detectedPort = parsedPort;
              const baseId = String(projectId).split('::')[0];
              const portCache = readJsonStore('project-ports.json', {});
              if (portCache[baseId] !== parsedPort) {
                portCache[baseId] = parsedPort;
                writeJsonStore('project-ports.json', portCache);
              }
            }
          } catch {}
          broadcastToWindows('runner:status', {
            projectId,
            running: true,
            command,
            detectedUrl: entry.detectedUrl,
          });
        }
      }
    };

    child.stdout?.on('data', pushLog);
    child.stderr?.on('data', pushLog);

    child.on('close', (code) => {
      pushLog(`\n[Processo encerrado com código ${code ?? 0}]\n`);
      recordRunnerTimeSession(projectId, entry);
      runningProcesses.delete(projectId);
      broadcastToWindows('runner:status', { projectId, running: false });
      if (code && code !== 0) {
        sendNativeNotification('Servidor encerrado com erro', `${projectId.split('::')[0]} parou (código ${code}).`);
      }
    });

    broadcastToWindows('runner:status', { projectId, running: true, command });
    return { ok: true };
  };

  const stopRunnerProcess = (projectId) => {
    const entry = runningProcesses.get(projectId);
    if (!entry) return false;
    try {
      spawn('taskkill', ['/pid', String(entry.child.pid), '/f', '/t'], { windowsHide: true });
    } catch {
      entry.child.kill();
    }
    return true;
  };

  ipcMain.handle('runner:start', (_event, projectId, projectPath, command) => {
    return startRunnerProcess(projectId, projectPath, command);
  });

  ipcMain.handle('runner:stop', (_event, projectId) => {
    return { ok: stopRunnerProcess(projectId) };
  });

  ipcMain.handle('runner:restart', async (_event, projectId, projectPath, command) => {
    if (runningProcesses.has(projectId)) {
      stopRunnerProcess(projectId);
      const deadline = Date.now() + 3000;
      while (runningProcesses.has(projectId) && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 150));
      }
      runningProcesses.delete(projectId);
    }
    return startRunnerProcess(projectId, projectPath, command);
  });

  ipcMain.handle('runner:list', () => {
    const result = {};
    for (const [id, entry] of runningProcesses.entries()) {
      result[id] = { running: true, command: entry.command, detectedUrl: entry.detectedUrl, logs: entry.logs.join('') };
    }
    return result;
  });

  ipcMain.handle('git:status', async (_event, projectPath) => {
    const [statusRes, logRes] = await Promise.all([
      runGitCommand(projectPath, ['status', '--short']),
      runGitCommand(projectPath, ['log', '-n', '5', '--oneline']),
    ]);
    return {
      ok: statusRes.ok,
      status: statusRes.output,
      log: logRes.output,
    };
  });

  ipcMain.handle('git:branches', async (_event, projectPath) => {
    const res = await runGitCommand(projectPath, ['branch', '--format=%(refname:short)']);
    const current = await runGitCommand(projectPath, ['rev-parse', '--abbrev-ref', 'HEAD']);
    const branches = res.ok ? res.output.split(/\r?\n/).map((b) => b.trim()).filter(Boolean) : [];
    return { current: current.ok ? current.output.trim() : '', branches };
  });

  ipcMain.handle('git:checkout', (_event, projectPath, branch) => {
    return runGitCommand(projectPath, ['checkout', branch]);
  });

  ipcMain.handle('git:diff', async (_event, projectPath) => {
    const res = await runGitCommand(projectPath, ['diff']);
    const text = res.ok ? res.output : '';
    return { ok: res.ok, diff: text.slice(0, 40000) };
  });

  ipcMain.handle('git:stashList', async (_event, projectPath) => {
    try {
      const { stdout } = await execFileAsync('git', ['stash', 'list', '--format=%gd|%gs|%cr'], {
        cwd: projectPath,
        timeout: 10000,
        windowsHide: true,
      });
      const stashes = stdout
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [ref, ...rest] = line.split('|');
          const timeAgo = rest.length > 1 ? rest.pop() : '';
          const message = rest.join('|');
          return { ref, message, timeAgo };
        });
      return { ok: true, stashes };
    } catch (err) {
      return { ok: false, stashes: [], output: err.message };
    }
  });

  ipcMain.handle('git:stashSave', (_event, projectPath, message, includeUntracked = true) => {
    const args = ['stash', 'push'];
    if (includeUntracked) args.push('-u');
    if (message && message.trim()) {
      args.push('-m', message.trim());
    }
    return runGitCommand(projectPath, args);
  });

  ipcMain.handle('git:stashApply', (_event, projectPath, ref, pop = false) => {
    const args = ['stash', pop ? 'pop' : 'apply'];
    if (ref) args.push(ref);
    return runGitCommand(projectPath, args);
  });

  ipcMain.handle('git:stashDrop', (_event, projectPath, ref) => {
    const args = ['stash', 'drop'];
    if (ref) args.push(ref);
    return runGitCommand(projectPath, args);
  });

  ipcMain.handle('git:fetch', (_event, projectPath) => runGitCommand(projectPath, ['fetch']));
  ipcMain.handle('git:fetchAll', async () => {
    const settings = readJsonStore('settings.json', {});
    const rootDir = settings.rootDir || '';
    if (!rootDir) return { total: 0, okCount: 0 };
    const metaMap = readJsonStore('projects-meta.json', {});
    const projects = await scanProjects(rootDir, metaMap);
    const gitProjects = projects.filter((p) => p.git?.isGit && !p.archived);
    let okCount = 0;
    await Promise.all(
      gitProjects.map(async (p) => {
        const res = await runGitCommand(p.path, ['fetch', '--quiet']);
        if (res.ok) okCount += 1;
      })
    );
    return { total: gitProjects.length, okCount };
  });

  ipcMain.handle('git:pull', (_event, projectPath) => runGitCommand(projectPath, ['pull']));
  ipcMain.handle('git:pullAll', async () => {
    const settings = readJsonStore('settings.json', {});
    const rootDir = settings.rootDir || '';
    const metaMap = readJsonStore('projects-meta.json', {});
    const projects = await scanProjects(rootDir, metaMap);
    const gitProjects = projects.filter((p) => p.git?.isGit && !p.archived);
    let okCount = 0;
    let failCount = 0;
    await Promise.all(
      gitProjects.map(async (p) => {
        const res = await runGitCommand(p.path, ['pull']);
        if (res.ok) okCount += 1;
        else failCount += 1;
      })
    );
    return { total: gitProjects.length, okCount, failCount };
  });

  ipcMain.handle('git:activity', async (_event, onlyMine = true) => {
    const settings = readJsonStore('settings.json', {});
    const rootDir = settings.rootDir || '';
    const metaMap = readJsonStore('projects-meta.json', {});
    const projects = await scanProjects(rootDir, metaMap);
    const gitProjects = projects.filter((p) => p.git?.isGit && !p.archived);

    let globalAuthor = '';
    if (onlyMine) {
      const emailRes = await runGitCommand(rootDir, ['config', '--global', 'user.email']);
      const nameRes = await runGitCommand(rootDir, ['config', '--global', 'user.name']);
      const email = emailRes.ok && emailRes.output !== 'Comando executado com sucesso.' ? emailRes.output.trim() : '';
      const name = nameRes.ok && nameRes.output !== 'Comando executado com sucesso.' ? nameRes.output.trim() : '';
      globalAuthor = email || name;
    }

    const days = {};
    const byProject = [];
    let totalCommits = 0;

    await Promise.all(
      gitProjects.map(async (p) => {
        const args = ['log', '--since=112 days ago', '--format=%cs'];
        if (onlyMine) {
          let author = globalAuthor;
          if (!author) {
            const localEmail = await runGitCommand(p.path, ['config', 'user.email']);
            if (localEmail.ok && localEmail.output !== 'Comando executado com sucesso.') {
              author = localEmail.output.trim();
            }
          }
          if (author) {
            args.push(`--author=${author}`);
          }
        }
        const res = await runGitCommand(p.path, args);
        if (!res.ok || !res.output || res.output === 'Comando executado com sucesso.') return;
        const lines = res.output.split(/\r?\n/).filter((l) => /^\d{4}-\d{2}-\d{2}$/.test(l.trim()));
        if (lines.length === 0) return;
        totalCommits += lines.length;
        byProject.push({
          id: p.id,
          name: p.displayName,
          color: p.color,
          commits: lines.length,
        });
        for (const day of lines) {
          const d = day.trim();
          days[d] = (days[d] || 0) + 1;
        }
      })
    );

    byProject.sort((a, b) => b.commits - a.commits);

    // Calculate current streak with 1-day Streak Freeze tolerance
    let streak = 0;
    let freezeUsed = false;
    let consecutiveMisses = 0;
    const cursor = new Date();
    const fmt = (dt) => dt.toISOString().slice(0, 10);
    if (!days[fmt(cursor)]) {
      cursor.setDate(cursor.getDate() - 1);
    }
    for (let step = 0; step < 112; step += 1) {
      if (days[fmt(cursor)]) {
        streak += 1;
        consecutiveMisses = 0;
      } else if (!freezeUsed && streak > 0 && consecutiveMisses === 0) {
        // Check if the day before had commits before consuming the safety day
        const prev = new Date(cursor);
        prev.setDate(prev.getDate() - 1);
        if (days[fmt(prev)]) {
          freezeUsed = true;
          consecutiveMisses = 1;
        } else {
          break;
        }
      } else {
        break;
      }
      cursor.setDate(cursor.getDate() - 1);
    }

    return {
      days,
      totalCommits,
      activeDays: Object.keys(days).length,
      streak,
      freezeUsed,
      onlyMine: Boolean(onlyMine),
      authorLabel: globalAuthor,
      byProject: byProject.slice(0, 8),
    };
  });
  ipcMain.handle('git:push', (_event, projectPath) => runGitCommand(projectPath, ['push']));
  ipcMain.handle('git:commitAll', async (_event, projectPath, message) => {
    const addRes = await runGitCommand(projectPath, ['add', '.']);
    if (!addRes.ok) return addRes;
    return runGitCommand(projectPath, ['commit', '-m', message]);
  });

  // Embedded Interactive Terminal (node-pty)
  ipcMain.handle('pty:available', () => ({ available: Boolean(nodePty) }));

  ipcMain.handle('pty:list', (_event, projectId) => {
    const list = [];
    for (const [sessionId, s] of ptySessions.entries()) {
      if (!projectId || s.projectId === projectId) {
        list.push({
          sessionId,
          projectId: s.projectId,
          title: s.title,
          shellName: s.shellName,
          cwd: s.cwd,
          buffer: s.buffer,
        });
      }
    }
    return list;
  });

  ipcMain.handle('pty:create', (_event, { projectId, cwd, shellType, cols, rows, title } = {}) => {
    if (!nodePty) {
      return { ok: false, error: 'node-pty não disponível neste ambiente.' };
    }
    const targetCwd = cwd && fs.existsSync(cwd) ? cwd : app.getPath('home');
    const chosen = shellType === 'cmd' ? 'cmd.exe' : 'powershell.exe';
    const shellLabel = chosen === 'cmd.exe' ? 'CMD' : 'PowerShell';
    const sessionId = `pty_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    try {
      const ptyProc = nodePty.spawn(chosen, chosen === 'powershell.exe' ? ['-NoLogo'] : [], {
        name: 'xterm-256color',
        cols: Math.max(20, Number(cols) || 90),
        rows: Math.max(6, Number(rows) || 24),
        cwd: targetCwd,
        env: process.env,
      });

      const sessionObj = {
        pty: ptyProc,
        projectId: projectId || 'global',
        title: title || shellLabel,
        shellName: shellLabel,
        cwd: targetCwd,
        buffer: '',
      };
      ptySessions.set(sessionId, sessionObj);

      ptyProc.onData((data) => {
        sessionObj.buffer = (sessionObj.buffer + data).slice(-45000);
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('pty:data', { sessionId, data });
        }
      });

      ptyProc.onExit(({ exitCode }) => {
        ptySessions.delete(sessionId);
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('pty:exit', { sessionId, exitCode });
        }
      });

      return {
        ok: true,
        session: {
          sessionId,
          projectId: sessionObj.projectId,
          title: sessionObj.title,
          shellName: sessionObj.shellName,
          cwd: sessionObj.cwd,
          buffer: '',
        },
      };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('pty:write', (_event, sessionId, data) => {
    const session = ptySessions.get(sessionId);
    if (!session) return { ok: false };
    session.pty.write(data);
    return { ok: true };
  });

  ipcMain.handle('pty:resize', (_event, sessionId, cols, rows) => {
    const session = ptySessions.get(sessionId);
    if (!session) return { ok: false };
    try {
      session.pty.resize(Math.max(10, Number(cols) || 80), Math.max(4, Number(rows) || 24));
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });

  ipcMain.handle('pty:kill', (_event, sessionId) => {
    const session = ptySessions.get(sessionId);
    if (!session) return { ok: false };
    try {
      session.pty.kill();
    } catch {}
    ptySessions.delete(sessionId);
    return { ok: true };
  });

  // Passive Time Tracking Report
  ipcMain.handle('analytics:projectTimeReport', (_event, days = 30) => {
    const store = readJsonStore('time-tracking.json', { entries: [] });
    const entries = Array.isArray(store.entries) ? store.entries : [];
    const cutoff = Date.now() - Math.max(1, Number(days) || 30) * 24 * 60 * 60 * 1000;

    const runnerByProject = {};
    let totalRunnerSeconds = 0;

    for (const e of entries) {
      if ((e.endTime || 0) < cutoff) continue;
      const baseId = e.baseProjectId || String(e.projectId || '').split('::')[0];
      const dur = Number(e.durationSeconds) || 0;
      runnerByProject[baseId] = (runnerByProject[baseId] || 0) + dur;
      totalRunnerSeconds += dur;
    }

    const now = Date.now();
    for (const [procId, entry] of runningProcesses.entries()) {
      if (!entry.startedAt) continue;
      const activeDur = Math.max(0, Math.round((now - Math.max(entry.startedAt, cutoff)) / 1000));
      if (activeDur < 5) continue;
      const baseId = String(procId).split('::')[0];
      runnerByProject[baseId] = (runnerByProject[baseId] || 0) + activeDur;
      totalRunnerSeconds += activeDur;
    }

    return {
      ok: true,
      days: Number(days) || 30,
      totalRunnerSeconds,
      runnerByProject,
    };
  });

  createWindow();
  setupTray();
  setupAutoUpdater();
  registerGlobalShortcuts();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  isQuitting = true;
  globalShortcut.unregisterAll();
  const store = readJsonStore('time-tracking.json', { entries: [] });
  const entries = Array.isArray(store.entries) ? [...store.entries] : [];
  let addedTime = false;
  const endTime = Date.now();

  for (const [procId, entry] of runningProcesses.entries()) {
    try {
      const durationSeconds = entry.startedAt ? Math.round((endTime - entry.startedAt) / 1000) : 0;
      if (durationSeconds >= 5) {
        const baseProjectId = String(procId).split('::')[0];
        entries.push({
          id: `rt_${endTime}_${Math.random().toString(36).slice(2, 6)}`,
          projectId: procId,
          baseProjectId,
          startTime: entry.startedAt,
          endTime,
          durationSeconds,
          date: new Date(entry.startedAt).toISOString().slice(0, 10),
          command: entry.command || '',
        });
        addedTime = true;
      }
      spawn('taskkill', ['/pid', String(entry.child.pid), '/f', '/t'], { windowsHide: true });
    } catch {
      entry.child.kill();
    }
  }
  if (addedTime) {
    writeJsonStore('time-tracking.json', { entries: entries.slice(-2000) });
  }
  runningProcesses.clear();
  for (const session of ptySessions.values()) {
    try {
      session.pty.kill();
    } catch {}
  }
  ptySessions.clear();
});

app.on('window-all-closed', () => {
  const settings = readJsonStore('settings.json', {});
  if (settings.minimizeToTray && !isQuitting) return;
  if (process.platform !== 'darwin') app.quit();
});
