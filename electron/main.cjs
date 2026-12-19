const { app, BrowserWindow, ipcMain, shell, dialog, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { spawn, execFile } = require('child_process');
const { promisify } = require('util');
const { scanProjects, readReadmeContent } = require('./projectScanner.cjs');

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

const DEFAULT_ROOT = 'c:\\Users\\Leandro\\Documents\\Leandro\\projetinhos';
const runningProcesses = new Map(); // projectId -> { child, command, logs: string[] }
let mainWindow = null;
let rootWatcher = null;
let watchDebounceTimer = null;

function startRootWatcher(rootDir) {
  if (rootWatcher) {
    try {
      rootWatcher.close();
    } catch {
      // ignore
    }
    rootWatcher = null;
  }
  if (!rootDir || !fs.existsSync(rootDir)) return;
  try {
    rootWatcher = fs.watch(rootDir, { recursive: true }, (_eventType, filename) => {
      if (!filename) return;
      const normalized = filename.replace(/\\/g, '/');
      if (normalized.includes('node_modules/') || normalized.includes('.git/')) return;
      if (normalized.endsWith('.projecthub/project.json') || !normalized.includes('/')) {
        clearTimeout(watchDebounceTimer);
        watchDebounceTimer = setTimeout(() => {
          mainWindow?.webContents.send('projects:changed');
        }, 450);
      }
    });
  } catch {
    // Fallback silently if recursive watch is unsupported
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

const AI_GUIDE_CONTENT = `# Project Hub — Guia para IAs (.projecthub/project.json)

Este projeto usa o **Project Hub** para gerenciar identidade visual, tarefas, links, comandos e anotações localmente na pasta \`.projecthub/\`.

## Como ler e atualizar este arquivo
Qualquer agente de IA (Antigravity, Copilot, Cursor, etc.) pode ler e editar \`.projecthub/project.json\` diretamente para acompanhar o progresso do projeto.

### Estrutura do \`project.json\`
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
  "notes": "Anotações gerais do projeto"
}
\`\`\`

### Regras ao editar via IA
1. **Sempre preserve os campos existentes** que você não precisa alterar.
2. **Para adicionar uma tarefa**: insira um objeto em \`tasks\` com \`id\` único (timestamp em string), \`text\` claro e \`done: false\`.
3. **Para concluir uma tarefa**: altere \`done\` de \`false\` para \`true\` no item correspondente.
4. **Valores válidos para \`status\`**: \`"active"\`, \`"paused"\` ou \`"done"\`.
5. Mantenha o JSON válido e codificado em UTF-8.
`;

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

function writeLocalProjectHub(projectPath, data) {
  const hubDir = path.join(projectPath, '.projecthub');
  fs.mkdirSync(hubDir, { recursive: true });
  const cleanData = {
    ...data,
    icon: dehydrateAssetUrl(projectPath, data.icon),
    banner: dehydrateAssetUrl(projectPath, data.banner),
  };
  delete cleanData.storageMode;
  fs.writeFileSync(path.join(hubDir, 'project.json'), JSON.stringify(cleanData, null, 2), 'utf8');
  const guidePath = path.join(hubDir, 'AI_GUIDE.md');
  if (!fs.existsSync(guidePath)) {
    fs.writeFileSync(guidePath, AI_GUIDE_CONTENT, 'utf8');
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
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 940,
    minHeight: 620,
    backgroundColor: '#0b0e14',
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0b0e14',
      symbolColor: '#94a3b8',
      height: 38,
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const isDev = process.argv.includes('--dev');
  if (isDev) {
    win.loadURL('http://localhost:5173');
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
  mainWindow = win;
}

app.whenReady().then(() => {
  protocol.handle('hub', (request) => {
    const url = new URL(request.url);
    if (url.hostname === 'local-asset') {
      const target = url.searchParams.get('p');
      if (!target || !fs.existsSync(target)) {
        return new Response('Not Found', { status: 404 });
      }
      return net.fetch(pathToFileURL(path.resolve(target)).toString());
    }
    const relativePath = decodeURIComponent(url.hostname + url.pathname).replace(/^\/+/, '');
    const targetPath = path.join(app.getPath('userData'), relativePath);
    const normalizedRoot = path.resolve(app.getPath('userData'));
    const resolvedTarget = path.resolve(targetPath);
    if (!resolvedTarget.startsWith(normalizedRoot)) {
      return new Response('Forbidden', { status: 403 });
    }
    return net.fetch(pathToFileURL(resolvedTarget).toString());
  });

  const initialSettings = readJsonStore('settings.json', {});
  startRootWatcher(initialSettings.rootDir || DEFAULT_ROOT);

  ipcMain.handle('settings:get', () => {
    const saved = readJsonStore('settings.json', {});
    return {
      rootDir: saved.rootDir || DEFAULT_ROOT,
      theme: saved.theme || 'dark',
      wallpaper: saved.wallpaper || '',
      viewMode: saved.viewMode || 'grid',
      gridSize: saved.gridSize || 'medium',
      defaultStorage: saved.defaultStorage || 'central',
    };
  });

  ipcMain.handle('settings:save', (_event, settings) => {
    const current = readJsonStore('settings.json', {});
    const next = { ...current, ...settings };
    writeJsonStore('settings.json', next);
    if (settings.rootDir) {
      startRootWatcher(settings.rootDir);
    }
    return next;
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
      title: 'Escolher plano de fundo do app',
      properties: ['openFile'],
      filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }],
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
    const rootDir = settings.rootDir || DEFAULT_ROOT;
    const metaMap = readJsonStore('projects-meta.json', {});
    const projects = await scanProjects(rootDir, metaMap);
    return { rootDir, projects };
  });

  ipcMain.handle('projects:saveMeta', (_event, projectId, meta) => {
    const settings = readJsonStore('settings.json', {});
    const rootDir = settings.rootDir || DEFAULT_ROOT;
    const projectPath = path.join(rootDir, projectId);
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

    const effectiveMode =
      meta.storageMode ||
      centralCurrent.storageMode ||
      (fs.existsSync(localJsonPath) ? 'local' : settings.defaultStorage || 'central');

    const merged = { ...centralCurrent, ...localCurrent, ...meta, storageMode: effectiveMode };

    if (effectiveMode === 'local' && fs.existsSync(projectPath)) {
      writeLocalProjectHub(projectPath, merged);
      metaMap[projectId] = { ...centralCurrent, storageMode: 'local' };
      writeJsonStore('projects-meta.json', metaMap);
      return merged;
    }

    metaMap[projectId] = merged;
    writeJsonStore('projects-meta.json', metaMap);
    return merged;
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
      const rootDir = settings.rootDir || DEFAULT_ROOT;
      const assetsDir = path.join(rootDir, projectId, '.projecthub', 'assets');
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
      const rootDir = settings.rootDir || DEFAULT_ROOT;
      const assetsDir = path.join(rootDir, projectId, '.projecthub', 'assets');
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

  ipcMain.handle('projects:create', async (_event, { name, template, initGit, createReadme, openWith }) => {
    const cleanName = (name || '').trim().replace(/[<>:"/\\|?*]/g, '-');
    if (!cleanName) return { ok: false, error: 'Nome inválido.' };

    const settings = readJsonStore('settings.json', {});
    const rootDir = settings.rootDir || DEFAULT_ROOT;
    const targetDir = path.join(rootDir, cleanName);

    if (fs.existsSync(targetDir)) {
      return { ok: false, error: 'Já existe uma pasta com esse nome.' };
    }

    fs.mkdirSync(targetDir, { recursive: true });

    if (createReadme) {
      fs.writeFileSync(
        path.join(targetDir, 'README.md'),
        `# ${cleanName}\n\nProjeto criado via Project Hub.\n`,
        'utf8'
      );
    }

    if (template === 'web') {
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

    if (openWith === 'vscode') {
      spawnDetached('code', [targetDir], { shell: true, windowsHide: true });
    } else if (openWith === 'antigravity') {
      const exe = findAntigravityExe();
      if (exe) spawnDetached(exe, [targetDir], { windowsHide: false });
      else spawnDetached('agy', [targetDir], { shell: true, windowsHide: true });
    }

    return { ok: true, path: targetDir, name: cleanName };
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

  ipcMain.handle('actions:openTerminal', (_event, projectPath, shellType = 'cmd') => {
    if (shellType === 'powershell') {
      spawnDetached('cmd.exe', ['/c', 'start', 'powershell.exe', '-NoExit', '-Command', `Set-Location -LiteralPath '${projectPath.replace(/'/g, "''")}'`], {
        windowsHide: true,
      });
    } else {
      spawnDetached('cmd.exe', ['/c', 'start', 'cmd.exe', '/k', `cd /d "${projectPath}"`], {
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
    spawnDetached('cmd.exe', ['/c', 'start', 'cmd.exe', '/k', `cd /d "${projectPath}" && ${command}`], {
      windowsHide: true,
    });
    return { ok: true };
  });

  ipcMain.handle('runner:start', (_event, projectId, projectPath, command) => {
    if (!command || !command.trim()) return { ok: false, error: 'Comando vazio' };
    if (runningProcesses.has(projectId)) {
      return { ok: false, error: 'Já existe um processo rodando para este projeto.' };
    }

    const child = spawn(command, {
      cwd: projectPath,
      shell: true,
      windowsHide: true,
    });

    const entry = { child, command, logs: [`$ ${command}\n`] };
    runningProcesses.set(projectId, entry);

    const pushLog = (chunk) => {
      const text = chunk.toString();
      entry.logs.push(text);
      if (entry.logs.length > 300) entry.logs.shift();
      mainWindow?.webContents.send('runner:log', { projectId, text });
    };

    child.stdout?.on('data', pushLog);
    child.stderr?.on('data', pushLog);

    child.on('close', (code) => {
      pushLog(`\n[Processo encerrado com código ${code ?? 0}]\n`);
      runningProcesses.delete(projectId);
      mainWindow?.webContents.send('runner:status', { projectId, running: false });
    });

    mainWindow?.webContents.send('runner:status', { projectId, running: true, command });
    return { ok: true };
  });

  ipcMain.handle('runner:stop', (_event, projectId) => {
    const entry = runningProcesses.get(projectId);
    if (!entry) return { ok: false };
    try {
      spawn('taskkill', ['/pid', String(entry.child.pid), '/f', '/t'], { windowsHide: true });
    } catch {
      entry.child.kill();
    }
    return { ok: true };
  });

  ipcMain.handle('runner:list', () => {
    const result = {};
    for (const [id, entry] of runningProcesses.entries()) {
      result[id] = { running: true, command: entry.command, logs: entry.logs.join('') };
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

  ipcMain.handle('git:pull', (_event, projectPath) => runGitCommand(projectPath, ['pull']));
  ipcMain.handle('git:pullAll', async () => {
    const settings = readJsonStore('settings.json', {});
    const rootDir = settings.rootDir || DEFAULT_ROOT;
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
  ipcMain.handle('git:push', (_event, projectPath) => runGitCommand(projectPath, ['push']));
  ipcMain.handle('git:commitAll', async (_event, projectPath, message) => {
    const addRes = await runGitCommand(projectPath, ['add', '.']);
    if (!addRes.ok) return addRes;
    return runGitCommand(projectPath, ['commit', '-m', message]);
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  for (const entry of runningProcesses.values()) {
    try {
      spawn('taskkill', ['/pid', String(entry.child.pid), '/f', '/t'], { windowsHide: true });
    } catch {
      entry.child.kill();
    }
  }
  runningProcesses.clear();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
