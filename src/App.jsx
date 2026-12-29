import React, { useEffect, useMemo, useRef, useState } from 'react';
import EmbeddedTerminal from './EmbeddedTerminal.jsx';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import python from 'highlight.js/lib/languages/python';
import go from 'highlight.js/lib/languages/go';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import bash from 'highlight.js/lib/languages/bash';
import powershell from 'highlight.js/lib/languages/powershell';
import yaml from 'highlight.js/lib/languages/yaml';
import cLang from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import java from 'highlight.js/lib/languages/java';
import sql from 'highlight.js/lib/languages/sql';
import dockerfile from 'highlight.js/lib/languages/dockerfile';

hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('python', python);
hljs.registerLanguage('go', go);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('json', json);
hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('powershell', powershell);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('c', cLang);
hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('java', java);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('dockerfile', dockerfile);
import {
  subscribeDayflowAuth,
  signInDayflowGoogle,
  signInDayflowGoogleRedirect,
  signOutDayflow,
  subscribeDayflowData,
  startDayflowFocus,
  stopDayflowFocus,
  startDayflowBreak,
  clearDayflowBreak,
  addDayflowNote,
  deleteDayflowNote,
  toggleDayflowBlockDone,
  addQuickDayflowBlock,
  sendTaskToDayflowToday,
} from './dayflowService.js';
import {
  Activity,
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowDownToLine,
  ArrowUpFromLine,
  Bookmark,
  BookOpen,
  Box,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  Code2,
  Copy,
  Database,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  Folder,
  FolderCog,
  FolderOpen,
  FolderPlus,
  FolderTree,
  GitBranch,
  GitCommitHorizontal,
  HardDrive,
  Image as ImageIcon,
  Info,
  KeyRound,
  Layers,
  LayoutGrid,
  Link2,
  List,
  Maximize2,
  Minimize2,
  MoreVertical,
  Palette,
  Pencil,
  PictureInPicture2,
  Play,
  Plug,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Square,
  Star,
  Terminal,
  Timer,
  Trash2,
  Workflow,
  X,
  Zap,
} from 'lucide-react';

const COLOR_SWATCHES = [
  '#6366f1',
  '#ec4899',
  '#14b8a6',
  '#f59e0b',
  '#3b82f6',
  '#8b5cf6',
  '#10b981',
  '#f43f5e',
  '#06b6d4',
  '#f97316',
];

const BANNER_PRESETS = [
  'linear-gradient(135deg, #312e81 0%, #6366f1 50%, #ec4899 100%)',
  'linear-gradient(135deg, #0f172a 0%, #0d9488 55%, #34d399 100%)',
  'linear-gradient(135deg, #1e1b4b 0%, #3b82f6 50%, #06b6d4 100%)',
  'linear-gradient(135deg, #4c0519 0%, #e11d48 50%, #fb923c 100%)',
  'linear-gradient(135deg, #1f2937 0%, #7c3aed 55%, #c084fc 100%)',
  'linear-gradient(135deg, #18181b 0%, #d97706 55%, #fbbf24 100%)',
];

const APP_THEMES = [
  { id: 'dark', label: 'Obsidian (Escuro)', color: '#0b0e14' },
  { id: 'midnight', label: 'Midnight Indigo', color: '#070b18' },
  { id: 'dracula', label: 'Dracula Violet', color: '#13111c' },
  { id: 'emerald', label: 'Deep Emerald', color: '#05110e' },
  { id: 'cyber', label: 'Cyber Cyan', color: '#061218' },
  { id: 'amber', label: 'Sunset Amber', color: '#140d07' },
  { id: 'nord', label: 'Nordic Slate', color: '#111824' },
  { id: 'rose', label: 'Rose Noir', color: '#14080e' },
  { id: 'light', label: 'Claro (Light)', color: '#f1f5f9' },
  { id: 'latte', label: 'Latte Cream (Claro)', color: '#faf6f0' },
  { id: 'custom', label: 'Personalizado', color: 'linear-gradient(135deg, #6366f1, #ec4899)' },
];

const DEFAULT_CUSTOM_THEME = {
  base: 'dark',
  bg: '#0d1117',
  card: '#161b22',
  accent: '#58a6ff',
};

const THEME_DEFAULT_ACCENTS = {
  dark: '#6366f1',
  midnight: '#3b82f6',
  dracula: '#a855f7',
  emerald: '#10b981',
  cyber: '#06b6d4',
  amber: '#f59e0b',
  nord: '#38bdf8',
  rose: '#f43f5e',
  light: '#6366f1',
  latte: '#d97706',
};

function getContrastTextColor(hex) {
  if (!hex || typeof hex !== 'string') return '#ffffff';
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return lum > 0.36 ? '#0f172a' : '#ffffff';
}

const PROJECT_TEMPLATES = [
  { id: 'empty', label: 'Pasta vazia' },
  { id: 'web', label: 'Web (HTML + CSS + JS)' },
  { id: 'react-vite', label: 'Vite + React' },
  { id: 'node', label: 'Node.js (index.js)' },
  { id: 'python', label: 'Python (main.py)' },
];

const EMOJI_PRESETS = ['🚀', '⚡', '🎮', '🧠', '🎨', '🛠️', '📦', '🌐', '📊', '📚', '🔥', '💻'];

const STATUS_LABELS = {
  active: 'Ativo',
  paused: 'Pausado',
  done: 'Concluído',
};

function isImageIcon(icon) {
  return typeof icon === 'string' && (icon.startsWith('hub://') || icon.startsWith('http://') || icon.startsWith('https://'));
}

function ProjectIcon({ icon, alt = '' }) {
  if (isImageIcon(icon)) {
    return <img src={icon} alt={alt} />;
  }
  return <>{icon || '📁'}</>;
}

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function highlightCode(content, filename) {
  if (!content) return '';
  try {
    const ext = (filename || '').split('.').pop()?.toLowerCase();
    const langMap = {
      js: 'javascript',
      jsx: 'javascript',
      cjs: 'javascript',
      mjs: 'javascript',
      ts: 'typescript',
      tsx: 'typescript',
      py: 'python',
      go: 'go',
      html: 'xml',
      css: 'css',
      json: 'json',
      md: 'markdown',
      sh: 'bash',
      ps1: 'powershell',
      yml: 'yaml',
      yaml: 'yaml',
      c: 'c',
      cpp: 'cpp',
      java: 'java',
    };
    const lang = langMap[ext];
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(content, { language: lang }).value;
    }
    return hljs.highlightAuto(content).value;
  } catch {
    return content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}

const COMMIT_PRESETS = [
  'chore({project}): atualização {date} {time} ({files} arq)',
  'feat({project}): progresso {date}',
  'wip: {project} [{branch}] {date} {time}',
  'release({project}): {version} - {date}',
];

const DEFAULT_SNIPPETS = [
  // Git básicos e mais usados
  { id: 'g1', category: 'Git', title: 'Ver status dos arquivos alterados', command: 'git status' },
  { id: 'g2', category: 'Git', title: 'Puxar atualizações (Pull)', command: 'git pull' },
  { id: 'g3', category: 'Git', title: 'Adicionar tudo e commitar', command: 'git add . && git commit -m "update"' },
  { id: 'g4', category: 'Git', title: 'Enviar commits para o remoto (Push)', command: 'git push' },
  { id: 'g5', category: 'Git', title: 'Listar todas as branches', command: 'git branch -a' },
  { id: 'g6', category: 'Git', title: 'Criar e trocar para nova branch', command: 'git checkout -b feat/nova-feature' },
  { id: 'g7', category: 'Git', title: 'Voltar para a branch main', command: 'git checkout main' },
  { id: 'g8', category: 'Git', title: 'Mesclar branch na atual (Merge)', command: 'git merge nome-da-branch' },
  { id: 'g9', category: 'Git', title: 'Ver últimos 15 commits resumidos', command: 'git log --oneline -n 15' },
  { id: 'g10', category: 'Git', title: 'Desfazer último commit (mantendo arquivos)', command: 'git reset --soft HEAD~1' },
  { id: 'g11', category: 'Git', title: 'Descartar alterações locais não commitadas', command: 'git checkout -- .' },
  { id: 'g12', category: 'Git', title: 'Guardar alterações temporariamente (Stash)', command: 'git stash push -m "wip"' },
  { id: 'g13', category: 'Git', title: 'Recuperar último Stash', command: 'git stash pop' },
  // Node / npm
  { id: 'n1', category: 'Node', title: 'Instalar dependências', command: 'npm install' },
  { id: 'n2', category: 'Node', title: 'Rodar servidor de desenvolvimento', command: 'npm run dev' },
  { id: 'n3', category: 'Node', title: 'Gerar build de produção', command: 'npm run build' },
  { id: 'n4', category: 'Node', title: 'Instalação limpa (npm ci)', command: 'npm ci' },
  // Python
  { id: 'p1', category: 'Python', title: 'Criar ambiente virtual (.venv)', command: 'python -m venv .venv' },
  { id: 'p2', category: 'Python', title: 'Ativar .venv no PowerShell', command: '.\\.venv\\Scripts\\Activate.ps1' },
  { id: 'p3', category: 'Python', title: 'Instalar requirements.txt', command: 'pip install -r requirements.txt' },
  // Firebase & Docker
  { id: 'f1', category: 'Firebase', title: 'Deploy completo Firebase', command: 'npx firebase deploy' },
  { id: 'f2', category: 'Firebase', title: 'Deploy apenas Hosting', command: 'npx firebase deploy --only hosting' },
  { id: 'd1', category: 'Docker', title: 'Subir containers em background com build', command: 'docker compose up -d --build' },
  { id: 'd2', category: 'Docker', title: 'Parar e remover containers', command: 'docker compose down' },
];

function buildDefaultCommitMessage(template, project) {
  const now = new Date();
  const date = now.toLocaleDateString('pt-BR');
  const time = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const tpl = (template || COMMIT_PRESETS[0]).trim();
  return tpl
    .replace(/\{project\}/gi, project?.displayName || project?.folderName || 'projeto')
    .replace(/\{branch\}/gi, project?.git?.branch || 'main')
    .replace(/\{date\}/gi, date)
    .replace(/\{time\}/gi, time)
    .replace(/\{files\}/gi, String(project?.git?.dirtyCount ?? 0))
    .replace(/\{version\}/gi, project?.pkgVersion || 'v1.0.0');
}

function formatElapsedTimer(startTime) {
  if (!startTime) return '00:00:00';
  const totalSec = Math.max(0, Math.floor((Date.now() - startTime) / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function formatRemainingTimer(endTime) {
  if (!endTime) return '00:00';
  const totalSec = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
  const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function LiveElapsedTimer({ startTime }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [startTime]);
  return <span className="dayflow-timer">{formatElapsedTimer(startTime)}</span>;
}

function LiveBreakCountdown({ endTime, onFinish }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    let notified = false;
    const id = setInterval(() => {
      setTick((t) => t + 1);
      if (!notified && Date.now() >= endTime) {
        notified = true;
        onFinish?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [endTime]);
  return (
    <span className="dayflow-timer" style={{ color: '#60a5fa' }}>
      {formatRemainingTimer(endTime)}
    </span>
  );
}

function extractPortLabel(url) {
  if (!url) return '';
  const m = url.match(/:(\d+)/);
  return m ? `:${m[1]}` : 'Localhost';
}

function describeNpmScript(name, command = '') {
  const n = (name || '').toLowerCase();
  const c = (command || '').toLowerCase();
  if (n === 'dev' || n.startsWith('dev:')) return 'Inicia o ambiente de desenvolvimento (hot-reload / modo dev).';
  if (n === 'start') return 'Compila (se necessário) e inicia a aplicação principal.';
  if (n === 'build') return 'Gera os arquivos otimizados de produção (dist/build).';
  if (n === 'dist' || c.includes('electron-builder')) return 'Empacota o projeto e gera o instalador/executável (.exe).';
  if (n === 'preview') return 'Abre uma prévia local do build de produção gerado.';
  if (n.includes('test')) return 'Executa a suíte de testes automatizados do projeto.';
  if (n.includes('lint')) return 'Analisa o código em busca de erros de sintaxe e padronização.';
  if (n.includes('format') || c.includes('prettier')) return 'Formata automaticamente o código-fonte do projeto.';
  if (c.includes('firebase deploy')) return 'Publica o projeto no Firebase (Hosting/Functions/Rules).';
  if (c.includes('docker')) return 'Executa operação de containers via Docker.';
  return 'Script personalizado definido no package.json deste projeto.';
}

function getDefaultStartCommand(project) {
  if (project.runCommand) return project.runCommand;
  const scripts = (project.npmScripts || []).map((s) => (typeof s === 'string' ? s : s.name));
  if (scripts.includes('dev')) return 'npm run dev';
  if (scripts.includes('start')) return 'npm start';
  if (scripts.includes('preview')) return 'npm run preview';
  return '';
}

function isVideoUrl(url) {
  return typeof url === 'string' && /\.(mp4|webm|mov|mkv)(\?.*)?$/i.test(url);
}

function getBannerStyle(banner) {
  if (!banner) return undefined;
  if (banner.startsWith('linear-gradient') || banner.startsWith('radial-gradient')) {
    return { backgroundImage: banner };
  }
  return { backgroundImage: `url("${banner}")` };
}

function formatRelativeDate(mtimeMs) {
  if (!mtimeMs) return '';
  const diffDays = Math.floor((Date.now() - mtimeMs) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Hoje';
  if (diffDays === 1) return 'Ontem';
  if (diffDays < 30) return `${diffDays}d atrás`;
  return new Date(mtimeMs).toLocaleDateString('pt-BR');
}

export default function App() {
  const [projects, setProjects] = useState([]);
  const [rootDir, setRootDir] = useState('');
  const [appSettings, setAppSettings] = useState({
    theme: 'dark',
    accentColor: '',
    customTheme: DEFAULT_CUSTOM_THEME,
    wallpaper: '',
    recentWallpapers: [],
    wallpaperBlur: 8,
    wallpaperOpacity: 72,
    bgMaterial: 'none',
    glassOpacity: 45,
    fontPreset: 'system',
    viewMode: 'grid',
    gridSize: 'medium',
    groupByFolder: true,
    groupLayout: 'block', // block | sections-bottom | sections-top | flat
    groupMeta: {},
    fullWidth: false,
    sortBy: 'recent',
    customOrder: [],
    showSummary: true,
    lastOpenedProjectId: '',
    defaultStorage: 'central',
    terminal: 'cmd',
    primaryEditor: 'antigravity',
    secondaryEditor: 'vscode',
    customEditors: [],
    commitTemplate: COMMIT_PRESETS[0],
    minimizeToTray: false,
    globalShortcutEnabled: true,
    widgetAlwaysOnTop: false,
    autoLaunch: false,
    dayflowAutoFocus: false,
    snippets: null,
    ignoredPortProcesses: [],
    routines: [],
    aiHandoffInstructions: '',
    githubToken: '',
    githubUser: '',
    workspaces: [],
  });
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [ghTokenInput, setGhTokenInput] = useState('');
  const [ghPublishing, setGhPublishing] = useState(false);
  const [ghPublishPrivate, setGhPublishPrivate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all | pinned | git | archived
  const [groupFilter, setGroupFilter] = useState('all'); // all | <groupName>

  // Modals
  const [editingProject, setEditingProject] = useState(null);
  const [movingProject, setMovingProject] = useState(null);
  const [detailsProject, setDetailsProject] = useState(null);
  const [detailsTab, setDetailsTab] = useState('overview'); // overview | readme | files | console | git
  const [detailsFullscreen, setDetailsFullscreen] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsTab, setSettingsTab] = useState('general'); // general | appearance | storage | github

  // Command Palette state
  const [showPalette, setShowPalette] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [paletteIndex, setPaletteIndex] = useState(0);

  // .env Editor & Disk Cleanup state
  const [envRows, setEnvRows] = useState([]);
  const [envExists, setEnvExists] = useState(false);
  const [diskItems, setDiskItems] = useState([]);
  const [cleaningDir, setCleaningDir] = useState('');

  // Stack Commands state
  const [newStackLabel, setNewStackLabel] = useState('');
  const [newStackCmd, setNewStackCmd] = useState('');
  const [inspectedScript, setInspectedScript] = useState(null);

  // Runner state
  const [runningMap, setRunningMap] = useState({});
  const [runnerLogs, setRunnerLogs] = useState({});
  const [customConsoleCmd, setCustomConsoleCmd] = useState('');

  // Details Modal state
  const [readmeContent, setReadmeContent] = useState('');
  const [readmeLoading, setReadmeLoading] = useState(false);
  const [editingReadme, setEditingReadme] = useState(false);
  const [readmeDraft, setReadmeDraft] = useState('');

  // Snippets Modal state
  const [showSnippetsModal, setShowSnippetsModal] = useState(false);
  const [snippetFilter, setSnippetFilter] = useState('Todos');
  const [snippetSearch, setSnippetSearch] = useState('');
  const [showAddSnippet, setShowAddSnippet] = useState(false);
  const [snippetTargetProjId, setSnippetTargetProjId] = useState('');
  const [newSnippet, setNewSnippet] = useState({ title: '', category: 'Git', command: '' });

  // Activity Heatmap & Time Tracking Modal state
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [activityData, setActivityData] = useState(null);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityOnlyMine, setActivityOnlyMine] = useState(true);
  const [activityModalTab, setActivityModalTab] = useState('commits'); // commits | time
  const [timeReportDays, setTimeReportDays] = useState(30);
  const [timeReport, setTimeReport] = useState({ totalRunnerSeconds: 0, runnerByProject: {} });
  const [consoleSubTab, setConsoleSubTab] = useState('runner'); // runner | pty

  // Dayflow Integration state
  const [dayflowUser, setDayflowUser] = useState(null);
  const [dayflowData, setDayflowData] = useState({
    activeSession: null,
    activeBreak: null,
    todayMinutes: 0,
    todayLogsCount: 0,
    todayLogs: [],
    recentLogs: [],
    dayBlocks: [],
    goals: [],
    notes: [],
    streak: 0,
    freezes: 0,
    nextFreezeIn: 5,
  });
  const [dayflowCategory, setDayflowCategory] = useState('projetos');
  const bgVideoRef = useRef(null);
  const [dayflowLoggingIn, setDayflowLoggingIn] = useState(false);
  const [showDayflowModal, setShowDayflowModal] = useState(false);
  const [dayflowTab, setDayflowTab] = useState('today'); // today | logs | notes | goals
  const [newDayflowBlockTitle, setNewDayflowBlockTitle] = useState('');
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteBody, setNewNoteBody] = useState('');

  // App Version & GitHub Releases Update state
  const [appVersion, setAppVersion] = useState('1.0.0');
  const [isPackagedApp, setIsPackagedApp] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [updaterProgress, setUpdaterProgress] = useState(null); // { state, percent }
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  // Port Killer, Cloud Sync & Custom Templates state
  const [showPortsModal, setShowPortsModal] = useState(false);
  const [activePorts, setActivePorts] = useState([]);
  const [portsLoading, setPortsLoading] = useState(false);
  const [portsFilter, setPortsFilter] = useState('dev'); // dev | hub | all
  const [portsSearch, setPortsSearch] = useState('');
  const [portsSort, setPortsSort] = useState('relevance'); // relevance | port-asc | port-desc | name-asc
  const [portsAutoRefresh, setPortsAutoRefresh] = useState(false);
  const [portsShowIgnored, setPortsShowIgnored] = useState(false);
  const [openScriptsMenuId, setOpenScriptsMenuId] = useState(null);
  const [openCardMenuId, setOpenCardMenuId] = useState(null);
  const [editModalTab, setEditModalTab] = useState('visual'); // visual | exec
  const [ghHealthMap, setGhHealthMap] = useState({});
  const [dockerState, setDockerState] = useState({ loading: false, busy: false, available: true, services: [], error: '' });
  const [portConflictModal, setPortConflictModal] = useState(null);
  const [showRoutinesModal, setShowRoutinesModal] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState(null);
  const [routineProgress, setRoutineProgress] = useState(null);
  const [activeRoutineId, setActiveRoutineId] = useState('');
  const [linkCandidateId, setLinkCandidateId] = useState('');
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncPreview, setSyncPreview] = useState(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [customTemplates, setCustomTemplates] = useState([]);
  const [editorsList, setEditorsList] = useState([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [gitDetails, setGitDetails] = useState({ status: '', log: '', branches: [], currentBranch: '', diff: '', stashes: [], showDiff: false, loading: false });
  const [commitMsg, setCommitMsg] = useState('');
  const [stashMsg, setStashMsg] = useState('');
  const [stashIncludeUntracked, setStashIncludeUntracked] = useState(true);

  // File Explorer state
  const [explorerDir, setExplorerDir] = useState('');
  const [explorerItems, setExplorerItems] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [expandedRows, setExpandedRows] = useState({});
  const [collapsedGroups, setCollapsedGroups] = useState({});

  // New Project Modal state
  const [newModalMode, setNewModalMode] = useState('create'); // create | clone
  const [newProj, setNewProj] = useState({
    name: '',
    groupName: '',
    template: 'web',
    initGit: true,
    createReadme: true,
    publishGitHub: false,
    isPrivate: false,
    openWith: 'antigravity',
  });
  const [cloneProj, setCloneProj] = useState({
    repoUrl: '',
    folderName: '',
    groupName: '',
    openWith: 'antigravity',
  });
  const [creatingProj, setCreatingProj] = useState(false);
  const [ghRepos, setGhRepos] = useState([]);
  const [ghReposLoading, setGhReposLoading] = useState(false);
  const [ghRepoSearch, setGhRepoSearch] = useState('');

  const [toast, setToast] = useState('');
  const searchRef = useRef(null);
  const deepLinkRef = useRef(null);
  const ghLastFetchRef = useRef(0);
  const routineCancelRef = useRef(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 3000);
  };

  const loadGitHubHealthForProjects = async (projectsList, forceRefresh = false) => {
    const now = Date.now();
    if (!forceRefresh && now - ghLastFetchRef.current < 60 * 1000) return;
    const targets = (projectsList || [])
      .filter((p) => !p.archived && p.git?.remoteUrl && p.git.remoteUrl.toLowerCase().includes('github.com'))
      .map((p) => ({ id: p.id, remoteUrl: p.git.remoteUrl }));
    if (targets.length === 0) return;
    ghLastFetchRef.current = now;
    const res = await window.projectHub.getGitHubBatchHealth(targets, forceRefresh);
    if (res?.ok && res.results) {
      setGhHealthMap((prev) => ({ ...prev, ...res.results }));
    }
  };

  const refreshDockerStatus = async (projectPath) => {
    setDockerState((prev) => ({ ...prev, loading: true, error: '' }));
    const res = await window.projectHub.dockerComposeStatus(projectPath);
    setDockerState({
      loading: false,
      busy: false,
      available: res?.available !== false,
      services: res?.services || [],
      error: res?.error || '',
    });
  };

  const handleDockerAction = async (project, action) => {
    if (!project) return;
    setDockerState((prev) => ({ ...prev, busy: true }));
    showToast(`Executando docker compose ${action} em ${project.displayName}...`);
    const res = await window.projectHub.dockerComposeAction(project.path, action);
    setDockerState((prev) => ({ ...prev, busy: false }));
    if (res?.ok) {
      showToast(`Docker ${action} concluído!`);
      await refreshDockerStatus(project.path);
    } else {
      showToast(res?.error || `Erro ao executar Docker ${action}`);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [scanRes, settingsRes, timeRes] = await Promise.all([
        window.projectHub.scanProjects(),
        window.projectHub.getSettings(),
        window.projectHub.getProjectTimeReport(30).catch(() => ({ totalRunnerSeconds: 0, runnerByProject: {} })),
      ]);
      setRootDir(scanRes.rootDir);
      setProjects(scanRes.projects);
      setAppSettings(settingsRes);
      if (timeRes) setTimeReport(timeRes);
      setDetailsProject((prev) => {
        if (!prev) return null;
        return scanRes.projects.find((p) => p.id === prev.id) || prev;
      });
      if (settingsRes?.githubToken) {
        loadGitHubHealthForProjects(scanRes.projects, false);
      }
    } catch (err) {
      showToast(`Erro ao ler projetos: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll().then(() => {
      window.projectHub.gitFetchAll().then((res) => {
        if (res?.okCount > 0) loadAll();
      });
    });
    window.projectHub.getAppVersion().then((v) => {
      if (v?.version) setAppVersion(v.version);
      if (typeof v?.isPackaged === 'boolean') setIsPackagedApp(v.isPackaged);
    });
    window.projectHub.listCustomTemplates().then((list) => setCustomTemplates(list || []));
    window.projectHub.detectEditors(false).then((list) => setEditorsList(list || []));
    window.projectHub.checkForUpdates().then((res) => {
      if (res?.ok && res.hasUpdate) setUpdateInfo(res);
    });
    const unsubUpdater = window.projectHub.onUpdaterStatus((st) => {
      setUpdaterProgress(st);
      if (st.state === 'downloaded') showToast(`Versão v${st.version} baixada! Clique em Reiniciar & Instalar.`);
    });
    window.projectHub.getRunningProcesses().then((procs) => {
      setRunningMap(procs);
      const initialLogs = {};
      for (const [id, info] of Object.entries(procs)) {
        initialLogs[id] = info.logs || '';
      }
      setRunnerLogs((prev) => ({ ...initialLogs, ...prev }));
    });

    const unsubLog = window.projectHub.onRunnerLog(({ projectId, text }) => {
      setRunnerLogs((prev) => ({
        ...prev,
        [projectId]: ((prev[projectId] || '') + text).slice(-25000),
      }));
    });

    const unsubStatus = window.projectHub.onRunnerStatus(({ projectId, running, command, detectedUrl }) => {
      setRunningMap((prev) => {
        const next = { ...prev };
        if (running) next[projectId] = { running: true, command, detectedUrl: detectedUrl || prev[projectId]?.detectedUrl || null };
        else delete next[projectId];
        return next;
      });
    });

    const unsubChanged = window.projectHub.onProjectsChanged(() => {
      loadAll();
    });

    const unsubPalette = window.projectHub.onOpenPalette(() => {
      setShowPalette(true);
      setPaletteQuery('');
      setPaletteIndex(0);
    });

    const unsubDayflowAuth = subscribeDayflowAuth((user) => {
      setDayflowUser(user || null);
    });

    const unsubDeepLink = window.projectHub.onDeepLink((dl) => {
      deepLinkRef.current?.(dl);
    });

    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowPalette((prev) => !prev);
        setPaletteQuery('');
        setPaletteIndex(0);
      }
      if (e.key === 'Escape') {
        setEditingProject(null);
        setMovingProject(null);
        setDetailsProject(null);
        setShowNewModal(false);
        setShowSettingsModal(false);
        setShowPalette(false);
        setShowSnippetsModal(false);
        setShowActivityModal(false);
        setShowDayflowModal(false);
        setShowPortsModal(false);
        setShowSyncModal(false);
        setShowRoutinesModal(false);
        setPortConflictModal(null);
        setOpenScriptsMenuId(null);
        setOpenCardMenuId(null);
      }
    };
    const onDocClick = () => {
      setOpenScriptsMenuId(null);
      setOpenCardMenuId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('click', onDocClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('click', onDocClick);
      unsubLog();
      unsubStatus();
      unsubChanged();
      unsubPalette();
      unsubDayflowAuth();
      unsubDeepLink();
      unsubUpdater();
    };
  }, []);

  useEffect(() => {
    if (!dayflowUser?.uid) {
      setDayflowData({
        activeSession: null,
        activeBreak: null,
        todayMinutes: 0,
        todayLogsCount: 0,
        todayLogs: [],
        dayBlocks: [],
        goals: [],
        notes: [],
        streak: 0,
        freezes: 0,
        nextFreezeIn: 5,
      });
      return () => {};
    }
    return subscribeDayflowData(dayflowUser.uid, (data) => setDayflowData(data));
  }, [dayflowUser?.uid]);

  useEffect(() => {
    const onVis = () => {
      const vid = bgVideoRef.current;
      if (!vid) return;
      if (document.hidden) vid.pause();
      else vid.play().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (filter === 'archived') {
        if (!p.archived) return false;
      } else {
        if (p.archived) return false;
        if (filter === 'pinned' && !p.pinned) return false;
        if (filter === 'git' && !p.git?.isGit) return false;
      }
      if (groupFilter !== 'all' && p.groupName !== groupFilter) return false;
      if (!q) return true;
      return (
        p.displayName.toLowerCase().includes(q) ||
        p.folderName.toLowerCase().includes(q) ||
        (p.groupName || '').toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    const sortBy = appSettings.sortBy || 'recent';
    const orderMap = new Map((appSettings.customOrder || []).map((id, idx) => [id, idx]));

    return [...list].sort((a, b) => {
      if (sortBy === 'manual') {
        const ia = orderMap.has(a.id) ? orderMap.get(a.id) : 9999;
        const ib = orderMap.has(b.id) ? orderMap.get(b.id) : 9999;
        if (ia !== ib) return ia - ib;
      }
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (sortBy === 'alpha') return a.displayName.localeCompare(b.displayName);
      if (sortBy === 'mostUsed') return (b.openCount || 0) - (a.openCount || 0);
      if (sortBy === 'progress') {
        const pa = a.tasks?.length ? a.tasks.filter((t) => t.done).length / a.tasks.length : -1;
        const pb = b.tasks?.length ? b.tasks.filter((t) => t.done).length / b.tasks.length : -1;
        return pb - pa;
      }
      return b.mtimeMs - a.mtimeMs;
    });
  }, [projects, search, filter, groupFilter, appSettings.sortBy, appSettings.customOrder]);

  const existingGroups = useMemo(
    () => [...new Set(projects.map((p) => p.groupName).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [projects]
  );

  const multiProjectGroups = useMemo(() => {
    const counts = new Map();
    for (const p of projects) {
      if (p.archived || !p.groupName) continue;
      counts.set(p.groupName, (counts.get(p.groupName) || 0) + 1);
    }
    return [...counts.entries()]
      .filter(([, count]) => count >= 2)
      .map(([name]) => name)
      .sort((a, b) => a.localeCompare(b));
  }, [projects]);

  const effectiveGroupLayout = appSettings.groupLayout || (appSettings.groupByFolder === false ? 'flat' : 'block');

  const displaySections = useMemo(() => {
    const isSearching = Boolean(search.trim());
    if (groupFilter !== 'all' || isSearching || effectiveGroupLayout === 'flat') {
      return [{ key: '__all__', label: '', groupPath: '', isGroup: false, showHeader: false, items: filteredProjects }];
    }

    const bucketMap = new Map();
    for (const p of filteredProjects) {
      if (!p.groupName) continue;
      if (!bucketMap.has(p.groupName)) bucketMap.set(p.groupName, []);
      bucketMap.get(p.groupName).push(p);
    }

    const realGroups = new Set([...bucketMap.entries()].filter(([, items]) => items.length >= 2).map(([name]) => name));
    if (realGroups.size === 0) {
      return [{ key: '__all__', label: '', groupPath: '', isGroup: false, showHeader: false, items: filteredProjects }];
    }

    if (effectiveGroupLayout === 'block') {
      const sortBy = appSettings.sortBy || 'recent';
      const orderMap = new Map((appSettings.customOrder || []).map((id, idx) => [id, idx]));
      const feed = [];

      for (const p of filteredProjects) {
        if (!p.groupName || !realGroups.has(p.groupName)) {
          feed.push(p);
        }
      }

      for (const [groupName, items] of bucketMap.entries()) {
        if (!realGroups.has(groupName)) continue;
        const gm = (appSettings.groupMeta || {})[groupName] || {};
        feed.push({
          __isGroupBlock: true,
          id: `group-block:${groupName}`,
          groupName,
          groupPath: items[0]?.groupPath || '',
          displayName: gm.displayName || groupName,
          description: gm.description || '',
          color: gm.color || items[0]?.color || '#6366f1',
          icon: gm.icon || '📁',
          banner: gm.banner || '',
          pinned: gm.pinned !== undefined ? Boolean(gm.pinned) : items.some((it) => it.pinned),
          mtimeMs: Math.max(...items.map((it) => it.mtimeMs || 0)),
          openCount: items.reduce((sum, it) => sum + (it.openCount || 0), 0),
          items,
        });
      }

      feed.sort((a, b) => {
        if (sortBy === 'manual') {
          const ia = orderMap.has(a.id) ? orderMap.get(a.id) : 9999;
          const ib = orderMap.has(b.id) ? orderMap.get(b.id) : 9999;
          if (ia !== ib) return ia - ib;
        }
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        if (sortBy === 'alpha') return (a.displayName || '').localeCompare(b.displayName || '');
        if (sortBy === 'mostUsed') return (b.openCount || 0) - (a.openCount || 0);
        return (b.mtimeMs || 0) - (a.mtimeMs || 0);
      });

      return [{ key: '__blocks__', label: '', groupPath: '', isGroup: false, showHeader: false, items: feed }];
    }

    const groupSections = [];
    for (const [groupName, items] of bucketMap.entries()) {
      if (!realGroups.has(groupName)) continue;
      const gm = (appSettings.groupMeta || {})[groupName] || {};
      groupSections.push({
        key: `group:${groupName}`,
        groupName,
        label: gm.displayName || groupName,
        icon: gm.icon || '📁',
        color: gm.color || items[0]?.color || '#6366f1',
        groupPath: items[0]?.groupPath || '',
        isGroup: true,
        showHeader: true,
        items,
      });
    }

    const ungrouped = filteredProjects.filter((p) => !p.groupName || !realGroups.has(p.groupName));
    if (effectiveGroupLayout === 'sections-bottom') {
      const result = [];
      if (ungrouped.length > 0) {
        result.push({
          key: '__ungrouped__',
          label: '',
          groupPath: '',
          isGroup: false,
          showHeader: false,
          items: ungrouped,
        });
      }
      return [...result, ...groupSections];
    }

    if (ungrouped.length > 0) {
      groupSections.push({
        key: '__ungrouped__',
        label: 'Outros projetos',
        groupPath: '',
        isGroup: false,
        showHeader: true,
        items: ungrouped,
      });
    }
    return groupSections;
  }, [filteredProjects, effectiveGroupLayout, groupFilter, search, appSettings.sortBy, appSettings.customOrder, appSettings.groupMeta]);

  const getGroupMeta = (groupName, items = []) => {
    const saved = (appSettings.groupMeta || {})[groupName] || {};
    return {
      displayName: saved.displayName || groupName,
      description: saved.description || '',
      color: saved.color || items[0]?.color || '#6366f1',
      icon: saved.icon || '📁',
      banner: saved.banner || '',
      pinned: Boolean(saved.pinned),
    };
  };

  const openGroupCustomizer = (groupName, items = []) => {
    const meta = getGroupMeta(groupName, items);
    setEditModalTab('visual');
    setEditingProject({
      __isGroup: true,
      id: `__group__${groupName}`,
      groupName,
      folderName: groupName,
      displayName: meta.displayName,
      description: meta.description,
      color: meta.color,
      icon: meta.icon,
      banner: meta.banner,
      pinned: meta.pinned,
      tagsText: '',
      storageMode: 'central',
    });
  };

  const togglePinGroup = async (groupName, items = []) => {
    const cur = getGroupMeta(groupName, items);
    const prevAll = appSettings.groupMeta || {};
    await updateSettings({
      groupMeta: {
        ...prevAll,
        [groupName]: { ...prevAll[groupName], pinned: !cur.pinned },
      },
    });
  };

  const handleRunGroupProjects = async (groupLabel, groupItems) => {
    const targets = groupItems.filter((p) => !runningMap[p.id]?.running && getDefaultStartCommand(p));
    if (targets.length === 0) {
      showToast(`Nenhum projeto parado com comando de execução em "${groupLabel}".`);
      return;
    }
    showToast(`Subindo ${targets.length} projeto(s) de "${groupLabel}"...`);
    for (const proj of targets) {
      await executeStartServer(proj, getDefaultStartCommand(proj));
    }
  };

  const handleStopGroupProjects = async (groupLabel, groupItems) => {
    const targets = groupItems.filter((p) => runningMap[p.id]?.running);
    if (targets.length === 0) return;
    await Promise.all(targets.map((p) => window.projectHub.stopProcess(p.id)));
    showToast(`Parando ${targets.length} processo(s) de "${groupLabel}"...`);
  };

  const openNewModalForGroup = (groupName = '') => {
    setNewProj((prev) => ({ ...prev, groupName }));
    setCloneProj((prev) => ({ ...prev, groupName }));
    setShowNewModal(true);
  };

  const trackProjectOpen = async (project) => {
    await window.projectHub.saveProjectMeta(project.id, {
      openCount: (project.openCount || 0) + 1,
      lastOpenedAt: Date.now(),
    });
    await updateSettings({ lastOpenedProjectId: project.id });
    if (appSettings.dayflowAutoFocus && dayflowUser?.uid && !dayflowData.activeSession) {
      startDayflowFocus(dayflowUser.uid, project.displayName, dayflowCategory).catch(() => {});
    }
  };

  const handleDropReorder = async (targetId) => {
    if (!draggedId || draggedId === targetId) return;
    const ids = filteredProjects.map((p) => p.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, draggedId);
    await updateSettings({ customOrder: ids, sortBy: 'manual' });
    setDraggedId(null);
    setDragOverId(null);
  };

  const updateSettings = async (patch) => {
    const next = await window.projectHub.saveSettings(patch);
    setAppSettings((prev) => ({ ...prev, ...next }));
  };

  const handleTogglePin = async (project) => {
    await window.projectHub.saveProjectMeta(project.id, { pinned: !project.pinned });
    await loadAll();
  };

  const handleToggleArchive = async (project) => {
    const nextArchived = !project.archived;
    await window.projectHub.saveProjectMeta(project.id, { archived: nextArchived });
    await loadAll();
    showToast(nextArchived ? `${project.displayName} arquivado.` : `${project.displayName} restaurado!`);
  };

  const executeStartServer = async (project, cmd) => {
    setRunnerLogs((prev) => ({ ...prev, [project.id]: '' }));
    const res = await window.projectHub.startProcess(project.id, project.path, cmd);
    if (!res.ok) showToast(res.error || 'Erro ao iniciar processo.');
    else showToast(`Iniciando: ${cmd}`);
    return res;
  };

  const handleToggleServer = async (project, overrideCmd, { skipConflictCheck = false } = {}) => {
    const isRunning = Boolean(runningMap[project.id]?.running);
    if (isRunning && !overrideCmd) {
      await window.projectHub.stopProcess(project.id);
      showToast(`Parando ${project.displayName}...`);
      return;
    }
    const cmd = overrideCmd || getDefaultStartCommand(project);
    if (!cmd) {
      openDetails(project, 'console');
      showToast('Configure ou digite um comando para iniciar este projeto.');
      return;
    }
    if (!skipConflictCheck) {
      const check = await window.projectHub.checkPortConflict(project.id, cmd);
      if (check?.conflict) {
        setPortConflictModal({
          project,
          command: cmd,
          port: check.port,
          pid: check.pid,
          processName: check.processName,
          ownerProjectName: check.projectName || '',
        });
        return;
      }
    }
    await executeStartServer(project, cmd);
  };

  const handleRestartServer = async (project, overrideCmd) => {
    const cmd = overrideCmd || runningMap[project.id]?.command || getDefaultStartCommand(project);
    if (!cmd) return;
    setRunnerLogs((prev) => ({ ...prev, [project.id]: '' }));
    showToast(`Reiniciando ${project.displayName}...`);
    const res = await window.projectHub.restartProcess(project.id, project.path, cmd);
    if (!res.ok) showToast(res.error || 'Erro ao reiniciar processo.');
  };

  const handleLinkProject = async (baseProject, targetId) => {
    if (!baseProject || !targetId || targetId === baseProject.id) return;
    const current = baseProject.linkedProjectIds || [];
    if (current.includes(targetId)) return;
    await window.projectHub.saveProjectMeta(baseProject.id, {
      linkedProjectIds: [...current, targetId],
    });
    setLinkCandidateId('');
    await loadAll();
    showToast('Projeto vinculado!');
  };

  const handleUnlinkProject = async (baseProject, targetId) => {
    if (!baseProject) return;
    const next = (baseProject.linkedProjectIds || []).filter((id) => id !== targetId);
    await window.projectHub.saveProjectMeta(baseProject.id, { linkedProjectIds: next });
    await loadAll();
  };

  const openRoutineDraftForProjects = (projectList) => {
    const valid = projectList.filter(Boolean);
    setEditingRoutine({
      id: `rtn-${Date.now()}`,
      name: valid.map((p) => p.displayName).slice(0, 3).join(' + ') || 'Nova Rotina',
      openEditors: false,
      steps: valid.map((p, idx) => ({
        id: `stp-${Date.now()}-${idx}`,
        projectId: p.id,
        command: getDefaultStartCommand(p) || '',
        waitPort: '',
        waitMs: idx < valid.length - 1 ? 1200 : 0,
        openUrl: false,
      })),
    });
    setShowRoutinesModal(true);
  };

  const handleSaveRoutine = async (e) => {
    e.preventDefault();
    if (!editingRoutine || !editingRoutine.name.trim()) {
      showToast('Dê um nome para a rotina.');
      return;
    }
    const cleanSteps = (editingRoutine.steps || []).filter((s) => s.projectId && s.command.trim());
    if (cleanSteps.length === 0) {
      showToast('Adicione pelo menos 1 projeto com comando na rotina.');
      return;
    }
    const normalized = {
      ...editingRoutine,
      name: editingRoutine.name.trim(),
      steps: cleanSteps.map((s) => ({
        ...s,
        command: s.command.trim(),
        waitPort: s.waitPort ? String(s.waitPort).replace(/\D/g, '') : '',
        waitMs: Math.max(0, Number(s.waitMs) || 0),
      })),
    };
    const existing = appSettings.routines || [];
    const exists = existing.some((r) => r.id === normalized.id);
    const nextRoutines = exists
      ? existing.map((r) => (r.id === normalized.id ? normalized : r))
      : [...existing, normalized];
    await updateSettings({ routines: nextRoutines });
    setEditingRoutine(null);
    showToast(`Rotina "${normalized.name}" salva!`);
  };

  const handleDeleteRoutine = async (routineId) => {
    const nextRoutines = (appSettings.routines || []).filter((r) => r.id !== routineId);
    await updateSettings({ routines: nextRoutines });
    if (activeRoutineId === routineId) setActiveRoutineId('');
    showToast('Rotina removida.');
  };

  const handleStopRoutine = async (routine) => {
    if (!routine) return;
    routineCancelRef.current = true;
    const ids = [...new Set((routine.steps || []).map((s) => s.projectId))];
    await Promise.all(ids.map((id) => window.projectHub.stopProcess(id)));
    setRoutineProgress(null);
    if (activeRoutineId === routine.id) setActiveRoutineId('');
    showToast(`Parando todos os processos da rotina "${routine.name}"...`);
  };

  const handleRunRoutine = async (routine) => {
    if (!routine?.steps?.length) return;
    routineCancelRef.current = false;
    const projectById = new Map(projects.map((p) => [p.id, p]));
    setActiveRoutineId(routine.id);
    setRoutineProgress({
      routineId: routine.id,
      name: routine.name,
      currentStep: 0,
      totalSteps: routine.steps.length,
      message: 'Iniciando rotina...',
    });

    if (routine.openEditors) {
      const opened = new Set();
      for (const st of routine.steps) {
        if (opened.has(st.projectId)) continue;
        const proj = projectById.get(st.projectId);
        if (proj) {
          opened.add(st.projectId);
          const { primary } = getProjectEditorPair(proj);
          if (primary) openProjectInEditor(proj, primary);
        }
      }
    }

    for (let i = 0; i < routine.steps.length; i += 1) {
      if (routineCancelRef.current) break;
      const step = routine.steps[i];
      const proj = projectById.get(step.projectId);
      if (!proj) continue;

      setRoutineProgress({
        routineId: routine.id,
        name: routine.name,
        currentStep: i + 1,
        totalSteps: routine.steps.length,
        message: `Subindo ${proj.displayName} (${step.command})...`,
      });

      const listNow = await window.projectHub.getRunningProcesses();
      if (routineCancelRef.current) break;
      if (!listNow[proj.id]?.running) {
        setRunnerLogs((prev) => ({ ...prev, [proj.id]: '' }));
        await window.projectHub.startProcess(proj.id, proj.path, step.command);
      }

      if (step.waitPort && !routineCancelRef.current) {
        const portNum = parseInt(step.waitPort, 10);
        if (portNum > 0) {
          setRoutineProgress({
            routineId: routine.id,
            name: routine.name,
            currentStep: i + 1,
            totalSteps: routine.steps.length,
            message: `Aguardando porta :${portNum} de ${proj.displayName}...`,
          });
          await window.projectHub.waitForPort(portNum, 20000);
        }
      }

      if (step.waitMs > 0 && !routineCancelRef.current) {
        await new Promise((r) => setTimeout(r, step.waitMs));
      }

      if (step.openUrl && !routineCancelRef.current) {
        const refreshed = await window.projectHub.getRunningProcesses();
        const url = refreshed[proj.id]?.detectedUrl || (step.waitPort ? `http://localhost:${step.waitPort}` : '');
        if (url) window.projectHub.openUrl(url);
      }
    }

    setRoutineProgress(null);
    if (!routineCancelRef.current) {
      showToast(`Rotina "${routine.name}" iniciada!`);
    }
  };

  const handleDeepLink = (dl) => {
    if (!dl?.action) return;
    const targetLower = String(dl.target || '').toLowerCase();
    if (dl.action === 'ports') {
      openPortsModal();
      return;
    }
    if (dl.action === 'routines') {
      setShowRoutinesModal(true);
      return;
    }
    if (dl.action === 'routine') {
      const rtn = (appSettings.routines || []).find(
        (r) => r.id.toLowerCase() === targetLower || r.name.toLowerCase() === targetLower
      );
      if (rtn) {
        setShowRoutinesModal(true);
        handleRunRoutine(rtn);
      } else {
        showToast(`Rotina não encontrada para deep link: ${dl.target}`);
      }
      return;
    }
    if (dl.action === 'open' || dl.action === 'run') {
      const proj = projects.find(
        (p) =>
          p.id.toLowerCase() === targetLower ||
          p.folderName.toLowerCase() === targetLower ||
          p.displayName.toLowerCase() === targetLower
      );
      if (!proj) {
        showToast(`Projeto não encontrado para deep link: ${dl.target}`);
        return;
      }
      if (dl.action === 'run') {
        openDetails(proj, 'console');
        handleToggleServer(proj);
      } else {
        openDetails(proj, 'overview');
      }
    }
  };

  deepLinkRef.current = handleDeepLink;

  useEffect(() => {
    if (loading) return;
    window.projectHub.consumePendingDeepLink().then((dl) => {
      if (dl) deepLinkRef.current?.(dl);
    });
  }, [loading]);

  const handleRestartRoutine = async (routine) => {
    if (!routine) return;
    await handleStopRoutine(routine);
    await new Promise((r) => setTimeout(r, 800));
    await handleRunRoutine(routine);
  };

  const handleChangeRoot = async () => {
    const picked = await window.projectHub.pickRootFolder();
    if (!picked) return;
    const currentWs = appSettings.workspaces || [];
    const exists = currentWs.some((w) => w.path.toLowerCase() === picked.toLowerCase());
    const folderName = picked.split(/[/\\]/).filter(Boolean).pop() || 'Workspace';
    const nextWs = exists
      ? currentWs
      : [...currentWs, { id: `ws-${Date.now()}`, name: folderName, path: picked }];
    await updateSettings({ rootDir: picked, workspaces: nextWs });
    await loadAll();
    showToast(`Workspace "${folderName}" salvo e ativado!`);
  };

  const handleSelectWorkspace = async (ws) => {
    if (ws.path === rootDir) return;
    await updateSettings({ rootDir: ws.path });
    await loadAll();
    showToast(`Workspace: ${ws.name}`);
  };

  const handleRemoveWorkspace = async (e, wsId) => {
    e.stopPropagation();
    const currentWs = appSettings.workspaces || [];
    const nextWs = currentWs.filter((w) => w.id !== wsId);
    const removedWasActive = currentWs.find((w) => w.id === wsId)?.path === rootDir;
    const patch = { workspaces: nextWs };
    if (removedWasActive) patch.rootDir = nextWs[0]?.path || '';
    await updateSettings(patch);
    await loadAll();
    showToast('Workspace removido.');
  };

  const openDetails = async (project, initialTab = 'overview') => {
    setDetailsProject(project);
    setDetailsTab(initialTab);
    setConsoleSubTab('runner');
    setNewTaskText('');
    setNewLinkLabel('');
    setNewLinkUrl('');
    setLinkCandidateId('');
    setNotesDraft(project.notes || '');
    setCommitMsg('');
    setEditingReadme(false);
    setInspectedScript(null);

    if (project.hasReadme) {
      setReadmeLoading(true);
      const md = await window.projectHub.readReadme(project.path);
      setReadmeContent(md || '');
      setReadmeDraft(md || '');
      setReadmeLoading(false);
    } else {
      setReadmeContent('');
      setReadmeDraft(`# ${project.displayName}\n\n${project.description || ''}\n`);
    }

    if (project.git?.isGit) {
      refreshGitDetails(project.path);
    }
    if (project.hasCompose) {
      refreshDockerStatus(project.path);
    } else {
      setDockerState({ loading: false, busy: false, available: true, services: [], error: '' });
    }

    loadExplorerDir(project.path);
    loadEnvAndDisk(project.path);
  };

  const loadEnvAndDisk = async (projectPath) => {
    const [envRes, diskRes] = await Promise.all([
      window.projectHub.readEnvFile(projectPath),
      window.projectHub.getDiskInfo(projectPath),
    ]);
    setEnvExists(Boolean(envRes.exists));
    const parsed = (envRes.content || '')
      .split(/\r?\n/)
      .filter((line) => line.trim() && !line.trim().startsWith('#'))
      .map((line, idx) => {
        const eq = line.indexOf('=');
        if (eq === -1) return { id: `e-${idx}`, key: line.trim(), value: '', revealed: false };
        return {
          id: `e-${idx}-${Date.now()}`,
          key: line.slice(0, eq).trim(),
          value: line.slice(eq + 1),
          revealed: false,
        };
      });
    setEnvRows(parsed);
    setDiskItems(diskRes.items || []);
  };

  const handleSaveEnv = async () => {
    if (!detailsProject) return;
    const content = envRows
      .filter((r) => r.key.trim())
      .map((r) => `${r.key.trim()}=${r.value}`)
      .join('\n');
    const res = await window.projectHub.saveEnvFile(detailsProject.path, content + (content ? '\n' : ''));
    if (res.ok) {
      setEnvExists(true);
      await loadAll();
      showToast('.env salvo com sucesso!');
    } else {
      showToast(`Erro ao salvar .env: ${res.error}`);
    }
  };

  const handleSyncEnvFromExample = async (projectPath) => {
    const res = await window.projectHub.syncEnvFromExample(projectPath);
    if (res.ok) {
      await loadEnvAndDisk(projectPath);
      await loadAll();
      if (res.addedKeys?.length > 0) {
        showToast(`${res.addedKeys.length} variável(is) adicionada(s) ao .env!`);
      } else {
        showToast('Seu .env já contém todas as chaves do exemplo.');
      }
    } else {
      showToast(res.error || 'Erro ao sincronizar .env.');
    }
  };

  const handleIgnoreEnvInGit = async (projectPath) => {
    const res = await window.projectHub.ignoreEnvInGit(projectPath);
    if (res.ok) {
      await loadAll();
      showToast(res.already ? '.env já está no .gitignore.' : '.env adicionado ao .gitignore!');
    } else {
      showToast(res.error || 'Erro ao atualizar .gitignore.');
    }
  };

  const handleCleanDeps = async (dirName) => {
    if (!detailsProject) return;
    setCleaningDir(dirName);
    const res = await window.projectHub.cleanDepsDir(detailsProject.path, dirName);
    setCleaningDir('');
    if (res.ok) {
      showToast(`"${dirName}" removido com sucesso!`);
      await loadEnvAndDisk(detailsProject.path);
    } else {
      showToast(res.error || `Erro ao remover ${dirName}`);
    }
  };

  const handleAddStackCommand = async (e) => {
    e.preventDefault();
    if (!detailsProject || !newStackLabel.trim() || !newStackCmd.trim()) return;
    const next = [
      ...(detailsProject.stackCommands || []),
      { id: `sc-${Date.now()}`, label: newStackLabel.trim(), command: newStackCmd.trim() },
    ];
    await window.projectHub.saveProjectMeta(detailsProject.id, { stackCommands: next });
    setNewStackLabel('');
    setNewStackCmd('');
    await loadAll();
  };

  const handleDeleteStackCommand = async (scId) => {
    if (!detailsProject) return;
    const next = (detailsProject.stackCommands || []).filter((s) => s.id !== scId);
    await window.projectHub.saveProjectMeta(detailsProject.id, { stackCommands: next });
    await loadAll();
  };

  const handleStartAllStack = async (project) => {
    const list = project.stackCommands || [];
    for (const sc of list) {
      const procId = `${project.id}::${sc.id}`;
      if (!runningMap[procId]?.running) {
        await window.projectHub.startProcess(procId, project.path, sc.command);
      }
    }
    showToast(`Subindo ${list.length} processos da stack...`);
  };

  const handleStopAllStack = async (project) => {
    const list = project.stackCommands || [];
    for (const sc of list) {
      const procId = `${project.id}::${sc.id}`;
      if (runningMap[procId]?.running) {
        await window.projectHub.stopProcess(procId);
      }
    }
    showToast('Parando processos da stack...');
  };

  const loadExplorerDir = async (dirPath) => {
    setExplorerDir(dirPath);
    setSelectedFile(null);
    setFilePreview('');
    const items = await window.projectHub.listFiles(dirPath);
    setExplorerItems(items);
  };

  const handleExplorerClick = async (item) => {
    if (item.isDir) {
      await loadExplorerDir(item.path);
      return;
    }
    setSelectedFile(item);
    const res = await window.projectHub.readFilePreview(item.path);
    setFilePreview(res.content);
  };

  const handleExplorerUp = () => {
    if (!detailsProject || explorerDir === detailsProject.path) return;
    const parts = explorerDir.split(/[/\\]/);
    parts.pop();
    const parent = parts.join('\\');
    if (parent.length >= detailsProject.path.length) {
      loadExplorerDir(parent);
    }
  };

  const refreshGitDetails = async (projectPath) => {
    setGitDetails((prev) => ({ ...prev, status: 'Carregando...', loading: true }));
    const [res, branchRes, diffRes, stashRes] = await Promise.all([
      window.projectHub.gitStatus(projectPath),
      window.projectHub.gitBranches(projectPath),
      window.projectHub.gitDiff(projectPath),
      window.projectHub.gitStashList(projectPath),
    ]);
    setGitDetails((prev) => ({
      ...prev,
      status: res.status || 'Working tree limpa (sem alterações).',
      log: res.log || 'Sem commits.',
      branches: branchRes.branches || [],
      currentBranch: branchRes.current || '',
      diff: diffRes.diff || '',
      stashes: stashRes?.stashes || [],
      loading: false,
    }));
  };

  const handleGitAction = async (actionFn, successLabel) => {
    if (!detailsProject) return;
    setGitDetails((prev) => ({ ...prev, loading: true }));
    const res = await actionFn();
    showToast(res.ok ? successLabel : `Erro Git: ${res.output}`);
    await refreshGitDetails(detailsProject.path);
    await loadAll();
  };

  const updateTasks = async (nextTasks) => {
    if (!detailsProject) return;
    await window.projectHub.saveProjectMeta(detailsProject.id, { tasks: nextTasks });
    await loadAll();
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTaskText.trim() || !detailsProject) return;
    const nextTasks = [
      ...(detailsProject.tasks || []),
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: newTaskText.trim(), done: false },
    ];
    setNewTaskText('');
    await updateTasks(nextTasks);
  };

  const handleToggleTask = async (taskId) => {
    const nextTasks = (detailsProject.tasks || []).map((t) =>
      t.id === taskId ? { ...t, done: !t.done } : t
    );
    await updateTasks(nextTasks);
  };

  const handleDeleteTask = async (taskId) => {
    const nextTasks = (detailsProject.tasks || []).filter((t) => t.id !== taskId);
    await updateTasks(nextTasks);
  };

  const handleAddLink = async (e) => {
    e.preventDefault();
    if (!newLinkLabel.trim() || !newLinkUrl.trim() || !detailsProject) return;
    let url = newLinkUrl.trim();
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    const nextLinks = [
      ...(detailsProject.links || []),
      { id: `${Date.now()}`, label: newLinkLabel.trim(), url },
    ];
    await window.projectHub.saveProjectMeta(detailsProject.id, { links: nextLinks });
    setNewLinkLabel('');
    setNewLinkUrl('');
    await loadAll();
  };

  const handleDeleteLink = async (linkId) => {
    if (!detailsProject) return;
    const nextLinks = (detailsProject.links || []).filter((l) => l.id !== linkId);
    await window.projectHub.saveProjectMeta(detailsProject.id, { links: nextLinks });
    await loadAll();
  };

  const handleSaveNotes = async () => {
    if (!detailsProject) return;
    await window.projectHub.saveProjectMeta(detailsProject.id, { notes: notesDraft });
    await loadAll();
    showToast('Notas salvas!');
  };

  const getEditorMeta = (editorId) => {
    if (!editorId || editorId === 'none') return null;
    return editorsList.find((e) => e.id === editorId) || { id: editorId, name: editorId };
  };

  const getProjectEditorPair = (project) => {
    const pId = project?.primaryEditor || appSettings.primaryEditor || 'antigravity';
    const sId =
      project?.secondaryEditor === 'none'
        ? ''
        : project?.secondaryEditor || (appSettings.secondaryEditor === 'none' ? '' : appSettings.secondaryEditor);
    return {
      primary: getEditorMeta(pId),
      secondary: getEditorMeta(sId),
    };
  };

  const openProjectInEditor = async (project, editorMeta) => {
    if (!editorMeta) return;
    trackProjectOpen(project);
    const res = await window.projectHub.openEditor(project.path, editorMeta.id);
    if (res && !res.ok) showToast(res.error || `Erro ao abrir ${editorMeta.name}`);
    else showToast(`Abrindo ${project.displayName} no ${editorMeta.name}...`);
  };

  const handleSaveIdentity = async (e) => {
    e.preventDefault();
    if (!editingProject) return;

    if (editingProject.__isGroup) {
      const prevAll = appSettings.groupMeta || {};
      const prevGroup = prevAll[editingProject.groupName] || {};
      await updateSettings({
        groupMeta: {
          ...prevAll,
          [editingProject.groupName]: {
            ...prevGroup,
            displayName: editingProject.displayName.trim() || editingProject.groupName,
            description: editingProject.description.trim(),
            color: editingProject.color,
            icon: editingProject.icon.trim() || '📁',
            banner: editingProject.banner.trim(),
            pinned: Boolean(editingProject.pinned),
          },
        },
      });
      setEditingProject(null);
      showToast('Visual do bloco de pasta atualizado!');
      return;
    }

    const tagsArray = editingProject.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    await window.projectHub.saveProjectMeta(editingProject.id, {
      displayName: editingProject.displayName.trim() || editingProject.folderName,
      description: editingProject.description.trim(),
      color: editingProject.color,
      icon: editingProject.icon.trim() || '📁',
      banner: editingProject.banner.trim(),
      status: editingProject.status,
      tags: tagsArray,
      runCommand: editingProject.runCommand.trim(),
      primaryEditor: editingProject.primaryEditor || '',
      secondaryEditor: editingProject.secondaryEditor || '',
      storageMode: editingProject.storageMode,
    });
    if (editingProject.storageMode === 'local' && editingProject.git?.isGit) {
      await window.projectHub.setGitIgnore(editingProject.path, Boolean(editingProject.gitIgnored));
    }
    setEditingProject(null);
    await loadAll();
    showToast('Configurações e identidade salvas!');
  };

  const handlePickBanner = async () => {
    if (!editingProject) return;
    const url = await window.projectHub.pickBannerImage(editingProject.id, editingProject.storageMode);
    if (url) {
      setEditingProject({ ...editingProject, banner: url });
    }
  };

  const openActivityModal = async (onlyMine = activityOnlyMine, days = timeReportDays) => {
    setShowActivityModal(true);
    setActivityLoading(true);
    const [data, report] = await Promise.all([
      window.projectHub.gitActivity(onlyMine),
      window.projectHub.getProjectTimeReport(days).catch(() => ({ totalRunnerSeconds: 0, runnerByProject: {} })),
    ]);
    setActivityData(data);
    if (report) setTimeReport(report);
    setActivityLoading(false);
  };

  const loadGitHubReposList = async () => {
    if (!appSettings.githubToken) return;
    setGhReposLoading(true);
    const res = await window.projectHub.listGitHubRepos();
    if (res.ok) setGhRepos(res.repos || []);
    setGhReposLoading(false);
  };

  useEffect(() => {
    if (showNewModal && newModalMode === 'clone' && appSettings.githubToken && ghRepos.length === 0) {
      loadGitHubReposList();
    }
  }, [showNewModal, newModalMode, appSettings.githubToken]);

  const refreshPorts = async (silent = false) => {
    if (!silent) setPortsLoading(true);
    const res = await window.projectHub.listActivePorts();
    setActivePorts(res.ports || []);
    if (!silent) setPortsLoading(false);
  };

  const openPortsModal = async () => {
    setShowPortsModal(true);
    await refreshPorts(false);
  };

  useEffect(() => {
    if (!showPortsModal || !portsAutoRefresh) return () => {};
    const timer = setInterval(() => {
      refreshPorts(true);
    }, 3000);
    return () => clearInterval(timer);
  }, [showPortsModal, portsAutoRefresh]);

  const ignoredPortSet = useMemo(
    () => new Set((appSettings.ignoredPortProcesses || []).map((n) => n.toLowerCase())),
    [appSettings.ignoredPortProcesses]
  );

  const filteredSortedPorts = useMemo(() => {
    const q = portsSearch.trim().toLowerCase();
    const list = activePorts.filter((item) => {
      const procLower = (item.processName || '').toLowerCase();
      if (!portsShowIgnored && ignoredPortSet.has(procLower)) return false;
      if (portsFilter === 'hub' && item.category !== 'hub') return false;
      if (portsFilter === 'dev' && item.category === 'system') return false;
      if (!q) return true;
      return (
        String(item.port).includes(q) ||
        procLower.includes(q) ||
        String(item.pid).includes(q) ||
        (item.projectName || '').toLowerCase().includes(q)
      );
    });

    const catRank = { hub: 0, dev: 1, system: 2 };
    return [...list].sort((a, b) => {
      if (portsSort === 'port-asc') return a.port - b.port;
      if (portsSort === 'port-desc') return b.port - a.port;
      if (portsSort === 'name-asc') return (a.processName || '').localeCompare(b.processName || '');
      const ca = catRank[a.category] ?? 2;
      const cb = catRank[b.category] ?? 2;
      if (ca !== cb) return ca - cb;
      return a.port - b.port;
    });
  }, [activePorts, portsFilter, portsSearch, portsSort, portsShowIgnored, ignoredPortSet]);

  const handleHidePortProcess = async (processName) => {
    if (!processName || processName === 'Desconhecido') return;
    const current = appSettings.ignoredPortProcesses || [];
    if (current.some((n) => n.toLowerCase() === processName.toLowerCase())) return;
    await updateSettings({ ignoredPortProcesses: [...current, processName] });
    showToast(`"${processName}" ocultado da lista de portas.`);
  };

  const handleRestorePortProcesses = async () => {
    await updateSettings({ ignoredPortProcesses: [] });
    setPortsShowIgnored(false);
    showToast('Lista de processos ocultos restaurada.');
  };

  const handleSyncPush = async () => {
    setSyncBusy(true);
    showToast('Enviando manifesto do workspace para a nuvem (projecthub-sync)...');
    const res = await window.projectHub.syncWorkspacePush();
    setSyncBusy(false);
    if (res.ok) {
      showToast(`Workspace salvo na nuvem! (${res.syncedCount} projetos Git sincronizados)`);
    } else {
      showToast(`Erro no sync: ${res.error}`);
    }
  };

  const handleSyncPreview = async () => {
    setSyncBusy(true);
    const res = await window.projectHub.syncWorkspacePreview();
    setSyncBusy(false);
    if (res.ok) {
      setSyncPreview(res);
    } else {
      showToast(res.error || 'Erro ao buscar backup na nuvem.');
    }
  };

  const handleSyncRestore = async () => {
    if (!syncPreview) return;
    setSyncBusy(true);
    showToast('Clonando repositórios e restaurando configurações...');
    const res = await window.projectHub.syncWorkspaceRestore({
      missing: syncPreview.missing,
      existing: syncPreview.existing,
      groupMeta: syncPreview.groupMeta,
      pullExisting: true,
    });
    setSyncBusy(false);
    if (res.ok) {
      const freshSettings = await window.projectHub.getSettings().catch(() => null);
      if (freshSettings) setAppSettings((prev) => ({ ...prev, ...freshSettings }));
      await loadAll();
      setSyncPreview(null);
      setShowSyncModal(false);
      const summary = `${res.cloned} clonados, ${res.pulled} atualizados${res.failed ? `, ${res.failed} falharam` : ''}.`;
      showToast(`Restaurado! ${summary}`);
      window.projectHub.showNotification('Workspace Sincronizado ☁️', summary);
    } else {
      showToast(res.error || 'Erro ao restaurar.');
    }
  };

  const handlePullAll = async () => {
    showToast('Fazendo Git Pull em todos os repositórios...');
    const res = await window.projectHub.gitPullAll();
    await loadAll();
    showToast(`Pull concluído: ${res.okCount}/${res.total} atualizados${res.failCount ? ` (${res.failCount} com erro)` : ''}.`);
  };

  const handleCopyHandoff = async (project) => {
    const tasks = project.tasks || [];
    const pending = tasks.filter((t) => !t.done);
    const done = tasks.filter((t) => t.done);
    const lines = [
      `# Contexto do Projeto: ${project.displayName}`,
      `- **Pasta:** \`${project.path}\``,
      `- **Status:** ${STATUS_LABELS[project.status] || 'Ativo'}`,
      project.tags?.length ? `- **Stack/Tags:** ${project.tags.join(', ')}` : null,
      project.git?.isGit
        ? `- **Git:** branch \`${project.git.branch}\` (${project.git.dirtyCount} alterações pendentes)${
            project.git.lastCommit
              ? ` | Último commit: ${project.git.lastCommit.hash} "${project.git.lastCommit.message}" (${project.git.lastCommit.timeAgo})`
              : ''
          }`
        : null,
      project.runCommand ? `- **Comando de execução:** \`${project.runCommand}\`` : null,
      '',
      `## Progresso (${done.length}/${tasks.length} concluídas)`,
      pending.length > 0
        ? pending.map((t) => `- [ ] ${t.text}`).join('\n')
        : '- Nenhuma tarefa pendente.',
      project.notes ? `\n## Anotações\n${project.notes}` : null,
      project.hasLocalConfig ? `\n> Obs: As tarefas ficam salvas em \`.projecthub/project.json\` (veja \`.projecthub/AI_GUIDE.md\`).` : null,
    ]
      .filter(Boolean)
      .join('\n');

    await navigator.clipboard.writeText(lines);
    showToast('Resumo "Onde eu parei" copiado para a área de transferência!');
  };

  const handleRefreshAiKit = async (project) => {
    if (!project) return;
    const res = await window.projectHub.refreshAiKit(project.id);
    if (res?.ok) {
      await loadAll();
      showToast('Kit IA (.projecthub/AI_GUIDE.md + handoff.cjs) gerado/atualizado!');
    } else {
      showToast(res?.error || 'Erro ao gerar Kit IA.');
    }
  };

  const handleCopyAiEndPrompt = async (project) => {
    if (!project) return;
    const customRules =
      (appSettings.aiHandoffInstructions || '').trim() ||
      'Responda em português, seja objetivo no resumo do que foi implementado, liste 2 a 4 próximos passos práticos e registre se os testes/builds passaram.';
    const cmdHint = project.hasAiHandoffScript
      ? 'node .projecthub/handoff.cjs --summary "RESUMO" --next "PASSO 1" --next "PASSO 2" --agent "Antigravity"'
      : 'atualize o campo "aiHandoff" em .projecthub/project.json (veja .projecthub/AI_GUIDE.md)';
    const prompt = [
      `Antes de encerrar esta sessão no projeto "${project.displayName}", registre onde paramos para o Solario:`,
      project.hasAiHandoffScript ? `- Rode no terminal: \`${cmdHint}\`` : `- ${cmdHint}`,
      `- Se você concluiu alguma tarefa de \`.projecthub/project.json\`, marque \`done: true\` (ou use \`--done-task "trecho"\`).`,
      `- Instruções personalizadas: ${customRules}`,
    ].join('\n');
    await navigator.clipboard.writeText(prompt);
    showToast('Prompt de encerramento para IA copiado!');
  };

  const handlePromoteNextStepToTask = async (project, stepText) => {
    if (!project || !stepText?.trim()) return;
    const existing = project.tasks || [];
    if (existing.some((t) => t.text.trim().toLowerCase() === stepText.trim().toLowerCase())) {
      showToast('Essa tarefa já está no checklist.');
      return;
    }
    const nextTasks = [
      ...existing,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: stepText.trim(), done: false },
    ];
    await window.projectHub.saveProjectMeta(project.id, { tasks: nextTasks });
    await loadAll();
    showToast('Adicionado ao checklist!');
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setCreatingProj(true);
    try {
      if (newModalMode === 'clone') {
        showToast('Clonando repositório do GitHub...');
        const res = await window.projectHub.cloneProject(cloneProj);
        if (!res.ok) {
          showToast(res.error || 'Erro ao clonar repositório');
          return;
        }
        setShowNewModal(false);
        setCloneProj({ repoUrl: '', folderName: '', groupName: '', openWith: 'antigravity' });
        await loadAll();
        showToast(`Repositório "${res.name}" clonado com sucesso!`);
        return;
      }

      const res = await window.projectHub.createProject(newProj);
      if (!res.ok) {
        showToast(res.error || 'Erro ao criar projeto');
        return;
      }

      if (newProj.publishGitHub) {
        showToast('Criando repositório no GitHub e fazendo push...');
        const pub = await window.projectHub.publishToGitHub({
          projectPath: res.path,
          repoName: res.name,
          description: '',
          isPrivate: newProj.isPrivate,
        });
        if (!pub.ok) {
          showToast(`Projeto criado, mas erro no GitHub: ${pub.error}`);
        } else {
          showToast(`Projeto "${res.name}" publicado no GitHub!`);
        }
      } else {
        showToast(`Projeto "${res.name}" criado!`);
      }

      setShowNewModal(false);
      setNewProj({
        name: '',
        groupName: '',
        template: 'web',
        initGit: true,
        createReadme: true,
        publishGitHub: false,
        isPrivate: false,
        openWith: 'antigravity',
      });
      await loadAll();
    } finally {
      setCreatingProj(false);
    }
  };

  const handlePublishExistingToGitHub = async (project) => {
    setGhPublishing(true);
    showToast('Criando repositório no GitHub e enviando arquivos...');
    try {
      const res = await window.projectHub.publishToGitHub({
        projectPath: project.path,
        repoName: project.folderName,
        description: project.description || '',
        isPrivate: ghPublishPrivate,
      });
      if (!res.ok) {
        showToast(res.error || 'Erro ao publicar no GitHub');
      } else {
        showToast(`Publicado no GitHub: ${res.htmlUrl}`);
        await loadAll();
        await refreshGitDetails(project.path);
      }
    } finally {
      setGhPublishing(false);
    }
  };

  const activeProjects = projects.filter((p) => !p.archived);
  const archivedCount = projects.filter((p) => p.archived).length;
  const gitCount = activeProjects.filter((p) => p.git?.isGit).length;
  const pinnedCount = activeProjects.filter((p) => p.pinned).length;
  const dirtyReposCount = activeProjects.filter((p) => p.git?.isGit && p.git.dirtyCount > 0).length;
  const activeServersCount = Object.values(runningMap).filter((r) => r?.running).length;
  const totalTasksCount = activeProjects.reduce((acc, p) => acc + (p.tasks?.length || 0), 0);
  const doneTasksCount = activeProjects.reduce(
    (acc, p) => acc + (p.tasks || []).filter((t) => t.done).length,
    0
  );
  const lastOpenedProject =
    activeProjects.find((p) => p.id === appSettings.lastOpenedProjectId) ||
    [...activeProjects].sort((a, b) => (b.lastOpenedAt || 0) - (a.lastOpenedAt || 0))[0];

  const paletteMatches = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    const list = projects.filter((p) => !p.archived);
    if (!q) return list.slice(0, 8);
    return list
      .filter(
        (p) =>
          p.displayName.toLowerCase().includes(q) ||
          p.folderName.toLowerCase().includes(q) ||
          (p.groupName || '').toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [projects, paletteQuery]);

  const handleMoveProjectToGroup = async (e) => {
    e.preventDefault();
    if (!movingProject) return;
    const res = await window.projectHub.moveProjectToGroup({
      projectId: movingProject.project.id,
      targetGroup: movingProject.targetGroup,
    });
    if (!res.ok) {
      showToast(res.error || 'Erro ao mover pasta.');
      return;
    }
    const movedLabel = res.groupName ? `grupo "${res.groupName}"` : 'raiz do workspace';
    setMovingProject(null);
    await loadAll();
    const freshSettings = await window.projectHub.getSettings().catch(() => null);
    if (freshSettings) setAppSettings((prev) => ({ ...prev, ...freshSettings }));
    showToast(res.unchanged ? 'Projeto já está nessa pasta.' : `Movido para ${movedLabel}!`);
  };

  const isVideoWall = isVideoUrl(appSettings.wallpaper);
  const isGlass = appSettings.bgMaterial && appSettings.bgMaterial !== 'none' && !appSettings.wallpaper;

  useEffect(() => {
    document.body.style.background = 'transparent';
    document.documentElement.style.background = 'transparent';
  }, []);

  const activeTheme = appSettings.theme || 'dark';
  const ct = appSettings.customTheme || DEFAULT_CUSTOM_THEME;
  const isLightThemeBase =
    activeTheme === 'light' ||
    activeTheme === 'latte' ||
    (activeTheme === 'custom' && ct.base === 'light');

  const shellClass = `app-shell theme-${activeTheme} ${isLightThemeBase && activeTheme !== 'light' ? 'theme-light' : ''} font-${appSettings.fontPreset || 'system'} ${
    appSettings.wallpaper && !isVideoWall ? 'has-wallpaper' : ''
  } ${isGlass ? 'has-glass' : ''}`;

  const customThemeVars =
    activeTheme === 'custom'
      ? {
          '--bg': ct.bg || DEFAULT_CUSTOM_THEME.bg,
          '--bg-gradient': `radial-gradient(ellipse 80% 55% at 15% -10%, color-mix(in srgb, ${ct.accent || '#58a6ff'} 24%, transparent), transparent 60%), linear-gradient(160deg, ${ct.bg || '#0d1117'} 0%, color-mix(in srgb, ${ct.card || '#161b22'} 65%, ${ct.bg || '#0d1117'}) 100%)`,
          '--bg-elevated': ct.card || DEFAULT_CUSTOM_THEME.card,
          '--bg-card': ct.card || DEFAULT_CUSTOM_THEME.card,
          '--bg-card-hover': `color-mix(in srgb, ${ct.card || '#161b22'} 88%, ${isLightThemeBase ? '#0f172a' : '#ffffff'})`,
          '--bg-input': `color-mix(in srgb, ${ct.bg || '#0d1117'} 75%, ${ct.card || '#161b22'})`,
          '--accent': ct.accent || DEFAULT_CUSTOM_THEME.accent,
          '--scroll-track': ct.bg || DEFAULT_CUSTOM_THEME.bg,
          '--scroll-thumb': `color-mix(in srgb, ${ct.accent || '#58a6ff'} 42%, transparent)`,
          '--scroll-thumb-hover': `color-mix(in srgb, ${ct.accent || '#58a6ff'} 78%, transparent)`,
        }
      : {};

  const effectiveAccent =
    appSettings.accentColor ||
    (activeTheme === 'custom' ? ct.accent : THEME_DEFAULT_ACCENTS[activeTheme]) ||
    '#6366f1';
  const accentContrast = getContrastTextColor(effectiveAccent);

  const shellStyle = {
    ...customThemeVars,
    ...(appSettings.wallpaper && !isVideoWall ? { backgroundImage: `url("${appSettings.wallpaper}")` } : {}),
    ...(appSettings.accentColor ? { '--accent': appSettings.accentColor } : {}),
    '--accent-contrast': accentContrast,
    '--wallpaper-blur': `${appSettings.wallpaperBlur ?? 8}px`,
    '--wallpaper-overlay': `${(appSettings.wallpaperOpacity ?? 72) / 100}`,
    '--glass-opacity': `${(appSettings.glassOpacity ?? 45) / 100}`,
  };

  return (
    <div className={shellClass} style={shellStyle}>
      {isVideoWall && (
        <>
          <video ref={bgVideoRef} className="bg-video" src={appSettings.wallpaper} autoPlay loop muted playsInline />
          <div className="bg-video-overlay" />
        </>
      )}
      <header className="titlebar">
        <div className="titlebar-left">
          <img
            src="./icon.png"
            alt="Solario - Project Hub"
            style={{ width: 20, height: 20, borderRadius: 5, objectFit: 'cover' }}
          />
          <span>Solario <span style={{ opacity: 0.55, fontWeight: 500, fontSize: 11.5 }}>• Project Hub</span></span>
        </div>
        <div
          className="titlebar-path"
          title="Clique para trocar a pasta raiz de projetos"
          onClick={handleChangeRoot}
        >
          📂 {rootDir || 'Selecionar pasta...'}
        </div>
        <div className="titlebar-utils">
          {isGlass && (
            <button
              className="titlebar-util-btn"
              onClick={() => window.projectHub.showDesktopBehind()}
              title="Mostrar Área de Trabalho atrás (minimiza outras janelas)"
            >
              <Minimize2 size={14} />
            </button>
          )}
          <button
            className="titlebar-util-btn"
            onClick={openPortsModal}
            title="Portas Ativas (Port Killer — ver e encerrar portas locais)"
          >
            <Plug size={14} />
          </button>
          <button
            className="titlebar-util-btn"
            onClick={() => openActivityModal(activityOnlyMine)}
            title="Atividade & Tempo por Projeto (Heatmap Git e horas)"
          >
            <Activity size={14} />
          </button>
          <button
            className="titlebar-util-btn"
            onClick={() => {
              setSnippetTargetProjId(lastOpenedProject?.id || activeProjects[0]?.id || '');
              setShowSnippetsModal(true);
            }}
            title="Comandos Rápidos & Snippets"
          >
            <Bookmark size={14} />
          </button>
          <span className="titlebar-divider" />
          <button
            className="titlebar-util-btn"
            onClick={async () => {
              const res = await window.projectHub.toggleWidget();
              showToast(res.visible ? 'Widget de Desktop aberto!' : 'Widget de Desktop ocultado.');
            }}
            title="Abrir / Ocultar Mini-Widget de Desktop"
          >
            <PictureInPicture2 size={14} />
          </button>
          <button
            className="titlebar-util-btn"
            onClick={async () => {
              showToast('Atualizando pastas e verificando origin (git fetch)...');
              await loadAll();
              await window.projectHub.gitFetchAll();
              await loadAll();
              showToast('Tudo atualizado!');
            }}
            title="Recarregar pastas e verificar atualizações no Git (fetch)"
          >
            <RefreshCw size={14} />
          </button>
          <button
            className="titlebar-util-btn"
            onClick={() => setShowSettingsModal(true)}
            title="Configurações"
          >
            <Settings size={14} />
          </button>

          <div className="win-controls">
            <button className="win-ctrl-btn" title="Minimizar" onClick={() => window.projectHub.windowMinimize()}>
              ─
            </button>
            <button className="win-ctrl-btn" title="Maximizar / Restaurar" onClick={() => window.projectHub.windowMaximize()}>
              □
            </button>
            <button className="win-ctrl-btn close" title="Fechar" onClick={() => window.projectHub.windowClose()}>
              ✕
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className={`main-inner ${appSettings.fullWidth ? 'full-width' : ''}`}>
        {!rootDir || (appSettings.workspaces || []).length === 0 ? (
          <section className="welcome-screen">
            <div className="welcome-badge">🚀</div>
            <div>
              <h1 style={{ fontSize: 30, fontWeight: 750, letterSpacing: '-0.02em' }}>
                Bem-vindo ao Solario
              </h1>
              <p style={{ fontSize: 14.5, color: 'var(--text-muted)', marginTop: 8, maxWidth: 560 }}>
                Nenhum workspace configurado ainda. Escolha a pasta onde ficam seus projetos para transformar seu fluxo de desenvolvimento.
              </p>
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ padding: '13px 26px', fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 9 }}
              onClick={handleChangeRoot}
            >
              <FolderOpen size={18} /> Escolher Pasta de Projetos (Workspace)
            </button>

            <div className="welcome-features">
              <div className="welcome-feature-card">
                <h3>⚡ Acesso & Git em 1 clique</h3>
                <p>
                  Abra qualquer projeto no Antigravity, VS Code ou Terminal, veja branches, diff colorido, commit automático e clone repositórios direto daqui.
                </p>
              </div>
              <div className="welcome-feature-card">
                <h3>🖥️ Servidores & Arquivos</h3>
                <p>
                  Ligue servidores em segundo plano com detecção automática de <code>localhost</code>, explore arquivos com syntax highlighting e edite <code>.env</code> e <code>README.md</code>.
                </p>
              </div>
              <div className="welcome-feature-card">
                <h3>🎨 Identidade & Produtividade</h3>
                <p>
                  Personalize cards com banners e ícones, acompanhe tarefas em <code>.projecthub/</code>, use o <strong>Widget de Desktop</strong> e a busca global <code>Alt+Space</code>.
                </p>
              </div>
            </div>

            <div className="welcome-integrations">
              <div className="setting-card">
                <h3>GitHub (Opcional)</h3>
                <p className="setting-hint">
                  Conecte seu token para criar repositórios no GitHub em 1 clique sem abrir o navegador.
                </p>
                <div style={{ marginTop: 4 }}>
                  {appSettings.githubUser ? (
                    <span style={{ fontSize: 12.5, color: '#34d399', fontWeight: 600 }}>
                      ✓ Conectado como @{appSettings.githubUser}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setSettingsTab('github');
                        setShowSettingsModal(true);
                      }}
                    >
                      <GitBranch size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                      Configurar GitHub
                    </button>
                  )}
                </div>
              </div>

              <div className="setting-card">
                <h3>Dayflow (Opcional)</h3>
                <p className="setting-hint">
                  Integre com o Dayflow para cronometrar sessões de foco nos projetos e sincronizar sua rotina com o celular.
                </p>
                <div style={{ marginTop: 4 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {dayflowUser ? (
                      <span style={{ fontSize: 12.5, color: '#34d399', fontWeight: 600 }}>
                        ✓ Conectado: {dayflowUser.displayName || dayflowUser.email}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setShowDayflowModal(true)}
                      >
                        <Timer size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                        Conectar Dayflow
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => window.projectHub.openUrl('https://daflow-dun.vercel.app')}
                    >
                      <ExternalLink size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                      Abrir Dayflow Web
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
        <>
        {/* Workspace Tabs Bar */}
        <div className="workspace-bar">
          {(appSettings.workspaces || []).map((ws) => (
            <div
              key={ws.id}
              className={`workspace-tab ${ws.path === rootDir ? 'active' : ''}`}
              title={ws.path}
              onClick={() => handleSelectWorkspace(ws)}
            >
              <Folder size={13} />
              <span>{ws.name}</span>
              <button
                type="button"
                className="workspace-tab-remove"
                title="Remover workspace salvo"
                onClick={(e) => handleRemoveWorkspace(e, ws.id)}
              >
                <X size={11} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="workspace-tab"
            style={{ borderStyle: 'dashed' }}
            title="Adicionar e salvar uma nova pasta como workspace"
            onClick={handleChangeRoot}
          >
            <Plus size={13} /> Workspace
          </button>
          <button
            type="button"
            className="workspace-tab"
            title="Sincronizar ou restaurar este workspace entre seus PCs via GitHub"
            onClick={() => {
              setSyncPreview(null);
              setShowSyncModal(true);
            }}
          >
            <Cloud size={13} /> Sync PCs
          </button>
        </div>

        <div className="hero-header">
          <div className="hero-title">
            <h1>Seus Projetos</h1>
            <p>
              {projects.length} projetos encontrados • {gitCount} com Git • {pinnedCount} fixados
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              className={`pill-btn ${activeRoutineId ? 'active' : ''}`}
              onClick={() => setShowRoutinesModal(true)}
              title="Ligar vários projetos em sequência (ex: API + Frontend)"
            >
              <Workflow size={15} /> Rotinas {(appSettings.routines || []).length > 0 ? `(${appSettings.routines.length})` : ''}
            </button>
            <button
              className="pill-btn"
              onClick={openPortsModal}
              title="Ver portas locais ativas e encerrar processos travados"
            >
              <Plug size={15} /> Portas
            </button>
            <button
              className="pill-btn"
              onClick={() => openActivityModal(activityOnlyMine)}
              title="Heatmap de commits e tempo investido por projeto"
            >
              <Activity size={15} /> Atividade
            </button>
            <button
              className={`pill-btn ${dayflowUser ? 'active' : ''}`}
              onClick={() => setShowDayflowModal(true)}
              title="Abrir painel integrado do Dayflow (rotina, foco e metas)"
              style={
                dayflowUser
                  ? { borderColor: 'rgba(16, 185, 129, 0.5)', background: 'rgba(16, 185, 129, 0.14)', color: '#6ee7b7' }
                  : undefined
              }
            >
              {dayflowData.activeSession ? <span className="running-dot" /> : <Timer size={15} />}
              Dayflow
            </button>
            {gitCount > 0 && (
              <button className="pill-btn" onClick={handlePullAll} title="Executar git pull em todos os projetos">
                <ArrowDownToLine size={15} /> Pull Todos
              </button>
            )}
            <button className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => openNewModalForGroup('')}>
              <FolderPlus size={15} /> Novo Projeto
            </button>
          </div>
        </div>

        {updateInfo?.hasUpdate && (
          <div className="dayflow-focus-bar" style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.18), rgba(236,72,153,0.16))', borderColor: 'rgba(99,102,241,0.45)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Sparkles size={16} style={{ color: '#a5b4fc' }} />
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 650 }}>
                  Nova versão disponível: v{updateInfo.latestVersion} (atual: v{appVersion})
                </div>
                {updateInfo.releaseName && (
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{updateInfo.releaseName}</div>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {updaterProgress?.state === 'downloaded' ? (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '6px 12px', fontSize: 12, background: '#10b981' }}
                  onClick={() => window.projectHub.installAppUpdate()}
                >
                  Reiniciar & Instalar v{updateInfo.latestVersion}
                </button>
              ) : updaterProgress?.state === 'downloading' ? (
                <button type="button" className="btn-secondary" disabled style={{ padding: '6px 12px', fontSize: 12 }}>
                  Baixando... {updaterProgress.percent || 0}%
                </button>
              ) : isPackagedApp ? (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '6px 12px', fontSize: 12 }}
                  onClick={async () => {
                    setUpdaterProgress({ state: 'downloading', percent: 0 });
                    const res = await window.projectHub.downloadAppUpdate();
                    if (!res.ok) {
                      setUpdaterProgress(null);
                      window.projectHub.openUrl(updateInfo.downloadUrl || updateInfo.releaseUrl);
                    }
                  }}
                >
                  Atualizar Automaticamente
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '6px 12px', fontSize: 12 }}
                  onClick={() => window.projectHub.openUrl(updateInfo.downloadUrl || updateInfo.releaseUrl)}
                >
                  Baixar Atualização
                </button>
              )}
              <button type="button" className="icon-btn" onClick={() => setUpdateInfo(null)}>
                <X size={15} />
              </button>
            </div>
          </div>
        )}

        {dayflowData.activeSession && (
          <div className="dayflow-focus-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="running-dot" />
              <div>
                <div style={{ fontSize: 11, color: '#34d399', fontWeight: 600 }}>FOCO ATIVO NO DAYFLOW</div>
                <div style={{ fontSize: 14, fontWeight: 650 }}>{dayflowData.activeSession.title}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <LiveElapsedTimer startTime={dayflowData.activeSession.startTime} />
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 10px', fontSize: 12 }}
                title="Encerra o foco, salva no Dayflow e inicia uma pausa de 10 minutos"
                onClick={async () => {
                  const res = await stopDayflowFocus(dayflowUser.uid);
                  await startDayflowBreak(dayflowUser.uid, 10);
                  if (res) showToast(`Foco salvo (${Math.max(1, Math.round(res.durationSeconds / 60))} min) • Pausa de 10m iniciada!`);
                }}
              >
                Salvar + Pausa 10m
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 12px', fontSize: 12, color: '#fda4af', borderColor: 'rgba(244,63,94,0.4)' }}
                onClick={async () => {
                  const res = await stopDayflowFocus(dayflowUser.uid);
                  if (res) showToast(`Sessão salva no Dayflow (${Math.max(1, Math.round(res.durationSeconds / 60))} min)!`);
                }}
              >
                <Square size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                Encerrar & Salvar
              </button>
            </div>
          </div>
        )}

        {dayflowData.activeBreak && dayflowData.activeBreak.endTime > Date.now() && (
          <div
            className="dayflow-focus-bar"
            style={{ background: 'linear-gradient(90deg, rgba(59,130,246,0.16), rgba(99,102,241,0.14))', borderColor: 'rgba(59,130,246,0.45)' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Timer size={16} style={{ color: '#60a5fa' }} />
              <div>
                <div style={{ fontSize: 11, color: '#60a5fa', fontWeight: 600 }}>PAUSA ATIVA NO DAYFLOW</div>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>
                  Descanso de {dayflowData.activeBreak.minutes} min sincronizado com o celular
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <LiveBreakCountdown
                endTime={dayflowData.activeBreak.endTime}
                onFinish={() => {
                  window.projectHub.showNotification('Pausa concluída! ⏱️', 'Hora de voltar ao foco no Project Hub.');
                  if (dayflowUser?.uid) clearDayflowBreak(dayflowUser.uid).catch(() => {});
                }}
              />
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 12px', fontSize: 12 }}
                onClick={async () => {
                  await clearDayflowBreak(dayflowUser.uid);
                  showToast('Pausa encerrada!');
                }}
              >
                Encerrar Pausa
              </button>
            </div>
          </div>
        )}

        {(() => {
          const activeRoutine = (appSettings.routines || []).find((r) => r.id === activeRoutineId);
          const runningSteps = activeRoutine
            ? activeRoutine.steps.filter((s) => runningMap[s.projectId]?.running).length
            : 0;
          if (!routineProgress && (!activeRoutine || runningSteps === 0)) return null;
          return (
            <div className="active-routine-strip">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="running-dot" />
                <div>
                  <div style={{ fontSize: 11, color: '#34d399', fontWeight: 700 }}>
                    {routineProgress ? `EXECUTANDO ROTINA (${routineProgress.currentStep}/${routineProgress.totalSteps})` : 'ROTINA INTERLIGADA ATIVA'}
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 650 }}>
                    {routineProgress
                      ? `${routineProgress.name} — ${routineProgress.message}`
                      : `${activeRoutine.name} (${runningSteps}/${activeRoutine.steps.length} projetos rodando)`}
                  </div>
                </div>
              </div>
              {activeRoutine && !routineProgress && (
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '5px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    onClick={() => handleRestartRoutine(activeRoutine)}
                  >
                    <RotateCcw size={12} /> Reiniciar
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '5px 10px', fontSize: 12, color: '#fda4af', borderColor: 'rgba(244,63,94,0.4)' }}
                    onClick={() => handleStopRoutine(activeRoutine)}
                  >
                    ■ Parar Tudo
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {appSettings.showSummary && (
          <section className="summary-bar">
            {dayflowUser && (
              <div
                className="summary-card"
                style={{ cursor: 'pointer' }}
                title="Abrir painel do Dayflow"
                onClick={() => setShowDayflowModal(true)}
              >
                <div>
                  <div className="summary-label">Hoje no Dayflow</div>
                  <div className="summary-value" style={{ color: '#34d399' }}>
                    {dayflowData.todayMinutes} min
                    {dayflowData.streak > 0 && (
                      <span style={{ fontSize: 12, color: '#fbbf24', marginLeft: 8 }}>
                        🔥 {dayflowData.streak}d {dayflowData.freezes > 0 ? `❄️${dayflowData.freezes}` : ''}
                      </span>
                    )}
                  </div>
                </div>
                <Timer size={20} style={{ color: '#34d399' }} />
              </div>
            )}
            <div
              className="summary-card"
              style={{ cursor: 'pointer' }}
              title="Abrir Portas Locais Ativas (Port Killer)"
              onClick={openPortsModal}
            >
              <div>
                <div className="summary-label">Servidores Ativos</div>
                <div className="summary-value" style={{ color: activeServersCount > 0 ? '#34d399' : undefined }}>
                  {activeServersCount}
                </div>
              </div>
              <Terminal size={20} style={{ color: activeServersCount > 0 ? '#34d399' : 'var(--text-dim)' }} />
            </div>

            <div className="summary-card" style={{ cursor: 'pointer' }} onClick={() => setFilter('git')}>
              <div>
                <div className="summary-label">Git com Alterações</div>
                <div className="summary-value" style={{ color: dirtyReposCount > 0 ? '#fbbf24' : undefined }}>
                  {dirtyReposCount}
                </div>
              </div>
              <GitBranch size={20} style={{ color: 'var(--text-dim)' }} />
            </div>

            <div className="summary-card">
              <div>
                <div className="summary-label">Tarefas Concluídas</div>
                <div className="summary-value">
                  {doneTasksCount}/{totalTasksCount}
                </div>
              </div>
              <CheckSquare size={20} style={{ color: 'var(--text-dim)' }} />
            </div>

            {lastOpenedProject && (
              <div
                className="summary-card"
                style={{ cursor: 'pointer' }}
                title="Continuar último projeto acessado no Antigravity"
                onClick={() => {
                  trackProjectOpen(lastOpenedProject);
                  window.projectHub.openAntigravity(lastOpenedProject.path);
                  showToast(`Continuando ${lastOpenedProject.displayName}...`);
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="summary-label">Continuar último projeto</div>
                  <div
                    className="summary-value"
                    style={{ fontSize: 14.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                  >
                    {lastOpenedProject.displayName}
                  </div>
                </div>
                <Sparkles size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              </div>
            )}
          </section>
        )}

        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              ref={searchRef}
              type="text"
              placeholder="Buscar por nome, descrição ou stack... (Ctrl+K)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-pills">
            <button
              className={`pill-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              Todos ({activeProjects.length})
            </button>
            <button
              className={`pill-btn ${filter === 'pinned' ? 'active' : ''}`}
              onClick={() => setFilter('pinned')}
            >
              <Star size={14} /> Favoritos ({pinnedCount})
            </button>
            <button
              className={`pill-btn ${filter === 'git' ? 'active' : ''}`}
              onClick={() => setFilter('git')}
            >
              <GitBranch size={14} /> Com Git ({gitCount})
            </button>
            {archivedCount > 0 && (
              <button
                className={`pill-btn ${filter === 'archived' ? 'active' : ''}`}
                onClick={() => setFilter('archived')}
              >
                <Archive size={14} /> Arquivados ({archivedCount})
              </button>
            )}

            <span className="toolbar-divider" />

            <button
              className={`pill-btn ${appSettings.viewMode === 'grid' ? 'active' : ''}`}
              title="Visualização em Cards"
              onClick={() => updateSettings({ viewMode: 'grid' })}
            >
              <LayoutGrid size={14} />
            </button>
            <button
              className={`pill-btn ${appSettings.viewMode === 'list' ? 'active' : ''}`}
              title="Visualização em Lista compacta"
              onClick={() => updateSettings({ viewMode: 'list' })}
            >
              <List size={14} />
            </button>

            {multiProjectGroups.length > 0 && (
              <>
                <select
                  value={effectiveGroupLayout}
                  title="Como exibir pastas com múltiplos projetos"
                  onChange={(e) =>
                    updateSettings({
                      groupLayout: e.target.value,
                      groupByFolder: e.target.value !== 'flat',
                    })
                  }
                  className="toolbar-select"
                >
                  <option value="block">Grupos: Blocos</option>
                  <option value="sections-bottom">Grupos: Embaixo</option>
                  <option value="sections-top">Grupos: Em cima</option>
                  <option value="flat">Grupos: Tudo junto</option>
                </select>

                <select
                  value={groupFilter}
                  title="Filtrar por pasta / grupo"
                  onChange={(e) => setGroupFilter(e.target.value)}
                  className={`toolbar-select ${groupFilter !== 'all' ? 'active' : ''}`}
                >
                  <option value="all">Todas as pastas</option>
                  {multiProjectGroups.map((g) => (
                    <option key={g} value={g}>
                      {((appSettings.groupMeta || {})[g]?.displayName) || g}
                    </option>
                  ))}
                </select>
              </>
            )}

            {appSettings.viewMode === 'grid' && (
              <div className="size-switcher" title="Tamanho dos cards do grid">
                {[
                  { id: 'compact', label: 'P' },
                  { id: 'medium', label: 'M' },
                  { id: 'large', label: 'G' },
                ].map((sz) => (
                  <button
                    key={sz.id}
                    className={`size-btn ${(appSettings.gridSize || 'medium') === sz.id ? 'active' : ''}`}
                    onClick={() => updateSettings({ gridSize: sz.id })}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
            )}

            <select
              value={appSettings.sortBy || 'recent'}
              title="Ordenar projetos"
              onChange={(e) => updateSettings({ sortBy: e.target.value })}
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: '7px 10px',
                fontSize: 12.5,
                color: 'var(--text-muted)',
                cursor: 'pointer',
              }}
            >
              <option value="recent">Recentes</option>
              <option value="alpha">A–Z</option>
              <option value="mostUsed">Mais usados</option>
              <option value="progress">Progresso (%)</option>
              <option value="manual">Manual (Arrastar)</option>
            </select>
          </div>
        </div>

        {groupFilter !== 'all' && (() => {
          const activeGroupItems = projects.filter((p) => !p.archived && p.groupName === groupFilter);
          const groupMeta = getGroupMeta(groupFilter, activeGroupItems);
          const groupPath = activeGroupItems[0]?.groupPath || '';
          const runningCount = activeGroupItems.filter((p) => runningMap[p.id]?.running).length;
          const hasIdleRunnable = activeGroupItems.some((p) => !runningMap[p.id]?.running && getDefaultStartCommand(p));

          return (
            <div className="group-breadcrumb-bar" style={{ '--card-color': groupMeta.color }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="pill-btn"
                  style={{ padding: '5px 10px', fontSize: 12 }}
                  onClick={() => setGroupFilter('all')}
                >
                  ← Todos
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13.5, fontWeight: 700 }}>
                  {groupMeta.icon && groupMeta.icon !== '📁' ? (
                    <span className="group-breadcrumb-icon"><ProjectIcon icon={groupMeta.icon} alt={groupMeta.displayName} /></span>
                  ) : (
                    <Folder size={15} style={{ color: groupMeta.color }} />
                  )}
                  <span>{groupMeta.displayName}</span>
                  <span className="group-count-pill">{activeGroupItems.length}</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="pill-btn"
                  style={{ padding: '5px 10px', fontSize: 12 }}
                  title="Personalizar bloco deste grupo"
                  onClick={() => openGroupCustomizer(groupFilter, activeGroupItems)}
                >
                  <Pencil size={12} /> Personalizar
                </button>
                {hasIdleRunnable && (
                  <button
                    type="button"
                    className="pill-btn"
                    style={{ padding: '5px 10px', fontSize: 12, color: '#34d399' }}
                    onClick={() => handleRunGroupProjects(groupFilter, activeGroupItems)}
                  >
                    <Play size={12} /> Subir grupo
                  </button>
                )}
                {runningCount > 0 && (
                  <button
                    type="button"
                    className="pill-btn"
                    style={{ padding: '5px 10px', fontSize: 12, color: '#fda4af' }}
                    onClick={() => handleStopGroupProjects(groupFilter, activeGroupItems)}
                  >
                    <Square size={11} /> Parar ({runningCount})
                  </button>
                )}
                {activeGroupItems.length > 1 && (
                  <button
                    type="button"
                    className="pill-btn"
                    style={{ padding: '5px 10px', fontSize: 12 }}
                    onClick={() => openRoutineDraftForProjects(activeGroupItems)}
                  >
                    <Workflow size={12} /> Criar Rotina
                  </button>
                )}
                <button
                  type="button"
                  className="pill-btn"
                  style={{ padding: '5px 10px', fontSize: 12 }}
                  onClick={() => openNewModalForGroup(groupFilter)}
                >
                  <FolderPlus size={12} /> + Projeto
                </button>
                {groupPath && (
                  <button
                    type="button"
                    className="icon-btn"
                    title="Abrir pasta no Explorador"
                    onClick={() => window.projectHub.openFolder(groupPath)}
                  >
                    <FolderOpen size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {filteredProjects.length === 0 ? (
          <div className="empty-state">
            <p>Nenhum projeto encontrado com os filtros atuais.</p>
          </div>
        ) : (
          <div className="groups-stack">
            {displaySections.map((section) => {
              const isCollapsed = Boolean(collapsedGroups[section.key]);
              const groupRunningCount = section.items.filter((p) => runningMap[p.id]?.running).length;
              const hasRunnableIdle = section.items.some((p) => !runningMap[p.id]?.running && getDefaultStartCommand(p));

              return (
                <div key={section.key} className={section.showHeader ? 'group-section' : ''}>
                  {section.showHeader && (
                    <div className="group-section-header">
                      <button
                        type="button"
                        className="group-section-title-btn"
                        title={isCollapsed ? 'Expandir seção' : 'Recolher seção'}
                        onClick={() => setCollapsedGroups((prev) => ({ ...prev, [section.key]: !prev[section.key] }))}
                      >
                        {isCollapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
                        {section.isGroup ? <Folder size={13} /> : <Layers size={13} />}
                        <span>{section.label}</span>
                        <span className="group-count-pill">{section.items.length}</span>
                        {groupRunningCount > 0 && (
                          <span className="group-running-pill">
                            <span className="running-dot" /> {groupRunningCount}
                          </span>
                        )}
                      </button>

                      {section.isGroup && (
                        <div className="group-section-actions">
                          {hasRunnableIdle && (
                            <button
                              type="button"
                              className="group-icon-btn run"
                              title={`Subir todos de "${section.label}"`}
                              onClick={() => handleRunGroupProjects(section.label, section.items)}
                            >
                              <Play size={12} />
                            </button>
                          )}
                          {groupRunningCount > 0 && (
                            <button
                              type="button"
                              className="group-icon-btn stop"
                              title={`Parar ${groupRunningCount} em execução de "${section.label}"`}
                              onClick={() => handleStopGroupProjects(section.label, section.items)}
                            >
                              <Square size={11} />
                            </button>
                          )}
                          {section.items.length > 1 && (
                            <button
                              type="button"
                              className="group-icon-btn"
                              title={`Criar Rotina sequencial para "${section.label}"`}
                              onClick={() => openRoutineDraftForProjects(section.items)}
                            >
                              <Workflow size={12} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="group-icon-btn"
                            title={`Personalizar visual de "${section.label}"`}
                            onClick={() => openGroupCustomizer(section.groupName || section.label, section.items)}
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            type="button"
                            className="group-icon-btn"
                            title={`Novo projeto ou clonar dentro de "${section.label}"`}
                            onClick={() => openNewModalForGroup(section.groupName || section.label)}
                          >
                            <FolderPlus size={12} />
                          </button>
                          {section.groupPath && (
                            <button
                              type="button"
                              className="group-icon-btn"
                              title={`Abrir pasta "${section.label}" no Explorador`}
                              onClick={() => window.projectHub.openFolder(section.groupPath)}
                            >
                              <FolderOpen size={12} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {!isCollapsed &&
                    (appSettings.viewMode === 'list' ? (
                      <section className="projects-list">
                        {section.items.map((entry) => {
              if (entry.__isGroupBlock) {
                const runningCount = entry.items.filter((p) => runningMap[p.id]?.running).length;
                const hasRunnable = entry.items.some((p) => !runningMap[p.id]?.running && getDefaultStartCommand(p));
                return (
                  <div key={entry.id} className="project-row-wrapper group-list-row" style={{ '--card-color': entry.color }}>
                    <div className="project-row">
                      <div className="project-row-left" onClick={() => setGroupFilter(entry.groupName)}>
                        <div className="project-row-icon group-block-icon">
                          {entry.icon && entry.icon !== '📁' ? (
                            <ProjectIcon icon={entry.icon} alt={entry.displayName} />
                          ) : (
                            <Folder size={20} />
                          )}
                        </div>
                        <div className="project-row-info">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <h3>{entry.displayName}</h3>
                            <span className="group-count-pill">{entry.items.length} projetos</span>
                            {runningCount > 0 && (
                              <span className="group-running-pill">
                                <span className="running-dot" /> {runningCount} rodando
                              </span>
                            )}
                          </div>
                          <div className="project-row-sub">
                            <span>{entry.description || entry.items.map((p) => p.displayName).join(' · ')}</span>
                          </div>
                        </div>
                      </div>
                      <div className="project-row-actions">
                        <button
                          className={`icon-btn ${entry.pinned ? 'pinned' : ''}`}
                          title={entry.pinned ? 'Desafixar grupo' : 'Fixar grupo nos favoritos'}
                          onClick={() => togglePinGroup(entry.groupName, entry.items)}
                        >
                          <Star size={14} fill={entry.pinned ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          className="icon-btn"
                          title="Personalizar bloco do grupo"
                          onClick={() => openGroupCustomizer(entry.groupName, entry.items)}
                        >
                          <Pencil size={14} />
                        </button>
                        {hasRunnable && (
                          <button
                            className="icon-btn"
                            title="Subir todos os projetos do grupo"
                            onClick={() => handleRunGroupProjects(entry.groupName, entry.items)}
                          >
                            <Play size={14} style={{ color: '#34d399' }} />
                          </button>
                        )}
                        {runningCount > 0 && (
                          <button
                            className="icon-btn"
                            title="Parar todos em execução"
                            onClick={() => handleStopGroupProjects(entry.groupName, entry.items)}
                          >
                            <Square size={13} style={{ color: '#fda4af' }} />
                          </button>
                        )}
                        <button
                          className="pill-btn"
                          style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => setGroupFilter(entry.groupName)}
                        >
                          Abrir grupo →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }
              const project = entry;
              const isExpanded = Boolean(expandedRows[project.id]);
              const tasks = project.tasks || [];
              const doneCount = tasks.filter((t) => t.done).length;
              const progressPct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

              return (
                <div
                  key={project.id}
                  className="project-row-wrapper"
                  style={{ '--card-color': project.color }}
                >
                  <div className="project-row">
                    <div className="project-row-left" onClick={() => openDetails(project, 'overview')}>
                      <div className="project-row-icon">
                        <ProjectIcon icon={project.icon} alt={project.displayName} />
                      </div>
                      <div className="project-row-info">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <h3>{project.displayName}</h3>
                          <span className={`status-badge status-${project.status}`}>
                            {STATUS_LABELS[project.status] || 'Ativo'}
                          </span>
                        </div>
                        <div className="project-row-sub">
                          <span>{project.groupName ? `${project.groupName} / ${project.folderName}` : project.folderName}</span>
                          <span>• {formatRelativeDate(project.mtimeMs)}</span>
                          {project.git?.isGit && (
                            <span>
                              • <GitBranch size={11} style={{ verticalAlign: 'middle' }} /> {project.git.branch}
                              {project.git.dirtyCount > 0 ? ` (${project.git.dirtyCount} alterados)` : ''}
                            </span>
                          )}
                          {tasks.length > 0 && <span>• {doneCount}/{tasks.length} tarefas</span>}
                        </div>
                      </div>
                    </div>

                    <div className="project-row-actions">
                      <button
                        className="icon-btn"
                        title={isExpanded ? 'Recolher detalhes' : 'Expandir detalhes'}
                        onClick={() =>
                          setExpandedRows((prev) => ({ ...prev, [project.id]: !prev[project.id] }))
                        }
                      >
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </button>
                      <button
                        className={`icon-btn ${project.pinned ? 'pinned' : ''}`}
                        onClick={() => handleTogglePin(project)}
                      >
                        <Star size={14} fill={project.pinned ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        className="icon-btn"
                        title="Configurar projeto"
                        onClick={() => {
                          setEditModalTab('visual');
                          setEditingProject({ ...project, tagsText: project.tags.join(', ') });
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                      {(() => {
                        const { primary, secondary } = getProjectEditorPair(project);
                        return (
                          <>
                            {primary && (
                              <button className="pill-btn" onClick={() => openProjectInEditor(project, primary)}>
                                <Sparkles size={13} /> {primary.name}
                              </button>
                            )}
                            {secondary && (
                              <button className="pill-btn" onClick={() => openProjectInEditor(project, secondary)}>
                                <Code2 size={13} /> {secondary.name}
                              </button>
                            )}
                          </>
                        );
                      })()}
                      <button className="pill-btn" onClick={() => window.projectHub.openTerminal(project.path)}>
                        <Terminal size={13} /> {appSettings.terminal === 'wt' ? 'WT' : appSettings.terminal === 'powershell' ? 'PS' : 'CMD'}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="project-row-expanded">
                      <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        {project.description || 'Sem descrição configurada.'}
                      </p>

                      <div className="card-meta-row">
                        {project.tags.map((tag) => (
                          <span key={tag} className="tag-badge">
                            {tag}
                          </span>
                        ))}
                        {project.git?.lastCommit && (
                          <span className="tag-badge">
                            Último commit: {project.git.lastCommit.hash} — {project.git.lastCommit.message} ({project.git.lastCommit.timeAgo})
                          </span>
                        )}
                      </div>

                      {tasks.length > 0 && (
                        <div className="card-progress" style={{ maxWidth: 360 }}>
                          <div className="card-progress-header">
                            <span>Progresso</span>
                            <span>{doneCount}/{tasks.length} ({progressPct}%)</span>
                          </div>
                          <div className="progress-track">
                            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
                          </div>
                        </div>
                      )}

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                        {project.links?.map((lk) => (
                          <button
                            key={lk.id}
                            className="link-pill"
                            onClick={() => window.projectHub.openUrl(lk.url)}
                          >
                            <ExternalLink size={11} /> {lk.label}
                          </button>
                        ))}
                        <button
                          className="pill-btn"
                          style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => openDetails(project, 'files')}
                        >
                          <FolderTree size={12} /> Explorar Arquivos
                        </button>
                        {project.runCommand && (
                          <button
                            className="pill-btn"
                            style={{ padding: '4px 10px', fontSize: 12 }}
                            onClick={() => window.projectHub.runProjectCommand(project.path, project.runCommand)}
                          >
                            <Play size={12} /> Rodar ({project.runCommand})
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        ) : (
          <section className={`projects-grid grid-${appSettings.gridSize || 'medium'}`}>
            {section.items.map((entry) => {
              if (entry.__isGroupBlock) {
                const runningCount = entry.items.filter((p) => runningMap[p.id]?.running).length;
                const hasRunnable = entry.items.some((p) => !runningMap[p.id]?.running && getDefaultStartCommand(p));
                const visibleChildren = entry.items.slice(0, 4);
                const hiddenCount = entry.items.length - visibleChildren.length;

                return (
                  <article
                    key={entry.id}
                    className={`project-card group-block-card ${entry.banner ? 'has-banner' : ''}`}
                    style={{ '--card-color': entry.color || 'var(--accent)' }}
                  >
                    {entry.banner ? (
                      <div className="card-banner" style={getBannerStyle(entry.banner)} />
                    ) : (
                      <>
                        <div className="card-accent-bar" />
                        <div className="card-glow" />
                      </>
                    )}
                    <div className="card-top">
                      <div
                        className="card-identity"
                        style={{ cursor: 'pointer' }}
                        onClick={() => setGroupFilter(entry.groupName)}
                        title={`Abrir grupo "${entry.displayName}"`}
                      >
                        <div className="card-icon group-block-icon">
                          {entry.icon && entry.icon !== '📁' ? (
                            <ProjectIcon icon={entry.icon} alt={entry.displayName} />
                          ) : (
                            <Folder size={20} />
                          )}
                        </div>
                        <div className="card-titles">
                          <h3 title={entry.displayName}>{entry.displayName}</h3>
                          <div className="card-folder-sub">
                            📁 {entry.groupName} • {entry.items.length} projetos {runningCount > 0 ? `• ${runningCount} rodando` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="group-card-top-actions">
                        <button
                          type="button"
                          className={`group-icon-btn ${entry.pinned ? 'pinned' : ''}`}
                          title={entry.pinned ? 'Desafixar grupo' : 'Fixar grupo nos favoritos'}
                          onClick={() => togglePinGroup(entry.groupName, entry.items)}
                        >
                          <Star size={12} fill={entry.pinned ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          className="group-icon-btn"
                          title="Personalizar bloco (banner, ícone, cor, nome)"
                          onClick={() => openGroupCustomizer(entry.groupName, entry.items)}
                        >
                          <Pencil size={12} />
                        </button>
                        {hasRunnable && (
                          <button
                            type="button"
                            className="group-icon-btn run"
                            title="Subir todos os projetos do grupo"
                            onClick={() => handleRunGroupProjects(entry.groupName, entry.items)}
                          >
                            <Play size={13} />
                          </button>
                        )}
                        {runningCount > 0 && (
                          <button
                            type="button"
                            className="group-icon-btn stop"
                            title="Parar todos em execução"
                            onClick={() => handleStopGroupProjects(entry.groupName, entry.items)}
                          >
                            <Square size={12} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="group-icon-btn"
                          title="Criar Rotina sequencial para este grupo"
                          onClick={() => openRoutineDraftForProjects(entry.items)}
                        >
                          <Workflow size={13} />
                        </button>
                        {entry.groupPath && (
                          <button
                            type="button"
                            className="group-icon-btn"
                            title="Abrir pasta no Explorador"
                            onClick={() => window.projectHub.openFolder(entry.groupPath)}
                          >
                            <FolderOpen size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    {entry.description && (
                      <p className="card-desc" style={{ marginBottom: 4 }}>
                        {entry.description}
                      </p>
                    )}

                    <div className="group-card-members">
                      {visibleChildren.map((child) => {
                        const isChildRunning = Boolean(runningMap[child.id]?.running);
                        const childCmd = getDefaultStartCommand(child);
                        return (
                          <div key={child.id} className="group-member-row">
                            <button
                              type="button"
                              className="group-member-main"
                              onClick={() => openDetails(child, 'overview')}
                              title={`Abrir detalhes de ${child.displayName}`}
                            >
                              <span className="group-member-dot" style={{ background: child.color || 'var(--accent)' }} />
                              <span className="group-member-name">{child.displayName}</span>
                              {child.git?.isGit && (
                                <span className="group-member-branch">
                                  <GitBranch size={10} /> {child.git.branch}
                                </span>
                              )}
                            </button>

                            <div className="group-member-actions">
                              {isChildRunning ? (
                                <button
                                  type="button"
                                  className="group-icon-btn stop"
                                  title={`Parar ${child.displayName}`}
                                  onClick={() => handleToggleServer(child)}
                                >
                                  <Square size={10} />
                                </button>
                              ) : childCmd ? (
                                <button
                                  type="button"
                                  className="group-icon-btn run"
                                  title={`Rodar ${childCmd}`}
                                  onClick={() => handleToggleServer(child)}
                                >
                                  <Play size={10} />
                                </button>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                      {hiddenCount > 0 && (
                        <div className="group-member-more">+ {hiddenCount} projeto(s) na pasta</div>
                      )}
                    </div>

                    <div className="card-footer" style={{ marginTop: 'auto', paddingTop: 10 }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ flex: 1, justifyContent: 'center', fontSize: 12 }}
                        onClick={() => setGroupFilter(entry.groupName)}
                      >
                        Ver {entry.items.length} projetos →
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ fontSize: 12 }}
                        title={`Novo projeto ou clonar dentro de "${entry.groupName}"`}
                        onClick={() => openNewModalForGroup(entry.groupName)}
                      >
                        <FolderPlus size={13} />
                      </button>
                    </div>
                  </article>
                );
              }
              const project = entry;
              const tasks = project.tasks || [];
              const doneCount = tasks.filter((t) => t.done).length;
              const progressPct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

              return (
                <article
                  key={project.id}
                  draggable={appSettings.sortBy === 'manual'}
                  onDragStart={() => setDraggedId(project.id)}
                  onDragOver={(e) => {
                    if (appSettings.sortBy !== 'manual') return;
                    e.preventDefault();
                    if (dragOverId !== project.id) setDragOverId(project.id);
                  }}
                  onDrop={() => handleDropReorder(project.id)}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  className={`project-card ${project.banner ? 'has-banner' : ''} ${
                    appSettings.sortBy === 'manual' ? 'draggable' : ''
                  } ${draggedId === project.id ? 'dragging' : ''} ${
                    dragOverId === project.id && draggedId !== project.id ? 'drag-over' : ''
                  } ${openCardMenuId === project.id || openScriptsMenuId === project.id ? 'menu-open' : ''}`}
                  style={{ '--card-color': project.color }}
                >
                  {project.banner ? (
                    <div className="card-banner" style={getBannerStyle(project.banner)} />
                  ) : (
                    <>
                      <div className="card-accent-bar" />
                      <div className="card-glow" />
                    </>
                  )}

                  <div className="card-top">
                    <div
                      className="card-identity"
                      style={{ cursor: 'pointer' }}
                      onClick={() => openDetails(project, 'overview')}
                      title="Abrir detalhes, checklist e README"
                    >
                      <div className="card-icon">
                        <ProjectIcon icon={project.icon} alt={project.displayName} />
                      </div>
                      <div className="card-titles">
                        <h3 title={project.displayName}>{project.displayName}</h3>
                        <div className="card-folder-sub">
                          {project.groupName ? `📁 ${project.groupName} / ${project.folderName}` : project.folderName} • {formatRelativeDate(project.mtimeMs)}
                        </div>
                      </div>
                    </div>

                    <div className="card-top-actions">
                      <button
                        className={`icon-btn ${project.pinned ? 'pinned' : ''}`}
                        title={project.pinned ? 'Desafixar' : 'Fixar nos favoritos'}
                        onClick={() => handleTogglePin(project)}
                      >
                        <Star size={15} fill={project.pinned ? 'currentColor' : 'none'} />
                      </button>
                      <div className="card-menu-wrap" onClick={(e) => e.stopPropagation()}>
                        <button
                          className="icon-btn"
                          title="Mais opções e atalhos rápidos"
                          onClick={() => {
                            setOpenScriptsMenuId(null);
                            setOpenCardMenuId((prev) => (prev === project.id ? null : project.id));
                          }}
                        >
                          <MoreVertical size={15} />
                        </button>
                        {openCardMenuId === project.id && (
                          <div className="card-menu-popover">
                            <button
                              type="button"
                              className="card-menu-item"
                              onClick={() => {
                                setOpenCardMenuId(null);
                                setEditModalTab('visual');
                                setEditingProject({
                                  ...project,
                                  tagsText: project.tags.join(', '),
                                });
                              }}
                            >
                              <Pencil size={13} /> Personalizar Visual &amp; Config
                            </button>

                            <div className="card-menu-divider" />
                            <div className="card-menu-section">Status Rápido</div>
                            <div className="card-menu-status-row">
                              {[
                                { id: 'active', label: 'Ativo' },
                                { id: 'paused', label: 'Pausado' },
                                { id: 'done', label: 'Concluído' },
                              ].map((st) => (
                                <button
                                  key={st.id}
                                  type="button"
                                  className={`card-menu-status-pill ${project.status === st.id ? 'active' : ''}`}
                                  onClick={async () => {
                                    setOpenCardMenuId(null);
                                    await window.projectHub.saveProjectMeta(project.id, { status: st.id });
                                    await loadAll();
                                    showToast(`${project.displayName}: ${st.label}`);
                                  }}
                                >
                                  {st.label}
                                </button>
                              ))}
                            </div>

                            <div className="card-menu-divider" />
                            <div className="card-menu-section">Ir direto para</div>
                            <button
                              type="button"
                              className="card-menu-item"
                              onClick={() => {
                                setOpenCardMenuId(null);
                                openDetails(project, 'overview');
                              }}
                            >
                              <CheckSquare size={13} /> Checklist &amp; Onde parei
                            </button>
                            <button
                              type="button"
                              className="card-menu-item"
                              onClick={() => {
                                setOpenCardMenuId(null);
                                openDetails(project, 'env');
                              }}
                            >
                              <KeyRound size={13} /> Variáveis (.env)
                            </button>
                            <button
                              type="button"
                              className="card-menu-item"
                              onClick={() => {
                                setOpenCardMenuId(null);
                                openDetails(project, 'console');
                              }}
                            >
                              <Terminal size={13} /> Console / Terminal
                            </button>
                            <button
                              type="button"
                              className="card-menu-item"
                              onClick={() => {
                                setOpenCardMenuId(null);
                                openDetails(project, 'git');
                              }}
                            >
                              <GitBranch size={13} /> Git &amp; GitHub
                            </button>

                            <div className="card-menu-divider" />
                            <button
                              type="button"
                              className="card-menu-item"
                              onClick={() => {
                                setOpenCardMenuId(null);
                                window.projectHub.openExplorer(project.path);
                              }}
                            >
                              <FolderOpen size={13} /> Abrir pasta no Explorer
                            </button>
                            <button
                              type="button"
                              className="card-menu-item"
                              onClick={() => {
                                setOpenCardMenuId(null);
                                setMovingProject({ project, targetGroup: project.groupName || '' });
                              }}
                            >
                              <FolderTree size={13} /> Mover para grupo...
                            </button>
                            <button
                              type="button"
                              className="card-menu-item"
                              onClick={async () => {
                                setOpenCardMenuId(null);
                                const link = `projecthub://open/${encodeURIComponent(project.id)}`;
                                await navigator.clipboard.writeText(link);
                                showToast(`Deep link copiado: ${link}`);
                              }}
                            >
                              <Link2 size={13} /> Copiar Deep Link
                            </button>
                            <button
                              type="button"
                              className="card-menu-item danger"
                              onClick={() => {
                                setOpenCardMenuId(null);
                                handleToggleArchive(project);
                              }}
                            >
                              {project.archived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
                              {project.archived ? 'Restaurar projeto' : 'Arquivar projeto'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="card-desc">
                    {project.description || 'Sem descrição — clique em ⋮ para personalizar este projeto.'}
                  </p>

                  <div className="card-meta-row">
                    <span className={`status-badge status-${project.status}`}>
                      {STATUS_LABELS[project.status] || 'Ativo'}
                    </span>
                    {project.needsNpmInstall && (
                      <button
                        type="button"
                        className="git-dirty"
                        style={{ border: 'none', cursor: 'pointer' }}
                        title="package.json detectado sem node_modules — clique para rodar npm install"
                        onClick={() => {
                          openDetails(project, 'console');
                          handleToggleServer(project, 'npm install');
                        }}
                      >
                        ⚡ npm install
                      </button>
                    )}
                    {project.needsPythonDeps && (
                      <button
                        type="button"
                        className="health-pill-warn"
                        title="Ambiente Python sem .venv — clique para criar .venv e instalar dependências"
                        onClick={() => {
                          openDetails(project, 'console');
                          const pyCmd = project.hasRequirementsTxt
                            ? 'python -m venv .venv && .venv\\Scripts\\pip install -r requirements.txt'
                            : 'python -m venv .venv';
                          handleToggleServer(project, pyCmd);
                        }}
                      >
                        <AlertTriangle size={11} /> .venv
                      </button>
                    )}
                    {project.envHealth?.hasExample && (!project.envHealth.hasEnv || project.envHealth.missingCount > 0) && (
                      <button
                        type="button"
                        className="health-pill-warn"
                        title={
                          project.envHealth.hasEnv
                            ? `Faltam ${project.envHealth.missingCount} variável(is) de ${project.envHealth.exampleFile} no seu .env — clique para completar`
                            : `${project.envHealth.exampleFile} detectado sem arquivo .env — clique para criar`
                        }
                        onClick={() => openDetails(project, 'env')}
                      >
                        <AlertTriangle size={11} />{' '}
                        {project.envHealth.hasEnv ? `.env (${project.envHealth.missingCount})` : '.env'}
                      </button>
                    )}
                    {project.envHealth?.envNotIgnored && (
                      <button
                        type="button"
                        className="health-pill-danger"
                        title=".env existe mas não está no .gitignore — clique para proteger"
                        onClick={() => openDetails(project, 'env')}
                      >
                        <AlertTriangle size={11} /> .env exposto
                      </button>
                    )}
                    {project.hasCompose && (
                      <button
                        type="button"
                        className="docker-pill"
                        title={`Docker Compose detectado (${project.composeFile}) — abrir controles Docker`}
                        onClick={() => openDetails(project, 'console')}
                      >
                        <Box size={11} /> Docker
                      </button>
                    )}
                    {runningMap[project.id]?.running && (
                      <span
                        className="running-badge"
                        style={{ cursor: 'pointer' }}
                        title="Ver logs do servidor"
                        onClick={() => openDetails(project, 'console')}
                      >
                        <span className="running-dot" /> Rodando
                      </span>
                    )}
                    {runningMap[project.id]?.detectedUrl && (
                      <button
                        className="localhost-pill"
                        title={`Abrir ${runningMap[project.id].detectedUrl}`}
                        onClick={() => window.projectHub.openUrl(runningMap[project.id].detectedUrl)}
                      >
                        <ExternalLink size={11} /> {extractPortLabel(runningMap[project.id].detectedUrl)}
                      </button>
                    )}
                    {project.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="tag-badge">
                        {tag}
                      </span>
                    ))}
                    {project.tags.length > 3 && (
                      <span className="tag-badge" title={project.tags.slice(3).join(', ')}>
                        +{project.tags.length - 3}
                      </span>
                    )}
                  </div>

                  {project.links?.length > 0 && (
                    <div className="links-row">
                      {project.links.map((lk) => (
                        <button
                          key={lk.id}
                          className="link-pill"
                          title={lk.url}
                          onClick={() => window.projectHub.openUrl(lk.url)}
                        >
                          <ExternalLink size={11} /> {lk.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {tasks.length > 0 && (
                    <div
                      className="card-progress"
                      style={{ cursor: 'pointer' }}
                      onClick={() => openDetails(project, 'overview')}
                      title="Ver checklist de tarefas"
                    >
                      <div className="card-progress-header">
                        <span>Progresso</span>
                        <span>
                          {doneCount}/{tasks.length} ({progressPct}%)
                        </span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${progressPct}%` }} />
                      </div>
                    </div>
                  )}

                  {project.git?.isGit && (
                    <div className="git-strip">
                      <div className="git-strip-main">
                        <div className="git-branch">
                          <GitBranch size={14} />
                          <span>{project.git.branch}</span>
                          {project.git.behind > 0 && (
                            <button
                              type="button"
                              className="localhost-pill"
                              style={{ padding: '1px 7px', fontSize: 10.5 }}
                              title={`${project.git.behind} commit(s) novos no origin — clique para dar git pull`}
                              onClick={async () => {
                                showToast(`Puxando novidades em ${project.displayName}...`);
                                const res = await window.projectHub.gitPull(project.path);
                                showToast(res.ok ? `Pull concluído em ${project.displayName}!` : res.output);
                                loadAll();
                              }}
                            >
                              ↓{project.git.behind}
                            </button>
                          )}
                          {project.git.ahead > 0 && (
                            <button
                              type="button"
                              className="git-sync-pill"
                              style={{ border: 'none', cursor: 'pointer' }}
                              title={`${project.git.ahead} commit(s) locais prontos para push — clique para enviar`}
                              onClick={async () => {
                                showToast(`Enviando commits de ${project.displayName}...`);
                                const res = await window.projectHub.gitPush(project.path);
                                showToast(res.ok ? `Push concluído em ${project.displayName}!` : res.output);
                                loadAll();
                              }}
                            >
                              ↑{project.git.ahead} enviar
                            </button>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                          {project.git.dirtyCount > 0 ? (
                            <span className="git-dirty">{project.git.dirtyCount} alterados</span>
                          ) : project.git.behind === 0 && project.git.ahead === 0 ? (
                            <span className="git-clean">Atualizado</span>
                          ) : null}

                          <div className="git-actions-mini">
                            {project.git.remoteUrl && (
                              <button
                                className="icon-btn"
                                title="Abrir repositório no GitHub"
                                onClick={() => window.projectHub.openUrl(project.git.remoteUrl)}
                              >
                                <ExternalLink size={13} />
                              </button>
                            )}
                            <button
                              className="icon-btn"
                              title="Git Pull rápido"
                              onClick={async () => {
                                const res = await window.projectHub.gitPull(project.path);
                                showToast(res.ok ? `Pull em ${project.displayName}: ${res.output}` : res.output);
                                loadAll();
                              }}
                            >
                              <ArrowDownToLine size={14} />
                            </button>
                            <button
                              className="icon-btn"
                              title="Abrir painel rápido de Git"
                              onClick={() => openDetails(project, 'git')}
                            >
                              <GitCommitHorizontal size={14} />
                            </button>
                          </div>
                        </div>
                      </div>

                      {ghHealthMap[project.id] && (() => {
                        const gh = ghHealthMap[project.id];
                        const hasAnyGhInfo = gh.ciStatus !== 'none' || gh.openPrs > 0 || gh.openIssues > 0;
                        if (!hasAnyGhInfo) return null;
                        return (
                          <div className="git-strip-gh">
                            {gh.ciStatus !== 'none' && (
                              <button
                                type="button"
                                className={`gh-ci-pill ${
                                  gh.ciStatus === 'success'
                                    ? 'gh-ci-success'
                                    : gh.ciStatus === 'failure'
                                    ? 'gh-ci-failure'
                                    : 'gh-ci-progress'
                                }`}
                                title={`GitHub Actions (${gh.ciName || 'Workflow'}): clique para ver os logs`}
                                onClick={() => window.projectHub.openUrl(gh.ciUrl)}
                              >
                                {gh.ciStatus === 'success'
                                  ? '✓ Actions: OK'
                                  : gh.ciStatus === 'failure'
                                  ? '✕ Actions: Falhou'
                                  : '● Actions: Rodando'}
                              </button>
                            )}
                            {gh.openPrs > 0 && (
                              <button
                                type="button"
                                className="gh-count-pill"
                                title={`${gh.openPrs} Pull Request(s) abertos no GitHub`}
                                onClick={() => window.projectHub.openUrl(`${gh.htmlUrl}/pulls`)}
                              >
                                {gh.openPrs} {gh.openPrs === 1 ? 'PR aberto' : 'PRs abertos'}
                              </button>
                            )}
                            {gh.openIssues > 0 && (
                              <button
                                type="button"
                                className="gh-count-pill"
                                title={`${gh.openIssues} Issue(s) abertas no GitHub`}
                                onClick={() => window.projectHub.openUrl(`${gh.htmlUrl}/issues`)}
                              >
                                {gh.openIssues} {gh.openIssues === 1 ? 'Issue' : 'Issues'}
                              </button>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  <div className="card-actions">
                    <div className="card-actions-editors">
                      {(() => {
                        const { primary, secondary } = getProjectEditorPair(project);
                        return (
                          <>
                            {primary && (
                              <button
                                className="action-btn primary"
                                onClick={() => openProjectInEditor(project, primary)}
                              >
                                <Sparkles size={13} /> {primary.name}
                              </button>
                            )}
                            {secondary && (
                              <button
                                className="action-btn"
                                onClick={() => openProjectInEditor(project, secondary)}
                              >
                                <Code2 size={13} /> {secondary.name}
                              </button>
                            )}
                          </>
                        );
                      })()}
                    </div>

                    <div className="card-actions-tools">
                      {project.npmScripts?.length > 0 && (
                        <div className="scripts-dropdown-wrap" onClick={(e) => e.stopPropagation()}>
                          <button
                            className={`tool-icon-btn ${openScriptsMenuId === project.id ? 'active-run' : ''}`}
                            title="Scripts do package.json (1 clique)"
                            onClick={() =>
                              setOpenScriptsMenuId((prev) => (prev === project.id ? null : project.id))
                            }
                          >
                            <Zap size={14} />
                          </button>
                          {openScriptsMenuId === project.id && (
                            <div className="scripts-popover">
                              <div className="scripts-popover-title">Scripts (package.json)</div>
                              {project.npmScripts.map((scObj) => {
                                const scName = typeof scObj === 'string' ? scObj : scObj.name;
                                const scCmd = typeof scObj === 'string' ? '' : scObj.command;
                                return (
                                  <button
                                    key={scName}
                                    type="button"
                                    className="scripts-popover-item"
                                    title={scCmd ? `npm run ${scName} (${scCmd})` : `npm run ${scName}`}
                                    onClick={() => {
                                      setOpenScriptsMenuId(null);
                                      openDetails(project, 'console');
                                      handleToggleServer(project, `npm run ${scName}`);
                                    }}
                                  >
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                                      <Play size={11} /> {scName}
                                    </span>
                                    {scCmd && <span className="scripts-popover-cmd">{scCmd}</span>}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                      <button
                        className="tool-icon-btn"
                        title={`Abrir ${appSettings.terminal === 'wt' ? 'Windows Terminal' : appSettings.terminal === 'powershell' ? 'PowerShell' : 'CMD'}`}
                        onClick={() => window.projectHub.openTerminal(project.path)}
                      >
                        <Terminal size={14} />
                      </button>
                      <button
                        className="tool-icon-btn"
                        title="Explorar arquivos do projeto"
                        onClick={() => openDetails(project, 'files')}
                      >
                        <FolderTree size={14} />
                      </button>
                      {(getDefaultStartCommand(project) || runningMap[project.id]?.running) && (
                        <button
                          className={`tool-icon-btn ${runningMap[project.id]?.running ? 'active-run' : ''}`}
                          title={
                            runningMap[project.id]?.running
                              ? 'Parar servidor em execução'
                              : `Iniciar: ${getDefaultStartCommand(project)}`
                          }
                          onClick={() => handleToggleServer(project)}
                        >
                          {runningMap[project.id]?.running ? <Square size={13} /> : <Play size={14} />}
                        </button>
                      )}
                      {project.hasCompose && (
                      <button
                        type="button"
                        className="docker-pill"
                        title={`Docker Compose detectado (${project.composeFile}) — abrir controles Docker`}
                        onClick={() => openDetails(project, 'console')}
                      >
                        <Box size={11} /> Docker
                      </button>
                    )}
                    {runningMap[project.id]?.running && (
                        <button
                          className="tool-icon-btn"
                          title="Reiniciar servidor"
                          onClick={() => handleRestartServer(project)}
                        >
                          <RotateCcw size={13} />
                        </button>
                      )}
                      {dayflowUser && (
                        <button
                          className={`tool-icon-btn ${
                            dayflowData.activeSession?.title === `Projeto: ${project.displayName}` ? 'active-focus' : ''
                          }`}
                          title={
                            dayflowData.activeSession?.title === `Projeto: ${project.displayName}`
                              ? 'Parar foco no Dayflow'
                              : 'Iniciar foco deste projeto no Dayflow'
                          }
                          onClick={async () => {
                            if (dayflowData.activeSession?.title === `Projeto: ${project.displayName}`) {
                              const res = await stopDayflowFocus(dayflowUser.uid);
                              if (res) showToast(`Foco salvo no Dayflow (${Math.max(1, Math.round(res.durationSeconds / 60))} min)!`);
                            } else {
                              await startDayflowFocus(dayflowUser.uid, project.displayName, dayflowCategory);
                              showToast(`Foco iniciado no Dayflow: ${project.displayName}`);
                            }
                          }}
                        >
                          <Timer size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ))}
                </div>
              );
            })}
          </div>
        )}
        </>
        )}
        </div>
      </main>

      {/* Modal: Novo Projeto / Clonar do GitHub */}
      {showNewModal && (
        <div className="modal-backdrop" onClick={() => setShowNewModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{newModalMode === 'clone' ? 'Clonar do GitHub' : 'Criar Novo Projeto'}</h2>
              <button className="icon-btn" onClick={() => setShowNewModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="tabs-bar">
              <button
                type="button"
                className={`tab-btn ${newModalMode === 'create' ? 'active' : ''}`}
                onClick={() => setNewModalMode('create')}
              >
                <FolderPlus size={14} /> Criar do Zero
              </button>
              <button
                type="button"
                className={`tab-btn ${newModalMode === 'clone' ? 'active' : ''}`}
                onClick={() => setNewModalMode('clone')}
              >
                <GitBranch size={14} /> Clonar do GitHub
              </button>
            </div>

            <form onSubmit={handleCreateProject}>
              {newModalMode === 'clone' ? (
                <>
                  {appSettings.githubToken && (
                    <div className="form-group">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label>Seus repositórios no GitHub ({ghRepos.length})</label>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '3px 8px', fontSize: 11 }}
                          onClick={loadGitHubReposList}
                          disabled={ghReposLoading}
                        >
                          {ghReposLoading ? 'Carregando...' : 'Recarregar lista'}
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Filtrar seus repositórios..."
                        value={ghRepoSearch}
                        onChange={(e) => setGhRepoSearch(e.target.value)}
                        style={{ marginBottom: 6 }}
                      />
                      <div className="checklist-list" style={{ maxHeight: 175 }}>
                        {ghReposLoading ? (
                          <div style={{ padding: 10, fontSize: 12, color: 'var(--text-dim)' }}>
                            Buscando repositórios da sua conta...
                          </div>
                        ) : (
                          ghRepos
                            .filter((r) => {
                              const q = ghRepoSearch.trim().toLowerCase();
                              if (!q) return true;
                              return (
                                r.name.toLowerCase().includes(q) ||
                                r.fullName.toLowerCase().includes(q) ||
                                r.description.toLowerCase().includes(q)
                              );
                            })
                            .map((repo) => {
                              const alreadyLocal = projects.some(
                                (p) =>
                                  p.folderName.toLowerCase() === repo.name.toLowerCase() ||
                                  (p.git?.remoteUrl && p.git.remoteUrl.toLowerCase() === repo.htmlUrl.toLowerCase())
                              );
                              const isSelected = cloneProj.repoUrl === repo.cloneUrl;
                              return (
                                <div
                                  key={repo.id}
                                  className="checklist-item"
                                  style={{
                                    cursor: 'pointer',
                                    borderColor: isSelected ? 'var(--accent)' : undefined,
                                    background: isSelected ? 'rgba(99, 102, 241, 0.16)' : undefined,
                                  }}
                                  onClick={() =>
                                    setCloneProj({
                                      ...cloneProj,
                                      repoUrl: repo.cloneUrl,
                                      folderName: repo.name,
                                    })
                                  }
                                >
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                                      <span>{repo.name}</span>
                                      {repo.isPrivate && (
                                        <span className="tag-badge" style={{ padding: '1px 5px', fontSize: 10 }}>
                                          Privado
                                        </span>
                                      )}
                                      {repo.language && (
                                        <span className="tag-badge" style={{ padding: '1px 5px', fontSize: 10 }}>
                                          {repo.language}
                                        </span>
                                      )}
                                    </div>
                                    {repo.description && (
                                      <div
                                        style={{
                                          fontSize: 11,
                                          color: 'var(--text-dim)',
                                          whiteSpace: 'nowrap',
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                        }}
                                      >
                                        {repo.description}
                                      </div>
                                    )}
                                  </div>
                                  {alreadyLocal ? (
                                    <span style={{ fontSize: 11, color: '#34d399', flexShrink: 0 }}>Já local</span>
                                  ) : (
                                    <span style={{ fontSize: 11, color: '#a5b4fc', flexShrink: 0 }}>
                                      {isSelected ? 'Selecionado' : 'Selecionar'}
                                    </span>
                                  )}
                                </div>
                              );
                            })
                        )}
                      </div>
                    </div>
                  )}

                  <div className="form-group">
                    <label>Link do repositório GitHub (.git ou URL)</label>
                    <input
                      type="text"
                      required
                      autoFocus
                      placeholder="https://github.com/usuario/repositorio.git"
                      value={cloneProj.repoUrl}
                      onChange={(e) => setCloneProj({ ...cloneProj, repoUrl: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label>Nome da pasta (opcional)</label>
                    <input
                      type="text"
                      placeholder="Deixe vazio para usar o nome do repositório"
                      value={cloneProj.folderName}
                      onChange={(e) => setCloneProj({ ...cloneProj, folderName: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label>Pasta / Grupo (opcional)</label>
                    <input
                      type="text"
                      list="existing-groups-datalist"
                      placeholder="Ex: meu-sistema (deixe vazio para colocar na raiz)"
                      value={cloneProj.groupName || ''}
                      onChange={(e) => setCloneProj({ ...cloneProj, groupName: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label>Abrir após clonar</label>
                    <select
                      value={cloneProj.openWith}
                      onChange={(e) => setCloneProj({ ...cloneProj, openWith: e.target.value })}
                    >
                      {editorsList.map((ed) => (
                        <option key={ed.id} value={ed.id}>
                          {ed.name} {ed.installed ? '✓' : '(não detectado)'}
                        </option>
                      ))}
                      <option value="none">Não abrir agora</option>
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label>Nome da pasta do projeto</label>
                    <input
                      type="text"
                      required
                      autoFocus
                      placeholder="Ex: meu-app-incrivel"
                      value={newProj.name}
                      onChange={(e) => setNewProj({ ...newProj, name: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label>Pasta / Grupo (opcional)</label>
                    <input
                      type="text"
                      list="existing-groups-datalist"
                      placeholder="Ex: meu-sistema (para agrupar front + back juntos)"
                      value={newProj.groupName || ''}
                      onChange={(e) => setNewProj({ ...newProj, groupName: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label>Template inicial</label>
                    <select
                      value={newProj.template}
                      onChange={(e) => setNewProj({ ...newProj, template: e.target.value })}
                    >
                      <optgroup label="Templates Padrão">
                        {PROJECT_TEMPLATES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </optgroup>
                      {customTemplates.length > 0 && (
                        <optgroup label="Meus Templates Salvos">
                          {customTemplates.map((name) => (
                            <option key={name} value={`custom:${name}`}>
                              ⭐ {name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Abrir após criar</label>
                    <select
                      value={newProj.openWith}
                      onChange={(e) => setNewProj({ ...newProj, openWith: e.target.value })}
                    >
                      {editorsList.map((ed) => (
                        <option key={ed.id} value={ed.id}>
                          {ed.name} {ed.installed ? '✓' : '(não detectado)'}
                        </option>
                      ))}
                      <option value="none">Não abrir agora</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ gap: 10 }}>
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={newProj.initGit}
                        onChange={(e) => setNewProj({ ...newProj, initGit: e.target.checked })}
                      />
                      Inicializar repositório Git (`git init`)
                    </label>
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={newProj.createReadme}
                        onChange={(e) => setNewProj({ ...newProj, createReadme: e.target.checked })}
                      />
                      Criar arquivo README.md inicial
                    </label>
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={newProj.publishGitHub}
                        onChange={(e) =>
                          setNewProj({ ...newProj, publishGitHub: e.target.checked, initGit: e.target.checked ? true : newProj.initGit })
                        }
                      />
                      Já criar repositório no GitHub e fazer push inicial
                    </label>
                    {newProj.publishGitHub && (
                      <label className="checkbox-row" style={{ paddingLeft: 24 }}>
                        <input
                          type="checkbox"
                          checked={newProj.isPrivate}
                          onChange={(e) => setNewProj({ ...newProj, isPrivate: e.target.checked })}
                        />
                        Repositório privado
                      </label>
                    )}
                  </div>
                </>
              )}

              <div className="modal-footer">
                <datalist id="existing-groups-datalist">
                  {existingGroups.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
                <button type="button" className="btn-secondary" onClick={() => setShowNewModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={creatingProj}>
                  {creatingProj
                    ? 'Processando...'
                    : newModalMode === 'clone'
                    ? 'Clonar Projeto'
                    : 'Criar Projeto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Configurações Organizadas */}
      {showSettingsModal && (
        <div className="modal-backdrop" onClick={() => setShowSettingsModal(false)}>
          <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <Settings size={20} style={{ color: 'var(--accent)' }} />
                <h2>Configurações do Solario</h2>
              </div>
              <button className="icon-btn" onClick={() => setShowSettingsModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="settings-layout">
              <nav className="settings-nav">
                <button
                  type="button"
                  className={`settings-nav-btn ${settingsTab === 'general' ? 'active' : ''}`}
                  onClick={() => setSettingsTab('general')}
                >
                  <FolderCog size={15} /> Geral & Terminal
                </button>
                <button
                  type="button"
                  className={`settings-nav-btn ${settingsTab === 'appearance' ? 'active' : ''}`}
                  onClick={() => setSettingsTab('appearance')}
                >
                  <Palette size={15} /> Aparência
                </button>
                <button
                  type="button"
                  className={`settings-nav-btn ${settingsTab === 'storage' ? 'active' : ''}`}
                  onClick={() => setSettingsTab('storage')}
                >
                  <Database size={15} /> Dados & IA
                </button>
                <button
                  type="button"
                  className={`settings-nav-btn ${settingsTab === 'github' ? 'active' : ''}`}
                  onClick={() => setSettingsTab('github')}
                >
                  <GitBranch size={15} /> Git & GitHub
                </button>
                <button
                  type="button"
                  className={`settings-nav-btn ${settingsTab === 'dayflow' ? 'active' : ''}`}
                  onClick={() => setSettingsTab('dayflow')}
                >
                  <Timer size={15} /> Dayflow
                </button>
              </nav>

              <div className="settings-panel">
                {settingsTab === 'general' && (
                  <>
                    <div className="setting-card">
                      <h3>Pasta Raiz de Projetos</h3>
                      <p className="setting-hint">
                        O Solario escaneia automaticamente todas as subpastas dentro deste diretório e monitora alterações em tempo real.
                      </p>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
                        <input
                          type="text"
                          readOnly
                          value={rootDir}
                          style={{
                            flex: 1,
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border)',
                            borderRadius: 9,
                            padding: '8px 11px',
                            fontSize: 12.5,
                            color: 'var(--text-muted)',
                          }}
                        />
                        <button type="button" className="btn-secondary" onClick={handleChangeRoot}>
                          Alterar Pasta
                        </button>
                      </div>
                    </div>

                    <div className="setting-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3>IDEs & Editores Padrão</h3>
                        <span style={{ fontSize: 11.5, color: '#34d399' }}>
                          {editorsList.filter((e) => e.installed).length} detectada(s) neste PC
                        </span>
                      </div>
                      <p className="setting-hint">
                        Escolha as 2 IDEs padrão que aparecem nos cards (você também pode trocar individualmente em cada projeto no ícone de lápis).
                      </p>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 4 }}>
                        <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                          Editor Principal (Botão 1)
                          <select
                            value={appSettings.primaryEditor || 'antigravity'}
                            onChange={(e) => updateSettings({ primaryEditor: e.target.value })}
                            style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 9, padding: '8px 10px', fontSize: 12.5 }}
                          >
                            {editorsList.map((ed) => (
                              <option key={ed.id} value={ed.id}>
                                {ed.name} {ed.installed ? '✓ Instalado' : ''}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                          Editor Secundário (Botão 2)
                          <select
                            value={appSettings.secondaryEditor ?? 'vscode'}
                            onChange={(e) => updateSettings({ secondaryEditor: e.target.value })}
                            style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 9, padding: '8px 10px', fontSize: 12.5 }}
                          >
                            <option value="none">Nenhum (só 1 botão)</option>
                            {editorsList.map((ed) => (
                              <option key={ed.id} value={ed.id}>
                                {ed.name} {ed.installed ? '✓ Instalado' : ''}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          onClick={async () => {
                            const picked = await window.projectHub.pickCustomEditorExe();
                            if (!picked) return;
                            const nextCustom = [...(appSettings.customEditors || []), picked];
                            await updateSettings({ customEditors: nextCustom });
                            const refreshed = await window.projectHub.detectEditors(true);
                            setEditorsList(refreshed || []);
                            showToast(`IDE "${picked.name}" adicionada!`);
                          }}
                        >
                          + Adicionar outra IDE (.exe)
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          onClick={async () => {
                            const refreshed = await window.projectHub.detectEditors(true);
                            setEditorsList(refreshed || []);
                            showToast(`${(refreshed || []).filter((e) => e.installed).length} IDEs detectadas!`);
                          }}
                        >
                          Redetectar IDEs
                        </button>
                      </div>
                    </div>

                    <div className="setting-card">
                      <h3>Terminal Padrão</h3>
                      <p className="setting-hint">
                        Escolha qual terminal será aberto ao clicar no botão de terminal nos cards e na lista.
                      </p>
                      <select
                        value={appSettings.terminal || 'cmd'}
                        onChange={(e) => updateSettings({ terminal: e.target.value })}
                        style={{
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                          borderRadius: 9,
                          padding: '9px 12px',
                          fontSize: 13,
                        }}
                      >
                        <option value="cmd">Prompt de Comando (CMD)</option>
                        <option value="powershell">PowerShell</option>
                        <option value="wt">Windows Terminal (wt)</option>
                      </select>
                    </div>

                    <div className="setting-card">
                      <h3>Widget de Desktop, Bandeja & Atalho Global</h3>
                      <p className="setting-hint">
                        Controle como o Solario funciona em segundo plano no Windows.
                      </p>
                      <label className="checkbox-row" style={{ marginTop: 4 }}>
                        <input
                          type="checkbox"
                          checked={Boolean(appSettings.minimizeToTray)}
                          onChange={(e) => updateSettings({ minimizeToTray: e.target.checked })}
                        />
                        Minimizar para a bandeja (System Tray) ao fechar a janela
                      </label>
                      <label className="checkbox-row">
                        <input
                          type="checkbox"
                          checked={appSettings.globalShortcutEnabled !== false}
                          onChange={(e) => updateSettings({ globalShortcutEnabled: e.target.checked })}
                        />
                        Atalho global <code>Alt+Space</code> para abrir a Busca Rápida de qualquer tela
                      </label>
                      <label className="checkbox-row">
                        <input
                          type="checkbox"
                          checked={Boolean(appSettings.widgetAlwaysOnTop)}
                          onChange={(e) => updateSettings({ widgetAlwaysOnTop: e.target.checked })}
                        />
                        Manter o Mini-Widget sempre acima das outras janelas
                      </label>
                      <label className="checkbox-row">
                        <input
                          type="checkbox"
                          checked={Boolean(appSettings.autoLaunch)}
                          onChange={async (e) => {
                            const res = await window.projectHub.setAutoLaunch(e.target.checked);
                            setAppSettings((prev) => ({ ...prev, autoLaunch: res.autoLaunch }));
                            showToast(res.autoLaunch ? 'Solario vai iniciar com o Windows!' : 'Inicialização automática desativada.');
                          }}
                        />
                        Iniciar Solario automaticamente com o Windows
                      </label>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={async () => {
                            const res = await window.projectHub.createDesktopShortcut();
                            showToast(res.ok ? 'Atalho criado na Área de Trabalho!' : `Erro: ${res.error}`);
                          }}
                        >
                          Criar Atalho na Área de Trabalho
                        </button>
                      </div>
                    </div>

                    <div className="setting-card">
                      <h3>Backup & Migração (Para seus 2 PCs)</h3>
                      <p className="setting-hint">
                        Exporte suas configurações, temas, snippets e metadados centralizados em um arquivo JSON (sem incluir seu GitHub Token por segurança).
                      </p>
                      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={async () => {
                            const res = await window.projectHub.exportConfig();
                            if (res.ok) showToast('Backup exportado com sucesso!');
                          }}
                        >
                          Exportar JSON
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={async () => {
                            const res = await window.projectHub.importConfig();
                            if (res.ok) {
                              await loadAll();
                              showToast('Backup importado com sucesso!');
                            } else if (res.error) {
                              showToast(`Erro ao importar: ${res.error}`);
                            }
                          }}
                        >
                          Importar JSON
                        </button>
                      </div>
                    </div>

                    <div className="setting-card">
                      <h3>Versão & Atualizações (GitHub Releases)</h3>
                      <p className="setting-hint">
                        Versão instalada: <strong>v{appVersion}</strong>. O app verifica automaticamente apenas <strong>GitHub Releases</strong> oficiais (commits de teste na main não disparam alertas).
                      </p>
                      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={checkingUpdate}
                          onClick={async () => {
                            setCheckingUpdate(true);
                            const res = await window.projectHub.checkForUpdates();
                            setCheckingUpdate(false);
                            if (!res.ok) {
                              showToast(`Erro ao verificar: ${res.error}`);
                            } else if (res.hasUpdate) {
                              setUpdateInfo(res);
                              showToast(`Nova versão v${res.latestVersion} disponível!`);
                            } else {
                              showToast(res.message || `Você já está na versão mais recente (v${appVersion}).`);
                            }
                          }}
                        >
                          {checkingUpdate ? 'Verificando...' : 'Verificar Atualizações'}
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() =>
                            window.projectHub.openUrl('https://github.com/LeandroBarbos-dev/ProjectHub/releases')
                          }
                        >
                          Ver Releases no GitHub
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {settingsTab === 'appearance' && (
                  <>
                    <div className="setting-card">
                      <h3>Paleta de Cores &amp; Temas</h3>
                      <p className="setting-hint">
                        Escolha um tema pronto ou monte o seu próprio tema personalizado abaixo.
                      </p>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
                        {APP_THEMES.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            className={`pill-btn ${appSettings.theme === t.id ? 'active' : ''}`}
                            style={{ justifyContent: 'flex-start' }}
                            onClick={() => updateSettings({ theme: t.id })}
                          >
                            <span
                              style={{
                                width: 14,
                                height: 14,
                                borderRadius: '50%',
                                background: t.color,
                                border: '1px solid rgba(148,163,184,0.4)',
                                flexShrink: 0,
                              }}
                            />
                            {t.label}
                          </button>
                        ))}
                      </div>

                      {appSettings.theme === 'custom' && (
                        <div
                          style={{
                            marginTop: 12,
                            padding: 12,
                            borderRadius: 10,
                            border: '1px solid var(--border)',
                            background: 'rgba(128, 128, 128, 0.06)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 10,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <strong style={{ fontSize: 12.5 }}>Criador de Tema Personalizado</strong>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '4px 9px', fontSize: 11.5 }}
                              onClick={() => updateSettings({ customTheme: DEFAULT_CUSTOM_THEME })}
                            >
                              Resetar
                            </button>
                          </div>

                          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Contraste do texto:</span>
                            {[
                              { id: 'dark', label: 'Base Escura' },
                              { id: 'light', label: 'Base Clara' },
                            ].map((b) => (
                              <button
                                key={b.id}
                                type="button"
                                className={`pill-btn ${(ct.base || 'dark') === b.id ? 'active' : ''}`}
                                style={{ padding: '4px 10px', fontSize: 11.5 }}
                                onClick={() =>
                                  updateSettings({
                                    customTheme: {
                                      ...ct,
                                      base: b.id,
                                      bg: b.id === 'light' ? '#f4f6fb' : '#0d1117',
                                      card: b.id === 'light' ? '#ffffff' : '#161b22',
                                    },
                                  })
                                }
                              >
                                {b.label}
                              </button>
                            ))}
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                            {[
                              { key: 'bg', label: 'Fundo' },
                              { key: 'card', label: 'Cards' },
                              { key: 'accent', label: 'Destaque' },
                            ].map((field) => (
                              <label
                                key={field.key}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  fontSize: 12,
                                  padding: '6px 9px',
                                  borderRadius: 8,
                                  border: '1px solid var(--border)',
                                  background: 'var(--bg-input)',
                                  cursor: 'pointer',
                                }}
                              >
                                <input
                                  type="color"
                                  value={ct[field.key] || DEFAULT_CUSTOM_THEME[field.key]}
                                  onChange={(e) =>
                                    updateSettings({
                                      customTheme: { ...ct, [field.key]: e.target.value },
                                    })
                                  }
                                  style={{ width: 26, height: 24, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
                                />
                                <div>
                                  <div style={{ fontWeight: 600 }}>{field.label}</div>
                                  <div style={{ fontSize: 10.5, color: 'var(--text-dim)', fontFamily: 'Consolas, monospace' }}>
                                    {ct[field.key] || DEFAULT_CUSTOM_THEME[field.key]}
                                  </div>
                                </div>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="setting-card">
                      <h3>Cor de Destaque Global &amp; Fonte</h3>
                      <p className="setting-hint">
                        Sobrescreva a cor de destaque em qualquer tema e escolha a tipografia do aplicativo.
                      </p>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 }}>
                        <div className="swatch-row">
                          {COLOR_SWATCHES.map((c) => (
                            <button
                              type="button"
                              key={c}
                              className={`swatch-btn ${appSettings.accentColor === c ? 'selected' : ''}`}
                              style={{ background: c, width: 22, height: 22 }}
                              onClick={() => updateSettings({ accentColor: c })}
                            />
                          ))}
                          <label
                            title="Escolher qualquer cor personalizada"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '2px 7px',
                              borderRadius: 999,
                              border: '1px solid var(--border)',
                              background: 'var(--bg-input)',
                              fontSize: 11,
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="color"
                              value={appSettings.accentColor || '#6366f1'}
                              onChange={(e) => updateSettings({ accentColor: e.target.value })}
                              style={{ width: 18, height: 18, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
                            />
                            Livre
                          </label>
                          {appSettings.accentColor && (
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '4px 8px', fontSize: 11 }}
                              onClick={() => updateSettings({ accentColor: '' })}
                            >
                              Padrão
                            </button>
                          )}
                        </div>
                        <select
                          value={appSettings.fontPreset || 'system'}
                          onChange={(e) => updateSettings({ fontPreset: e.target.value })}
                          style={{
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border)',
                            borderRadius: 8,
                            padding: '6px 10px',
                            fontSize: 12.5,
                          }}
                        >
                          <option value="system">Fonte: Sistema (Segoe UI)</option>
                          <option value="modern">Fonte: Moderna (Sans)</option>
                          <option value="mono">Fonte: Dev (Monospace)</option>
                        </select>
                      </div>
                      <label className="checkbox-row" style={{ marginTop: 8 }}>
                        <input
                          type="checkbox"
                          checked={appSettings.showSummary !== false}
                          onChange={(e) => updateSettings({ showSummary: e.target.checked })}
                        />
                        Mostrar Painel de Resumo no topo
                      </label>
                    </div>

                    <div className="setting-card">
                      <h3>Fundo Transparente (Ver Área de Trabalho / Rainmeter atrás)</h3>
                      <p className="setting-hint">
                        Deixa o fundo do Solario transparente (funciona no Windows 10 e 11!), mostrando seu wallpaper animado e Rainmeter atrás dos cards.
                      </p>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                        {[
                          { id: 'none', label: 'Sólido (Padrão)' },
                          { id: 'glass', label: 'Transparente (Ver Área de Trabalho)' },
                        ].map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            className={`pill-btn ${
                              (m.id === 'none' ? (appSettings.bgMaterial || 'none') === 'none' : (appSettings.bgMaterial || 'none') !== 'none')
                                ? 'active'
                                : ''
                            }`}
                            onClick={() => updateSettings({ bgMaterial: m.id, ...(m.id !== 'none' ? { wallpaper: '' } : {}) })}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                      {(appSettings.bgMaterial || 'none') !== 'none' && (
                        <div style={{ marginTop: 8 }}>
                          <label style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            Opacidade do fundo: {appSettings.glassOpacity ?? 45}% (0% = totalmente transparente)
                            <input
                              type="range"
                              min={0}
                              max={90}
                              value={appSettings.glassOpacity ?? 45}
                              onChange={(e) => updateSettings({ glassOpacity: Number(e.target.value) })}
                              style={{ width: '100%' }}
                            />
                          </label>
                          <div style={{ marginTop: 6 }}>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '5px 10px', fontSize: 12 }}
                              onClick={() => window.projectHub.showDesktopBehind()}
                            >
                              Mostrar Área de Trabalho atrás (minimizar outros apps)
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="setting-card">
                      <h3>Plano de Fundo (Imagem ou Vídeo sem áudio)</h3>
                      <p className="setting-hint">
                        Escolha uma imagem (PNG, JPG, GIF) ou vídeo (MP4, WebM, MOV — reproduzido em loop sem áudio) e ajuste o desfoque e a opacidade.
                      </p>
                      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                          onClick={async () => {
                            const url = await window.projectHub.pickWallpaper();
                            if (url) {
                              const prev = (appSettings.recentWallpapers || []).filter((u) => u !== url);
                              updateSettings({
                                wallpaper: url,
                                bgMaterial: 'none',
                                recentWallpapers: [url, ...prev].slice(0, 3),
                              });
                            }
                          }}
                        >
                          <ImageIcon size={14} /> Escolher imagem / vídeo
                        </button>
                        {appSettings.wallpaper && (
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => updateSettings({ wallpaper: '' })}
                          >
                            Remover wallpaper
                          </button>
                        )}
                      </div>
                      {(appSettings.recentWallpapers || []).length > 0 && (
                        <div style={{ marginTop: 10 }}>
                          <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginBottom: 6 }}>
                            Últimos 3 fundos usados (clique para aplicar):
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            {appSettings.recentWallpapers.slice(0, 3).map((wUrl) => (
                              <button
                                key={wUrl}
                                type="button"
                                title="Aplicar este fundo"
                                onClick={() => updateSettings({ wallpaper: wUrl, bgMaterial: 'none' })}
                                style={{
                                  position: 'relative',
                                  width: 84,
                                  height: 48,
                                  borderRadius: 8,
                                  overflow: 'hidden',
                                  padding: 0,
                                  backgroundImage: isVideoUrl(wUrl) ? undefined : `url("${wUrl}")`,
                                  backgroundSize: 'cover',
                                  backgroundPosition: 'center',
                                  backgroundColor: '#090c11',
                                  border:
                                    appSettings.wallpaper === wUrl
                                      ? '2px solid var(--accent)'
                                      : '1px solid var(--border-strong)',
                                  cursor: 'pointer',
                                }}
                              >
                                {isVideoUrl(wUrl) && (
                                  <>
                                    <video
                                      src={wUrl}
                                      muted
                                      style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
                                    />
                                    <span
                                      style={{
                                        position: 'absolute',
                                        bottom: 2,
                                        right: 4,
                                        fontSize: 10,
                                        background: 'rgba(0,0,0,0.7)',
                                        padding: '0 4px',
                                        borderRadius: 4,
                                      }}
                                    >
                                      🎬
                                    </span>
                                  </>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {appSettings.wallpaper && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 8 }}>
                          <label style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            Desfoque: {appSettings.wallpaperBlur ?? 8}px
                            <input
                              type="range"
                              min={0}
                              max={24}
                              value={appSettings.wallpaperBlur ?? 8}
                              onChange={(e) => updateSettings({ wallpaperBlur: Number(e.target.value) })}
                              style={{ width: '100%' }}
                            />
                          </label>
                          <label style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            Opacidade: {appSettings.wallpaperOpacity ?? 72}%
                            <input
                              type="range"
                              min={20}
                              max={95}
                              value={appSettings.wallpaperOpacity ?? 72}
                              onChange={(e) => updateSettings({ wallpaperOpacity: Number(e.target.value) })}
                              style={{ width: '100%' }}
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    <div className="setting-card">
                      <h3>Visualização e Tamanho do Grid</h3>
                      <p className="setting-hint">
                        Defina se prefere ver seus projetos em Cards (P, M ou G) ou em Lista compacta expansível.
                      </p>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                        <button
                          type="button"
                          className={`pill-btn ${appSettings.viewMode === 'grid' ? 'active' : ''}`}
                          onClick={() => updateSettings({ viewMode: 'grid' })}
                        >
                          <LayoutGrid size={14} /> Cards (Grid)
                        </button>
                        <button
                          type="button"
                          className={`pill-btn ${appSettings.viewMode === 'list' ? 'active' : ''}`}
                          onClick={() => updateSettings({ viewMode: 'list' })}
                        >
                          <List size={14} /> Lista Compacta
                        </button>
                        <div className="size-switcher">
                          {[
                            { id: 'compact', label: 'P' },
                            { id: 'medium', label: 'M' },
                            { id: 'large', label: 'G' },
                          ].map((sz) => (
                            <button
                              type="button"
                              key={sz.id}
                              className={`size-btn ${(appSettings.gridSize || 'medium') === sz.id ? 'active' : ''}`}
                              onClick={() => updateSettings({ gridSize: sz.id })}
                            >
                              {sz.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <label className="checkbox-row" style={{ marginTop: 8 }}>
                        <input
                          type="checkbox"
                          checked={Boolean(appSettings.fullWidth)}
                          onChange={(e) => updateSettings({ fullWidth: e.target.checked })}
                        />
                        Usar largura total da janela (encostar nas bordas sem margem lateral)
                      </label>
                    </div>
                  </>
                )}

                {settingsTab === 'storage' && (
                  <div className="setting-card">
                    <h3>Onde salvar dados dos projetos (Padrão)</h3>
                    <p className="setting-hint">
                      Escolha o comportamento padrão ao salvar identidade, tarefas, links e comandos. Você ainda pode sobrescrever isso individualmente em cada projeto (ícone de lápis).
                    </p>
                    <select
                      value={appSettings.defaultStorage || 'central'}
                      onChange={(e) => updateSettings({ defaultStorage: e.target.value })}
                      style={{
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border)',
                        borderRadius: 9,
                        padding: '9px 12px',
                        fontSize: 13,
                        marginTop: 4,
                      }}
                    >
                      <option value="central">Centralizado no AppData (não cria arquivos nos projetos)</option>
                      <option value="local">Dentro de cada projeto (.projecthub/project.json + AI_GUIDE.md)</option>
                    </select>
                    <p className="setting-hint" style={{ marginTop: 6 }}>
                      <strong>Modo local (`.projecthub/`):</strong> cria um JSON estruturado, um guia <code>AI_GUIDE.md</code> e o script <code>handoff.cjs</code> dentro do projeto para que IAs (Antigravity, Copilot, Cursor) consigam ler/concluir tarefas e registrar onde pararam.
                    </p>

                    <div className="form-group" style={{ marginTop: 12, marginBottom: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <label style={{ margin: 0 }}>Instruções personalizadas do Guia &amp; Script da IA (<code>AI_GUIDE.md</code>)</label>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '3px 9px', fontSize: 11.5 }}
                          onClick={() =>
                            updateSettings({
                              aiHandoffInstructions:
                                'Responda em português, seja objetivo no resumo do que foi implementado, liste 2 a 4 próximos passos práticos e registre se os testes/builds passaram.',
                            })
                          }
                        >
                          Restaurar padrão
                        </button>
                      </div>
                      <textarea
                        rows={3}
                        placeholder="Ex: Sempre responda em pt-BR, cite os arquivos alterados e os testes executados..."
                        value={appSettings.aiHandoffInstructions || ''}
                        onChange={(e) => updateSettings({ aiHandoffInstructions: e.target.value })}
                        style={{
                          width: '100%',
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                          borderRadius: 9,
                          padding: '9px 12px',
                          fontSize: 12.5,
                          color: 'var(--text)',
                          resize: 'vertical',
                        }}
                      />
                      <p className="setting-hint" style={{ marginTop: 4 }}>
                        Essas instruções vão direto para o <code>.projecthub/AI_GUIDE.md</code> e para o botão <strong>Copiar Prompt IA</strong>. Nos detalhes do projeto, clique em <strong>Atualizar Kit IA</strong> para aplicar em projetos antigos.
                      </p>
                    </div>
                  </div>
                )}

                {settingsTab === 'github' && (
                  <>
                  <div className="setting-card">
                    <h3>Padrão Automático de Mensagem de Commit</h3>
                    <p className="setting-hint">
                      Usado ao clicar em <strong>Gerar</strong> ou quando você faz commit sem digitar mensagem. Variáveis: <code>{'{project}'}</code>, <code>{'{branch}'}</code>, <code>{'{date}'}</code>, <code>{'{time}'}</code>, <code>{'{files}'}</code>, <code>{'{version}'}</code>.
                    </p>
                    <input
                      type="text"
                      value={appSettings.commitTemplate || COMMIT_PRESETS[0]}
                      onChange={(e) => updateSettings({ commitTemplate: e.target.value })}
                      style={{
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border)',
                        borderRadius: 9,
                        padding: '9px 12px',
                        fontSize: 12.5,
                        marginTop: 4,
                      }}
                    />
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                      {COMMIT_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          className="script-pill"
                          style={{ fontSize: 11 }}
                          onClick={() => updateSettings({ commitTemplate: preset })}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="setting-card">
                    <h3>Integração com GitHub (Automação em 1 Clique)</h3>
                    <p className="setting-hint">
                      Conecte um Personal Access Token (escopo <code>repo</code>) para criar repositórios no GitHub direto pelo Solario sem precisar abrir o site. O token fica salvo apenas localmente neste PC.
                    </p>
                    {appSettings.githubUser ? (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 12px',
                          borderRadius: 9,
                          background: 'rgba(16, 185, 129, 0.12)',
                          border: '1px solid rgba(16, 185, 129, 0.35)',
                          fontSize: 13,
                        }}
                      >
                        <span style={{ color: '#34d399', fontWeight: 600 }}>
                          Conectado como @{appSettings.githubUser}
                        </span>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          onClick={() => updateSettings({ githubToken: '', githubUser: '' })}
                        >
                          Desconectar
                        </button>
                      </div>
                    ) : (
                      <p className="setting-hint" style={{ color: '#fbbf24' }}>
                        Status: Não conectado
                      </p>
                    )}

                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <input
                        type="password"
                        style={{
                          flex: 1,
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                          borderRadius: 9,
                          padding: '9px 12px',
                          fontSize: 13,
                        }}
                        placeholder={appSettings.githubToken ? 'Cole um novo token para substituir...' : 'Cole seu token ghp_...'}
                        value={ghTokenInput}
                        onChange={(e) => setGhTokenInput(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={async () => {
                          const res = await window.projectHub.verifyGitHubToken(ghTokenInput);
                          if (!res.ok) {
                            showToast(res.error || 'Token inválido');
                          } else {
                            setGhTokenInput('');
                            await loadAll();
                            showToast(`GitHub conectado como @${res.login}!`);
                          }
                        }}
                      >
                        Conectar
                      </button>
                    </div>

                    <div style={{ marginTop: 6 }}>
                      <button
                        type="button"
                        className="link-pill"
                        onClick={() =>
                          window.projectHub.openUrl('https://github.com/settings/tokens/new?scopes=repo&description=ProjectHub')
                        }
                      >
                        <ExternalLink size={11} /> Gerar Token no GitHub (abre já configurado com escopo repo)
                      </button>
                    </div>
                  </div>
                  </>
                )}

                {settingsTab === 'dayflow' && (
                  <div className="setting-card">
                    <h3>Integração com o Dayflow (Firebase)</h3>
                    <p className="setting-hint">
                      Conecte sua conta Google do Dayflow para iniciar sessões de foco direto dos cards, sincronizar seu tempo focado em tempo real com o celular e enviar tarefas do checklist para o seu dia.
                    </p>
                    {dayflowUser ? (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 12px',
                          borderRadius: 9,
                          background: 'rgba(16, 185, 129, 0.12)',
                          border: '1px solid rgba(16, 185, 129, 0.35)',
                          fontSize: 13,
                        }}
                      >
                        <div>
                          <div style={{ color: '#34d399', fontWeight: 600 }}>
                            Conectado: {dayflowUser.displayName || dayflowUser.email}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            Hoje: {dayflowData.todayMinutes} min focados • Streak: {dayflowData.streak}d
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={async () => {
                            await signOutDayflow();
                            showToast('Desconectado do Dayflow.');
                          }}
                        >
                          Sair
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={dayflowLoggingIn}
                          onClick={async () => {
                            setDayflowLoggingIn(true);
                            try {
                              await signInDayflowGoogle();
                              showToast('Conectado ao Dayflow com sucesso!');
                            } catch (err) {
                              showToast(`Erro no popup (${err.code || err.message}). Tente "Login na mesma janela".`);
                            } finally {
                              setDayflowLoggingIn(false);
                            }
                          }}
                        >
                          {dayflowLoggingIn ? 'Abrindo Google...' : 'Entrar com Google (Popup)'}
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={dayflowLoggingIn}
                          onClick={async () => {
                            setDayflowLoggingIn(true);
                            try {
                              await signInDayflowGoogleRedirect();
                            } catch (err) {
                              showToast(`Erro no login: ${err.message}`);
                              setDayflowLoggingIn(false);
                            }
                          }}
                        >
                          Login na mesma janela
                        </button>
                      </div>
                    )}

                    <div style={{ marginTop: 6, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => window.projectHub.openUrl('https://daflow-dun.vercel.app')}
                      >
                        <ExternalLink size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                        Abrir Dayflow Web
                      </button>
                    </div>

                    <div className="form-group" style={{ marginTop: 10, marginBottom: 0 }}>
                      <label>Categoria padrão no Dayflow</label>
                      <select
                        value={dayflowCategory}
                        onChange={(e) => setDayflowCategory(e.target.value)}
                      >
                        <option value="projetos">Projetos</option>
                        <option value="estudos">Estudos</option>
                        <option value="trabalho">Trabalho</option>
                        <option value="pessoal">Pessoal</option>
                      </select>
                    </div>
                    <label className="checkbox-row" style={{ marginTop: 10 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(appSettings.dayflowAutoFocus)}
                        onChange={(e) => updateSettings({ dayflowAutoFocus: e.target.checked })}
                      />
                      Auto-Foco: iniciar sessão no Dayflow automaticamente ao abrir um projeto no Antigravity/VS Code
                    </label>
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-primary" onClick={() => setShowSettingsModal(false)}>
                Concluído
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Detalhes, Checklist, Links, README, Arquivos, Console e Git */}
      {detailsProject && (
        <div className="modal-backdrop" onClick={() => setDetailsProject(null)}>
          <div
            className={`modal-box wide ${detailsFullscreen ? 'fullscreen' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="project-row-icon" style={{ '--card-color': detailsProject.color }}>
                  <ProjectIcon icon={detailsProject.icon} alt={detailsProject.displayName} />
                </div>
                <div>
                  <h2>{detailsProject.displayName}</h2>
                  <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>{detailsProject.path}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <button
                  className="pill-btn"
                  style={{ padding: '5px 9px', fontSize: 11.5 }}
                  title={`Copiar Deep Link: projecthub://open/${detailsProject.id}`}
                  onClick={async () => {
                    const link = `projecthub://open/${encodeURIComponent(detailsProject.id)}`;
                    await navigator.clipboard.writeText(link);
                    showToast(`Deep link copiado: ${link}`);
                  }}
                >
                  <Link2 size={12} /> Link
                </button>
                <button
                  className="pill-btn"
                  style={{ padding: '5px 9px', fontSize: 11.5 }}
                  title="Salvar a estrutura deste projeto como um template reutilizável em + Novo Projeto"
                  onClick={async () => {
                    const res = await window.projectHub.saveProjectAsTemplate(
                      detailsProject.path,
                      detailsProject.folderName
                    );
                    if (res.ok) {
                      const list = await window.projectHub.listCustomTemplates();
                      setCustomTemplates(list || []);
                      showToast(`Template "${res.name}" salvo! Já disponível em + Novo Projeto.`);
                    } else {
                      showToast(res.error || 'Erro ao salvar template');
                    }
                  }}
                >
                  <FolderPlus size={12} /> Template
                </button>
                <button
                  className="pill-btn"
                  style={{ padding: '5px 9px', fontSize: 11.5, marginRight: 2 }}
                  title="Copiar resumo do projeto e tarefas pendentes para colar em uma IA"
                  onClick={() => handleCopyHandoff(detailsProject)}
                >
                  <Copy size={12} /> Copiar Resumo
                </button>
                <button
                  className="icon-btn"
                  title={detailsProject.archived ? 'Desarquivar projeto' : 'Arquivar projeto'}
                  onClick={() => {
                    handleToggleArchive(detailsProject);
                    setDetailsProject(null);
                  }}
                >
                  {detailsProject.archived ? <ArchiveRestore size={17} /> : <Archive size={17} />}
                </button>
                <button
                  className="icon-btn"
                  title={detailsFullscreen ? 'Restaurar tamanho' : 'Tela cheia'}
                  onClick={() => setDetailsFullscreen((v) => !v)}
                >
                  {detailsFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
                </button>
                <button className="icon-btn" onClick={() => setDetailsProject(null)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="tabs-bar">
              <button
                className={`tab-btn ${detailsTab === 'overview' ? 'active' : ''}`}
                onClick={() => setDetailsTab('overview')}
              >
                <CheckSquare size={15} /> Checklist & Links
              </button>
              <button
                className={`tab-btn ${detailsTab === 'readme' ? 'active' : ''}`}
                onClick={() => setDetailsTab('readme')}
              >
                <BookOpen size={15} /> README.md
              </button>
              <button
                className={`tab-btn ${detailsTab === 'files' ? 'active' : ''}`}
                onClick={() => setDetailsTab('files')}
              >
                <FolderTree size={15} /> Arquivos
              </button>
              <button
                className={`tab-btn ${detailsTab === 'env' ? 'active' : ''}`}
                onClick={() => setDetailsTab('env')}
              >
                <KeyRound size={15} /> .env {envExists ? `(${envRows.length})` : ''}
              </button>
              <button
                className={`tab-btn ${detailsTab === 'console' ? 'active' : ''}`}
                onClick={() => setDetailsTab('console')}
              >
                <Terminal size={15} /> Servidor / Console
                {runningMap[detailsProject.id]?.running && <span className="running-dot" />}
              </button>
              <button
                className={`tab-btn ${detailsTab === 'git' ? 'active' : ''}`}
                onClick={() => setDetailsTab('git')}
              >
                <GitBranch size={15} /> {detailsProject.git?.isGit ? `Git (${detailsProject.git.branch})` : 'Git / GitHub'}
              </button>
            </div>

            <div className="modal-body-scroll">

            {detailsTab === 'overview' && (
              <div>
                {/* Painel "Onde eu parei?" (Context Handoff) */}
                {(() => {
                  const nextPendingTask = (detailsProject.tasks || []).find((t) => !t.done);
                  const dirtyFilesPreview =
                    detailsProject.git?.isGit && detailsProject.git.dirtyCount > 0 && gitDetails.status && !gitDetails.status.startsWith('Carregando')
                      ? gitDetails.status.split(/\r?\n/).filter(Boolean).slice(0, 3)
                      : [];
                  const nameLower = detailsProject.displayName.toLowerCase();
                  const folderLower = detailsProject.folderName.toLowerCase();
                  const matchesProj = (txt = '') => {
                    const low = String(txt).toLowerCase();
                    return low.includes(nameLower) || low.includes(folderLower);
                  };
                  const relatedNote = dayflowUser
                    ? (dayflowData.notes || []).find((n) => matchesProj(n.title) || matchesProj(n.body || n.content))
                    : null;
                  const relatedBlock = dayflowUser
                    ? (dayflowData.dayBlocks || []).find((b) => matchesProj(b.title))
                    : null;
                  const { primary } = getProjectEditorPair(detailsProject);

                  return (
                    <div className="handoff-card">
                      <div className="handoff-header">
                        <div className="handoff-title">
                          <Clock size={15} style={{ color: 'var(--accent)' }} />
                          <span>Onde eu parei?</span>
                          <span style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--text-muted)' }}>
                            • Última atividade: {formatRelativeDate(detailsProject.lastOpenedAt || detailsProject.mtimeMs)}
                            {(() => {
                              const sec = timeReport.runnerByProject?.[detailsProject.id] || 0;
                              if (sec < 60) return '';
                              const mins = Math.round(sec / 60);
                              const h = Math.floor(mins / 60);
                              const m = mins % 60;
                              return ` • Tempo (30d): ${h > 0 ? `${h}h ${m}m` : `${m}m`}`;
                            })()}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {primary && (
                            <button
                              type="button"
                              className="pill-btn"
                              style={{ padding: '4px 9px', fontSize: 11.5 }}
                              onClick={() => openProjectInEditor(detailsProject, primary)}
                            >
                              <Sparkles size={12} /> {primary.name}
                            </button>
                          )}
                          {detailsProject.git?.dirtyCount > 0 && (
                            <button
                              type="button"
                              className="pill-btn"
                              style={{ padding: '4px 9px', fontSize: 11.5 }}
                              onClick={() => {
                                setGitDetails((prev) => ({ ...prev, showDiff: true }));
                                setDetailsTab('git');
                              }}
                            >
                              <GitBranch size={12} /> Ver Diff ({detailsProject.git.dirtyCount})
                            </button>
                          )}
                          {dayflowUser && (
                            <button
                              type="button"
                              className="pill-btn"
                              style={{ padding: '4px 9px', fontSize: 11.5 }}
                              onClick={async () => {
                                await startDayflowFocus(dayflowUser.uid, detailsProject.displayName, dayflowCategory);
                                showToast(`Foco retomado no Dayflow: ${detailsProject.displayName}`);
                              }}
                            >
                              <Timer size={12} /> Focar
                            </button>
                          )}
                          <button
                            type="button"
                            className="pill-btn"
                            style={{ padding: '4px 9px', fontSize: 11.5 }}
                            title="Copiar prompt pronto para colar na IA antes de encerrar a sessão"
                            onClick={() => handleCopyAiEndPrompt(detailsProject)}
                          >
                            <Copy size={12} /> Prompt IA
                          </button>
                          <button
                            type="button"
                            className="pill-btn"
                            style={{ padding: '4px 9px', fontSize: 11.5 }}
                            title={
                              detailsProject.hasAiHandoffScript
                                ? 'Atualiza .projecthub/AI_GUIDE.md e handoff.cjs com suas instruções personalizadas'
                                : 'Cria .projecthub/AI_GUIDE.md e o script handoff.cjs neste projeto'
                            }
                            onClick={() => handleRefreshAiKit(detailsProject)}
                          >
                            <Terminal size={12} /> {detailsProject.hasAiHandoffScript ? 'Atualizar Kit IA' : 'Gerar Script IA'}
                          </button>
                        </div>
                      </div>

                      {detailsProject.aiHandoff &&
                        (detailsProject.aiHandoff.summary ||
                          detailsProject.aiHandoff.nextSteps?.length > 0 ||
                          detailsProject.aiHandoff.blockers) && (
                          <div className="handoff-ai-box">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span style={{ fontSize: 11, fontWeight: 700, color: '#a5b4fc', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                Registro da IA • {detailsProject.aiHandoff.updatedBy || 'Agente'}
                              </span>
                              {detailsProject.aiHandoff.updatedAt && (
                                <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>
                                  {formatRelativeDate(new Date(detailsProject.aiHandoff.updatedAt).getTime())}
                                </span>
                              )}
                            </div>
                            {detailsProject.aiHandoff.summary && (
                              <div style={{ lineHeight: 1.45 }}>{detailsProject.aiHandoff.summary}</div>
                            )}
                            {detailsProject.aiHandoff.blockers && (
                              <div style={{ fontSize: 12, color: '#fda4af' }}>
                                <strong>Bloqueio:</strong> {detailsProject.aiHandoff.blockers}
                              </div>
                            )}
                            {Array.isArray(detailsProject.aiHandoff.nextSteps) &&
                              detailsProject.aiHandoff.nextSteps.length > 0 && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                                  {detailsProject.aiHandoff.nextSteps.map((st, idx) => (
                                    <div key={idx} className="handoff-step-chip">
                                      <span>→ {st}</span>
                                      <button
                                        type="button"
                                        className="icon-btn"
                                        style={{ width: 18, height: 18 }}
                                        title="Adicionar este próximo passo ao checklist"
                                        onClick={() => handlePromoteNextStepToTask(detailsProject, st)}
                                      >
                                        <Plus size={11} />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                          </div>
                        )}

                      <div className="handoff-grid">
                        {detailsProject.git?.isGit && (
                          <div className="handoff-item">
                            <span className="handoff-item-label">Git ({detailsProject.git.branch})</span>
                            {detailsProject.git.lastCommit ? (
                              <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={detailsProject.git.lastCommit.message}>
                                <code>{detailsProject.git.lastCommit.hash}</code> {detailsProject.git.lastCommit.message}
                              </div>
                            ) : (
                              <div style={{ color: 'var(--text-dim)' }}>Sem commits ainda</div>
                            )}
                            <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>
                              {detailsProject.git.lastCommit?.timeAgo || ''}
                              {dirtyFilesPreview.length > 0 && ` • ${dirtyFilesPreview.map((l) => l.trim()).join(', ')}`}
                            </div>
                          </div>
                        )}

                        <div className="handoff-item">
                          <span className="handoff-item-label">Próxima tarefa pendente</span>
                          {nextPendingTask ? (
                            <div style={{ fontWeight: 600 }}>{nextPendingTask.text}</div>
                          ) : (
                            <div style={{ color: 'var(--text-dim)' }}>
                              {(detailsProject.tasks || []).length > 0 ? 'Todas as tarefas concluídas!' : 'Nenhuma tarefa cadastrada ainda'}
                            </div>
                          )}
                        </div>

                        {dayflowUser && (relatedBlock || relatedNote) && (
                          <div className="handoff-item">
                            <span className="handoff-item-label">Dayflow</span>
                            {relatedBlock && (
                              <div style={{ fontWeight: 600 }}>
                                Bloco hoje: {relatedBlock.title} ({relatedBlock.status === 'done' ? 'concluído' : 'pendente'})
                              </div>
                            )}
                            {relatedNote && (
                              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                Nota: {relatedNote.title}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {detailsProject.npmScripts?.length > 0 && (
                  <div className="form-group">
                    <label>Scripts detectados (package.json — clique no ⓘ para ver o que faz)</label>
                    <div className="scripts-row">
                      {detailsProject.npmScripts.map((scObj) => {
                        const scName = typeof scObj === 'string' ? scObj : scObj.name;
                        const scCmd = typeof scObj === 'string' ? '' : scObj.command;
                        const desc = describeNpmScript(scName, scCmd);
                        return (
                          <div key={scName} className="script-pill" style={{ paddingRight: 4 }}>
                            <span
                              title={`Rodar npm run ${scName}${scCmd ? ` (${scCmd})` : ''}`}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                              onClick={() => {
                                setDetailsTab('console');
                                handleToggleServer(detailsProject, `npm run ${scName}`);
                              }}
                            >
                              <Play size={12} /> npm run {scName}
                            </span>
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 20, height: 20 }}
                              title={`${desc}${scCmd ? `\nComando: ${scCmd}` : ''}`}
                              onClick={() =>
                                setInspectedScript((prev) =>
                                  prev?.name === scName ? null : { name: `npm run ${scName}`, command: scCmd, desc }
                                )
                              }
                            >
                              <Info size={12} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    {inspectedScript && (
                      <div
                        className="setting-card"
                        style={{ marginTop: 8, padding: '10px 12px', gap: 4, borderColor: 'rgba(99,102,241,0.35)' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: 12.5 }}>{inspectedScript.name}</strong>
                          <button type="button" className="icon-btn" style={{ width: 20, height: 20 }} onClick={() => setInspectedScript(null)}>
                            <X size={12} />
                          </button>
                        </div>
                        <p className="setting-hint">{inspectedScript.desc}</p>
                        {inspectedScript.command && (
                          <div className="snippet-code-inline" style={{ marginTop: 2 }}>
                            $ {inspectedScript.command}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="form-group">
                  <label>Checklist de Avanço do Projeto</label>
                  <form className="checklist-add" onSubmit={handleAddTask}>
                    <input
                      type="text"
                      placeholder="Adicionar nova tarefa (ex: Criar tela de login)..."
                      value={newTaskText}
                      onChange={(e) => setNewTaskText(e.target.value)}
                    />
                    <button type="submit" className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Plus size={15} /> Adicionar
                    </button>
                  </form>

                  <div className="checklist-list">
                    {(detailsProject.tasks || []).length === 0 ? (
                      <div style={{ fontSize: 12.5, color: 'var(--text-dim)', padding: '8px 4px' }}>
                        Nenhuma tarefa ainda. Adicione acima para acompanhar o progresso no card!
                      </div>
                    ) : (
                      (detailsProject.tasks || []).map((task) => (
                        <div key={task.id} className={`checklist-item ${task.done ? 'done' : ''}`}>
                          <input
                            type="checkbox"
                            checked={task.done}
                            onChange={() => handleToggleTask(task.id)}
                          />
                          <span>{task.text}</span>
                          {dayflowUser && !task.done && (
                            <button
                              type="button"
                              className="icon-btn"
                              title="Enviar esta tarefa para o Dayflow de hoje"
                              onClick={async () => {
                                await sendTaskToDayflowToday(
                                  dayflowUser.uid,
                                  detailsProject.displayName,
                                  task.text,
                                  dayflowCategory
                                );
                                showToast('Tarefa enviada para o Dayflow de hoje!');
                              }}
                            >
                              <Timer size={14} style={{ color: '#34d399' }} />
                            </button>
                          )}
                          <button
                            className="icon-btn"
                            title="Remover tarefa"
                            onClick={() => handleDeleteTask(task.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: 14 }}>
                  <label>Links Úteis (GitHub, Deploy, Figma, Docs...)</label>
                  <form className="checklist-add" onSubmit={handleAddLink}>
                    <input
                      type="text"
                      style={{ maxWidth: 160 }}
                      placeholder="Nome (ex: GitHub)"
                      value={newLinkLabel}
                      onChange={(e) => setNewLinkLabel(e.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="URL (ex: https://github.com/...)"
                      value={newLinkUrl}
                      onChange={(e) => setNewLinkUrl(e.target.value)}
                    />
                    <button type="submit" className="btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Link2 size={14} /> Salvar Link
                    </button>
                  </form>

                  {(detailsProject.links || []).length > 0 && (
                    <div className="links-row">
                      {detailsProject.links.map((lk) => (
                        <div key={lk.id} className="link-pill" style={{ paddingRight: 4 }}>
                          <span onClick={() => window.projectHub.openUrl(lk.url)}>
                            <ExternalLink size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                            {lk.label}
                          </span>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 20, height: 20 }}
                            onClick={() => handleDeleteLink(lk.id)}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="form-group" style={{ marginTop: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <label style={{ margin: 0 }}>Projetos Interligados</label>
                    {(detailsProject.linkedProjectIds || []).length > 0 && (
                      <button
                        type="button"
                        className="pill-btn"
                        style={{ padding: '3px 9px', fontSize: 11.5 }}
                        onClick={() => {
                          const linked = (detailsProject.linkedProjectIds || [])
                            .map((id) => projects.find((p) => p.id === id))
                            .filter(Boolean);
                          openRoutineDraftForProjects([detailsProject, ...linked]);
                        }}
                      >
                        <Workflow size={12} /> Criar Rotina com estes
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 2 }}>
                    Vincule projetos irmãos (ex: API + Frontend) para iniciá-los rápido ou criar uma rotina conjunta.
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                    <select
                      value={linkCandidateId}
                      onChange={(e) => setLinkCandidateId(e.target.value)}
                      style={{
                        flex: 1,
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border)',
                        borderRadius: 9,
                        padding: '7px 10px',
                        fontSize: 12.5,
                      }}
                    >
                      <option value="">Selecionar projeto para vincular...</option>
                      {activeProjects
                        .filter(
                          (p) =>
                            p.id !== detailsProject.id &&
                            !(detailsProject.linkedProjectIds || []).includes(p.id)
                        )
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.displayName} ({p.folderName})
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={!linkCandidateId}
                      onClick={() => handleLinkProject(detailsProject, linkCandidateId)}
                    >
                      + Vincular
                    </button>
                  </div>

                  {(detailsProject.linkedProjectIds || []).length > 0 && (
                    <div className="linked-chips-row">
                      {(detailsProject.linkedProjectIds || []).map((lid) => {
                        const lp = projects.find((p) => p.id === lid);
                        if (!lp) return null;
                        const lpRunning = Boolean(runningMap[lp.id]?.running);
                        return (
                          <div key={lid} className="linked-chip">
                            {lpRunning && <span className="running-dot" />}
                            <span
                              style={{ fontWeight: 600, cursor: 'pointer' }}
                              title="Abrir detalhes deste projeto"
                              onClick={() => openDetails(lp, 'overview')}
                            >
                              {lp.displayName}
                            </span>
                            {(getDefaultStartCommand(lp) || lpRunning) && (
                              <button
                                type="button"
                                className="icon-btn"
                                style={{ width: 22, height: 22 }}
                                title={lpRunning ? 'Parar servidor' : `Iniciar (${getDefaultStartCommand(lp)})`}
                                onClick={() => handleToggleServer(lp)}
                              >
                                {lpRunning ? <Square size={11} /> : <Play size={11} />}
                              </button>
                            )}
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 22, height: 22 }}
                              title="Desvincular"
                              onClick={() => handleUnlinkProject(detailsProject, lid)}
                            >
                              <X size={12} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="form-group" style={{ marginTop: 14 }}>
                  <label>Anotações rápidas</label>
                  <textarea
                    rows={3}
                    placeholder="Ideias, pendências, links úteis..."
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
                    <button className="btn-secondary" onClick={handleSaveNotes}>
                      Salvar anotações
                    </button>
                  </div>
                </div>

                {diskItems.length > 0 && (
                  <div className="setting-card" style={{ marginTop: 14 }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <HardDrive size={15} /> Espaço em Disco (Dependências)
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                      {diskItems.map((item) => (
                        <div
                          key={item.name}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            fontSize: 12.5,
                            padding: '6px 10px',
                            borderRadius: 8,
                            background: 'rgba(255,255,255,0.03)',
                          }}
                        >
                          <span>
                            <code>{item.name}</code> — <strong>{formatBytes(item.bytes)}</strong>
                          </span>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '4px 10px', fontSize: 11.5, color: '#fda4af' }}
                            disabled={cleaningDir === item.name}
                            onClick={() => handleCleanDeps(item.name)}
                          >
                            {cleaningDir === item.name ? 'Limpando...' : `Limpar ${item.name}`}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {detailsTab === 'readme' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  {editingReadme ? (
                    <>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          setEditingReadme(false);
                          setReadmeDraft(readmeContent);
                        }}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={async () => {
                          const res = await window.projectHub.saveReadme(detailsProject.path, readmeDraft);
                          if (res.ok) {
                            setReadmeContent(readmeDraft);
                            setEditingReadme(false);
                            await loadAll();
                            showToast('README.md salvo!');
                          } else {
                            showToast(`Erro ao salvar README: ${res.error}`);
                          }
                        }}
                      >
                        Salvar README.md
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setReadmeDraft(readmeContent || `# ${detailsProject.displayName}\n\n${detailsProject.description || ''}\n`);
                        setEditingReadme(true);
                      }}
                    >
                      <Pencil size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                      {readmeContent ? 'Editar README.md' : 'Criar README.md'}
                    </button>
                  )}
                </div>

                {editingReadme ? (
                  <div className="readme-split">
                    <textarea
                      className="readme-editor"
                      value={readmeDraft}
                      onChange={(e) => setReadmeDraft(e.target.value)}
                    />
                    <div className="markdown-body" style={{ maxHeight: 420 }}>
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{readmeDraft}</ReactMarkdown>
                    </div>
                  </div>
                ) : (
                  <div className="markdown-body">
                    {readmeLoading ? (
                      <p>Carregando README...</p>
                    ) : readmeContent ? (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{readmeContent}</ReactMarkdown>
                    ) : (
                      <p style={{ color: 'var(--text-dim)' }}>
                        Este projeto ainda não possui um arquivo README.md. Clique em "Criar README.md" acima!
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {detailsTab === 'files' && (
              <div className="file-explorer">
                <div className="file-pane">
                  <div className="file-breadcrumb">
                    {explorerDir !== detailsProject.path && (
                      <button
                        type="button"
                        className="pill-btn"
                        style={{ padding: '2px 7px', fontSize: 11 }}
                        onClick={handleExplorerUp}
                      >
                        ↑ Voltar
                      </button>
                    )}
                    <span title={explorerDir}>
                      {explorerDir.replace(detailsProject.path, '') || '\\ (raiz)'}
                    </span>
                  </div>
                  <div className="file-list">
                    {explorerItems.length === 0 ? (
                      <div style={{ padding: 12, fontSize: 12, color: 'var(--text-dim)' }}>
                        Pasta vazia.
                      </div>
                    ) : (
                      explorerItems.map((item) => (
                        <button
                          key={item.path}
                          type="button"
                          className={`file-item ${selectedFile?.path === item.path ? 'active' : ''}`}
                          onClick={() => handleExplorerClick(item)}
                        >
                          {item.isDir ? (
                            <Folder size={14} style={{ color: '#fbbf24', flexShrink: 0 }} />
                          ) : (
                            <FileText size={14} style={{ color: '#94a3b8', flexShrink: 0 }} />
                          )}
                          <span className="file-item-name">{item.name}</span>
                          {!item.isDir && <span className="file-item-size">{formatBytes(item.size)}</span>}
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div className="file-pane">
                  <div className="file-breadcrumb" style={{ justifyContent: 'space-between' }}>
                    <span>{selectedFile ? selectedFile.name : 'Selecione um arquivo para visualizar'}</span>
                    {selectedFile && (
                      <button
                        type="button"
                        className="pill-btn"
                        style={{ padding: '2px 8px', fontSize: 11 }}
                        onClick={() => window.projectHub.openFileExternal(selectedFile.path)}
                      >
                        Abrir no sistema
                      </button>
                    )}
                  </div>
                  {selectedFile ? (
                    <pre
                      className="file-preview-box"
                      dangerouslySetInnerHTML={{ __html: highlightCode(filePreview, selectedFile.name) }}
                    />
                  ) : (
                    <pre className="file-preview-box">
                      Clique em qualquer arquivo de texto/código à esquerda para ler o conteúdo aqui mesmo.
                    </pre>
                  )}
                </div>
              </div>
            )}

            {detailsTab === 'env' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {detailsProject.envHealth?.hasExample &&
                  (!detailsProject.envHealth.hasEnv || detailsProject.envHealth.missingCount > 0) && (
                    <div className="health-banner">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <AlertTriangle size={16} style={{ color: '#fbbf24', flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: 600, color: '#fde68a' }}>
                            {detailsProject.envHealth.hasEnv
                              ? `Faltam ${detailsProject.envHealth.missingCount} variável(is) de ${detailsProject.envHealth.exampleFile}`
                              : `${detailsProject.envHealth.exampleFile} encontrado sem .env`}
                          </div>
                          {detailsProject.envHealth.missingKeys?.length > 0 && (
                            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                              Chaves: <code>{detailsProject.envHealth.missingKeys.slice(0, 5).join(', ')}</code>
                              {detailsProject.envHealth.missingKeys.length > 5
                                ? ` +${detailsProject.envHealth.missingKeys.length - 5}`
                                : ''}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ flexShrink: 0, padding: '6px 12px', fontSize: 12 }}
                        onClick={() => handleSyncEnvFromExample(detailsProject.path)}
                      >
                        {detailsProject.envHealth.hasEnv ? 'Completar do exemplo' : 'Criar .env do exemplo'}
                      </button>
                    </div>
                  )}

                {detailsProject.envHealth?.envNotIgnored && (
                  <div className="health-banner danger">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <AlertTriangle size={16} style={{ color: '#fda4af', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontWeight: 600, color: '#fecdd3' }}>
                          Atenção: <code>.env</code> não está no <code>.gitignore</code>
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          Evite vazar segredos no repositório adicionando <code>.env</code> ao <code>.gitignore</code>.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ flexShrink: 0, padding: '6px 12px', fontSize: 12, borderColor: 'rgba(244,63,94,0.45)', color: '#fecdd3' }}
                      onClick={() => handleIgnoreEnvInGit(detailsProject.path)}
                    >
                      Adicionar ao .gitignore
                    </button>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <p className="setting-hint">
                    Edite as variáveis de ambiente (<code>.env</code>) do projeto. Os valores ficam ocultos por padrão.
                  </p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() =>
                        setEnvRows((prev) => [
                          ...prev,
                          { id: `e-${Date.now()}`, key: '', value: '', revealed: true },
                        ])
                      }
                    >
                      + Variável
                    </button>
                    <button type="button" className="btn-primary" onClick={handleSaveEnv}>
                      Salvar .env
                    </button>
                  </div>
                </div>

                {envRows.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: 'var(--text-dim)', padding: '14px 4px' }}>
                    {envExists ? 'Arquivo .env vazio.' : 'Nenhum arquivo .env encontrado. Clique em "+ Variável" para criar um.'}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 340, overflowY: 'auto' }}>
                    {envRows.map((row) => (
                      <div key={row.id} className="env-row">
                        <input
                          type="text"
                          placeholder="CHAVE"
                          value={row.key}
                          onChange={(e) =>
                            setEnvRows((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, key: e.target.value } : r))
                            )
                          }
                        />
                        <input
                          type={row.revealed ? 'text' : 'password'}
                          placeholder="valor"
                          value={row.value}
                          onChange={(e) =>
                            setEnvRows((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, value: e.target.value } : r))
                            )
                          }
                        />
                        <button
                          type="button"
                          className="icon-btn"
                          title={row.revealed ? 'Ocultar valor' : 'Revelar valor'}
                          onClick={() =>
                            setEnvRows((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, revealed: !r.revealed } : r))
                            )
                          }
                        >
                          {row.revealed ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Remover variável"
                          onClick={() => setEnvRows((prev) => prev.filter((r) => r.id !== row.id))}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {detailsTab === 'console' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className={`pill-btn ${consoleSubTab === 'runner' ? 'active' : ''}`}
                      style={{ padding: '5px 12px', fontSize: 12 }}
                      onClick={() => setConsoleSubTab('runner')}
                    >
                      <Play size={12} /> Servidor / Stack / Docker
                    </button>
                    <button
                      type="button"
                      className={`pill-btn ${consoleSubTab === 'pty' ? 'active' : ''}`}
                      style={{ padding: '5px 12px', fontSize: 12 }}
                      onClick={() => setConsoleSubTab('pty')}
                    >
                      <Terminal size={12} /> Terminal Interativo
                    </button>
                  </div>
                  <span style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>
                    {consoleSubTab === 'runner'
                      ? 'Processos em segundo plano com detecção automática de localhost'
                      : 'Shell interativo completo (PowerShell / CMD) na pasta do projeto'}
                  </span>
                </div>

                {consoleSubTab === 'pty' ? (
                  <EmbeddedTerminal
                    projectId={detailsProject.id}
                    projectPath={detailsProject.path}
                    defaultShell={appSettings.terminal === 'cmd' ? 'cmd' : 'powershell'}
                    fullscreenKey={detailsFullscreen}
                  />
                ) : (
                  <>
                {(detailsProject.hasCompose || detailsProject.hasDockerfile) && (
                  <div className="setting-card" style={{ padding: '10px 12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <h3 style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Box size={14} style={{ color: '#7dd3fc' }} /> Docker / Compose
                        {detailsProject.composeFile && (
                          <code style={{ fontSize: 11, color: 'var(--text-dim)' }}>{detailsProject.composeFile}</code>
                        )}
                      </h3>
                      {detailsProject.hasCompose && (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="pill-btn"
                            style={{ padding: '4px 9px', fontSize: 11.5 }}
                            disabled={dockerState.busy}
                            onClick={() => handleDockerAction(detailsProject, 'up')}
                          >
                            <Play size={11} /> Docker Up
                          </button>
                          <button
                            type="button"
                            className="pill-btn"
                            style={{ padding: '4px 9px', fontSize: 11.5 }}
                            disabled={dockerState.busy}
                            onClick={() => handleDockerAction(detailsProject, 'restart')}
                          >
                            <RotateCcw size={11} /> Restart
                          </button>
                          <button
                            type="button"
                            className="pill-btn"
                            style={{ padding: '4px 9px', fontSize: 11.5, color: '#fda4af' }}
                            disabled={dockerState.busy}
                            onClick={() => handleDockerAction(detailsProject, 'down')}
                          >
                            <Square size={11} /> Docker Down
                          </button>
                          <button
                            type="button"
                            className="pill-btn"
                            style={{ padding: '4px 9px', fontSize: 11.5 }}
                            onClick={() => handleToggleServer(detailsProject, 'docker compose logs -f --tail=100')}
                          >
                            <Terminal size={11} /> Logs ao vivo
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 26, height: 26 }}
                            title="Atualizar status dos containers"
                            onClick={() => refreshDockerStatus(detailsProject.path)}
                          >
                            <RefreshCw size={12} />
                          </button>
                        </div>
                      )}
                    </div>

                    {detailsProject.hasCompose && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                        {dockerState.loading ? (
                          <span style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>Verificando containers...</span>
                        ) : !dockerState.available ? (
                          <span style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>
                            Docker Desktop/Daemon não detectado ou offline.
                          </span>
                        ) : dockerState.services.length === 0 ? (
                          <span style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>
                            Nenhum container ativo no momento. Clique em <strong>Docker Up</strong> para subir.
                          </span>
                        ) : (
                          dockerState.services.map((svc) => (
                            <span
                              key={svc.name}
                              className={`port-cat-badge ${svc.state === 'running' ? 'port-cat-hub' : 'port-cat-system'}`}
                              title={`${svc.status}${svc.ports ? ` | ${svc.ports}` : ''}`}
                            >
                              {svc.state === 'running' ? '● ' : '○ '}
                              {svc.name} ({svc.state || 'parado'})
                            </span>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Multi-process Stack Commands */}
                <div className="setting-card" style={{ padding: '10px 12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Layers size={14} /> Stack / Múltiplos Processos
                    </h3>
                    {(detailsProject.stackCommands || []).length > 0 && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="pill-btn"
                          style={{ padding: '4px 9px', fontSize: 11.5 }}
                          onClick={() => handleStartAllStack(detailsProject)}
                        >
                          <Play size={11} /> Subir Stack
                        </button>
                        <button
                          type="button"
                          className="pill-btn"
                          style={{ padding: '4px 9px', fontSize: 11.5 }}
                          onClick={() => handleStopAllStack(detailsProject)}
                        >
                          <Square size={11} /> Parar Todos
                        </button>
                      </div>
                    )}
                  </div>

                  {(detailsProject.stackCommands || []).length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                      {detailsProject.stackCommands.map((sc) => {
                        const procId = `${detailsProject.id}::${sc.id}`;
                        const isRun = Boolean(runningMap[procId]?.running);
                        return (
                          <div key={sc.id} className="script-pill" style={{ paddingRight: 4 }}>
                            <span
                              title={`Comando: ${sc.command}`}
                              onClick={() => {
                                if (isRun) window.projectHub.stopProcess(procId);
                                else window.projectHub.startProcess(procId, detailsProject.path, sc.command);
                              }}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                            >
                              {isRun ? <span className="running-dot" /> : <Play size={11} />}
                              {sc.label}
                            </span>
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 18, height: 18 }}
                              title={`Comando: ${sc.command}`}
                              onClick={() => showToast(`${sc.label}: ${sc.command}`)}
                            >
                              <Info size={11} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 18, height: 18 }}
                              onClick={() => handleDeleteStackCommand(sc.id)}
                            >
                              <X size={11} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <form className="checklist-add" style={{ marginBottom: 0, marginTop: 6 }} onSubmit={handleAddStackCommand}>
                    <input
                      type="text"
                      style={{ maxWidth: 140, padding: '6px 9px', fontSize: 12 }}
                      placeholder="Nome (ex: Backend)"
                      value={newStackLabel}
                      onChange={(e) => setNewStackLabel(e.target.value)}
                    />
                    <input
                      type="text"
                      style={{ padding: '6px 9px', fontSize: 12 }}
                      placeholder="Comando (ex: python app.py)"
                      value={newStackCmd}
                      onChange={(e) => setNewStackCmd(e.target.value)}
                    />
                    <button type="submit" className="btn-secondary" style={{ padding: '6px 10px', fontSize: 12 }}>
                      + Add
                    </button>
                  </form>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="text"
                    style={{
                      flex: 1,
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border)',
                      borderRadius: 9,
                      padding: '9px 12px',
                      fontSize: 13,
                    }}
                    placeholder={getDefaultStartCommand(detailsProject) || 'Ex: npm run dev ou python main.py'}
                    value={customConsoleCmd}
                    onChange={(e) => setCustomConsoleCmd(e.target.value)}
                  />
                  <button
                    type="button"
                    className={runningMap[detailsProject.id]?.running ? 'btn-secondary' : 'btn-primary'}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={() => handleToggleServer(detailsProject, customConsoleCmd.trim() || undefined)}
                  >
                    {runningMap[detailsProject.id]?.running ? (
                      <>
                        <Square size={14} /> Parar Servidor
                      </>
                    ) : (
                      <>
                        <Play size={14} /> Iniciar
                      </>
                    )}
                  </button>
                  {runningMap[detailsProject.id]?.running && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                      title="Reiniciar servidor"
                      onClick={() => handleRestartServer(detailsProject, customConsoleCmd.trim() || undefined)}
                    >
                      <RotateCcw size={14} /> Reiniciar
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => window.projectHub.openExplorer(detailsProject.path)}
                    title="Abrir pasta no Windows Explorer"
                  >
                    <FolderOpen size={14} />
                  </button>
                  {runningMap[detailsProject.id]?.detectedUrl && (
                    <button
                      type="button"
                      className="localhost-pill"
                      style={{ padding: '8px 12px', fontSize: 12 }}
                      onClick={() => window.projectHub.openUrl(runningMap[detailsProject.id].detectedUrl)}
                    >
                      <ExternalLink size={13} /> Abrir {runningMap[detailsProject.id].detectedUrl}
                    </button>
                  )}
                </div>

                <pre className="console-output">
                  {runnerLogs[detailsProject.id] ||
                    'Nenhum log ainda. Clique em Iniciar para rodar o servidor ou script embutido aqui.'}
                </pre>
                  </>
                )}
              </div>
            )}

            {detailsTab === 'git' && !detailsProject.git?.isGit && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Este projeto ainda não possui Git configurado. Você pode criar o repositório no GitHub e subir tudo automaticamente em 1 clique!
                </p>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={ghPublishPrivate}
                    onChange={(e) => setGhPublishPrivate(e.target.checked)}
                  />
                  Criar como repositório privado
                </label>
                <div>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={ghPublishing}
                    onClick={() => handlePublishExistingToGitHub(detailsProject)}
                  >
                    {ghPublishing ? 'Publicando no GitHub...' : 'Publicar no GitHub (init + commit + push)'}
                  </button>
                </div>
              </div>
            )}

            {detailsTab === 'git' && detailsProject.git?.isGit && (
              <div>
                {!detailsProject.git.remoteUrl && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      marginBottom: 14,
                      borderRadius: 10,
                      background: 'rgba(99, 102, 241, 0.12)',
                      border: '1px solid rgba(99, 102, 241, 0.35)',
                    }}
                  >
                    <div style={{ fontSize: 12.5 }}>
                      Sem remote no GitHub ainda.
                      <label className="checkbox-row" style={{ marginTop: 4, fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={ghPublishPrivate}
                          onChange={(e) => setGhPublishPrivate(e.target.checked)}
                        />
                        Privado
                      </label>
                    </div>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={ghPublishing}
                      onClick={() => handlePublishExistingToGitHub(detailsProject)}
                    >
                      {ghPublishing ? 'Publicando...' : 'Publicar no GitHub'}
                    </button>
                  </div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 14 }}>
                  <select
                    value={gitDetails.currentBranch || detailsProject.git.branch}
                    disabled={gitDetails.loading || gitDetails.branches.length === 0}
                    style={{
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border)',
                      borderRadius: 9,
                      padding: '7px 10px',
                      fontSize: 12.5,
                    }}
                    onChange={(e) =>
                      handleGitAction(
                        () => window.projectHub.gitCheckout(detailsProject.path, e.target.value),
                        `Trocado para branch ${e.target.value}!`
                      )
                    }
                  >
                    {(gitDetails.branches.length > 0 ? gitDetails.branches : [detailsProject.git.branch]).map((b) => (
                      <option key={b} value={b}>
                        Branch: {b}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={gitDetails.loading}
                    onClick={() =>
                      handleGitAction(
                        () => window.projectHub.gitFetch(detailsProject.path),
                        'Git Fetch concluído!'
                      )
                    }
                  >
                    <RefreshCw size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    Fetch
                  </button>

                  {detailsProject.git.remoteUrl && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => window.projectHub.openUrl(detailsProject.git.remoteUrl)}
                    >
                      <ExternalLink size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                      Abrir no GitHub
                    </button>
                  )}

                  {detailsProject.git.remoteUrl?.toLowerCase().includes('github.com') && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={async () => {
                        const res = await window.projectHub.getGitHubRepoHealth(detailsProject.git.remoteUrl, true);
                        if (res?.ok) {
                          setGhHealthMap((prev) => ({ ...prev, [detailsProject.id]: res }));
                          showToast(`GitHub: CI=${res.ciStatus} • PRs=${res.openPrs} • Issues=${res.openIssues}`);
                        } else {
                          showToast(res?.error || 'Não foi possível consultar GitHub Actions/PRs.');
                        }
                      }}
                    >
                      <RefreshCw size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                      CI &amp; PRs
                    </button>
                  )}

                  {gitDetails.diff && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setGitDetails((prev) => ({ ...prev, showDiff: !prev.showDiff }))}
                    >
                      {gitDetails.showDiff ? 'Ocultar Diff' : 'Ver Diff'}
                    </button>
                  )}
                </div>

                {gitDetails.showDiff && gitDetails.diff && (
                  <div className="form-group">
                    <label>Alterações (git diff)</label>
                    <div className="diff-box">
                      {gitDetails.diff.split('\n').map((line, i) => {
                        const cls = line.startsWith('+') && !line.startsWith('+++')
                          ? 'diff-line-add'
                          : line.startsWith('-') && !line.startsWith('---')
                          ? 'diff-line-del'
                          : line.startsWith('@@')
                          ? 'diff-line-hunk'
                          : '';
                        return (
                          <div key={i} className={cls}>
                            {line || ' '}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label>Status atual</label>
                  <pre className="git-output">{gitDetails.status}</pre>
                </div>

                <div className="form-group">
                  <label>Últimos commits</label>
                  <pre className="git-output">{gitDetails.log}</pre>
                </div>

                <div className="form-group">
                  <label>Git Stash (guardar alterações temporárias)</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
                    <input
                      type="text"
                      style={{ flex: 1, minWidth: 180 }}
                      placeholder="Descrição do stash (opcional)..."
                      value={stashMsg}
                      onChange={(e) => setStashMsg(e.target.value)}
                    />
                    <label className="checkbox-row" style={{ fontSize: 12, margin: 0 }}>
                      <input
                        type="checkbox"
                        checked={stashIncludeUntracked}
                        onChange={(e) => setStashIncludeUntracked(e.target.checked)}
                      />
                      Incluir novos (-u)
                    </label>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={gitDetails.loading}
                      onClick={async () => {
                        await handleGitAction(
                          () => window.projectHub.gitStashSave(detailsProject.path, stashMsg, stashIncludeUntracked),
                          'Alterações salvas no stash!'
                        );
                        setStashMsg('');
                      }}
                    >
                      Guardar Stash
                    </button>
                  </div>
                  {gitDetails.stashes?.length > 0 ? (
                    <div className="checklist-list" style={{ maxHeight: 170 }}>
                      {gitDetails.stashes.map((st) => (
                        <div key={st.ref} className="snippet-row" style={{ padding: '7px 10px' }}>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontSize: 12.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              <code style={{ fontSize: 11, color: 'var(--accent)', marginRight: 6 }}>{st.ref}</code>
                              {st.message}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>{st.timeAgo}</div>
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '4px 9px', fontSize: 11.5 }}
                              disabled={gitDetails.loading}
                              title="Aplica e remove da lista (git stash pop)"
                              onClick={() =>
                                handleGitAction(
                                  () => window.projectHub.gitStashApply(detailsProject.path, st.ref, true),
                                  `Stash ${st.ref} restaurado (pop)!`
                                )
                              }
                            >
                              Pop
                            </button>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '4px 9px', fontSize: 11.5 }}
                              disabled={gitDetails.loading}
                              title="Aplica mantendo na lista (git stash apply)"
                              onClick={() =>
                                handleGitAction(
                                  () => window.projectHub.gitStashApply(detailsProject.path, st.ref, false),
                                  `Stash ${st.ref} aplicado!`
                                )
                              }
                            >
                              Aplicar
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              disabled={gitDetails.loading}
                              title="Descartar stash (git stash drop)"
                              onClick={() =>
                                handleGitAction(
                                  () => window.projectHub.gitStashDrop(detailsProject.path, st.ref),
                                  `Stash ${st.ref} descartado.`
                                )
                              }
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>Nenhum stash salvo neste repositório.</div>
                  )}
                </div>

                <div className="form-group">
                  <label>Commit rápido (git add . + commit — deixe vazio para usar o padrão automático)</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      style={{ flex: 1, minWidth: 200 }}
                      placeholder={buildDefaultCommitMessage(appSettings.commitTemplate, detailsProject)}
                      value={commitMsg}
                      onChange={(e) => setCommitMsg(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-secondary"
                      title="Preencher com mensagem padrão configurada"
                      onClick={() =>
                        setCommitMsg(buildDefaultCommitMessage(appSettings.commitTemplate, detailsProject))
                      }
                    >
                      <Sparkles size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      Gerar
                    </button>
                    <button
                      className="btn-primary"
                      disabled={gitDetails.loading}
                      onClick={() => {
                        const finalMsg =
                          commitMsg.trim() || buildDefaultCommitMessage(appSettings.commitTemplate, detailsProject);
                        handleGitAction(
                          () => window.projectHub.gitCommitAll(detailsProject.path, finalMsg),
                          `Commit: "${finalMsg}"`
                        );
                        setCommitMsg('');
                      }}
                    >
                      Commit
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={gitDetails.loading}
                      style={{ background: '#10b981' }}
                      title="Faz git add ., commit com a mensagem (ou padrão) e push em 1 clique"
                      onClick={async () => {
                        const finalMsg =
                          commitMsg.trim() || buildDefaultCommitMessage(appSettings.commitTemplate, detailsProject);
                        setGitDetails((prev) => ({ ...prev, loading: true }));
                        const cRes = await window.projectHub.gitCommitAll(detailsProject.path, finalMsg);
                        if (!cRes.ok) {
                          showToast(`Erro no commit: ${cRes.output}`);
                          await refreshGitDetails(detailsProject.path);
                          return;
                        }
                        const pRes = await window.projectHub.gitPush(detailsProject.path);
                        showToast(
                          pRes.ok ? `Commit + Push concluído ("${finalMsg}")!` : `Commit feito, mas erro no Push: ${pRes.output}`
                        );
                        setCommitMsg('');
                        await refreshGitDetails(detailsProject.path);
                        await loadAll();
                      }}
                    >
                      Commit + Push
                    </button>
                  </div>
                </div>

                <div className="modal-footer" style={{ justifyContent: 'flex-start' }}>
                  <button
                    className="btn-secondary"
                    disabled={gitDetails.loading}
                    onClick={() =>
                      handleGitAction(
                        () => window.projectHub.gitPull(detailsProject.path),
                        'Git Pull concluído!'
                      )
                    }
                  >
                    <ArrowDownToLine size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    Pull
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => handleGitAction(() => window.projectHub.gitPush(detailsProject.path), 'Git Push concluído!')}
                  >
                    <ArrowUpFromLine size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    Push
                  </button>
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Editar Identidade Visual */}
      {editingProject && (
        <div className="modal-backdrop" onClick={() => setEditingProject(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                {editingProject.__isGroup
                  ? `Personalizar Bloco "${editingProject.groupName}"`
                  : `Configurar ${editingProject.folderName}`}
              </h2>
              <button className="icon-btn" onClick={() => setEditingProject(null)}>
                <X size={18} />
              </button>
            </div>

            {!editingProject.__isGroup && (
              <div className="tabs-bar">
                <button
                  type="button"
                  className={`tab-btn ${editModalTab === 'visual' ? 'active' : ''}`}
                  onClick={() => setEditModalTab('visual')}
                >
                  <Palette size={14} /> Visual &amp; Card
                </button>
                <button
                  type="button"
                  className={`tab-btn ${editModalTab === 'exec' ? 'active' : ''}`}
                  onClick={() => setEditModalTab('exec')}
                >
                  <Terminal size={14} /> Execução &amp; .projecthub/
                </button>
              </div>
            )}

            <form onSubmit={handleSaveIdentity}>
              {editModalTab === 'visual' && (
                <>
              <div className="form-group">
                <label>Banner / Foto de capa</label>
                <div className="banner-preview" style={getBannerStyle(editingProject.banner)}>
                  {!editingProject.banner && 'Sem banner configurado'}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={handlePickBanner}
                  >
                    <ImageIcon size={14} /> Escolher foto
                  </button>
                  <input
                    type="text"
                    style={{ flex: 1 }}
                    placeholder="Ou cole uma URL de imagem..."
                    value={editingProject.banner}
                    onChange={(e) => setEditingProject({ ...editingProject, banner: e.target.value })}
                  />
                  {editingProject.banner && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setEditingProject({ ...editingProject, banner: '' })}
                    >
                      Limpar
                    </button>
                  )}
                </div>
                <div className="banner-presets">
                  {BANNER_PRESETS.map((grad) => (
                    <button
                      type="button"
                      key={grad}
                      className={`banner-preset-btn ${editingProject.banner === grad ? 'selected' : ''}`}
                      style={{ backgroundImage: grad }}
                      onClick={() => setEditingProject({ ...editingProject, banner: grad })}
                    />
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Nome de exibição</label>
                <input
                  type="text"
                  value={editingProject.displayName}
                  onChange={(e) => setEditingProject({ ...editingProject, displayName: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Descrição curta</label>
                <textarea
                  rows={2}
                  placeholder="Ex: Plataforma de estudos com React e Firebase..."
                  value={editingProject.description}
                  onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Ícone (Emoji ou Imagem)</label>
                <div className="emoji-row">
                  {EMOJI_PRESETS.map((em) => (
                    <button
                      type="button"
                      key={em}
                      className={`emoji-btn ${editingProject.icon === em ? 'selected' : ''}`}
                      onClick={() => setEditingProject({ ...editingProject, icon: em })}
                    >
                      {em}
                    </button>
                  ))}
                  <input
                    type="text"
                    style={{ width: 56, textAlign: 'center' }}
                    value={isImageIcon(editingProject.icon) ? '' : editingProject.icon}
                    placeholder="😀"
                    onChange={(e) => setEditingProject({ ...editingProject, icon: e.target.value })}
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '6px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    onClick={async () => {
                      const url = await window.projectHub.pickIconImage(editingProject.id, editingProject.storageMode);
                      if (url) setEditingProject({ ...editingProject, icon: url });
                    }}
                  >
                    <ImageIcon size={13} /> Imagem
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Cor de destaque</label>
                <div className="swatch-row">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      type="button"
                      key={c}
                      className={`swatch-btn ${editingProject.color === c ? 'selected' : ''}`}
                      style={{ background: c }}
                      onClick={() => setEditingProject({ ...editingProject, color: c })}
                    />
                  ))}
                  <input
                    type="color"
                    value={editingProject.color}
                    onChange={(e) => setEditingProject({ ...editingProject, color: e.target.value })}
                    style={{ width: 34, height: 28, padding: 0, border: 'none', background: 'transparent' }}
                  />
                </div>
              </div>

              {!editingProject.__isGroup && (
                <div className="form-group">
                  <label>Tags / Stack (separadas por vírgula)</label>
                  <input
                    type="text"
                    placeholder="React, Node.js, Faculdade"
                    value={editingProject.tagsText}
                    onChange={(e) => setEditingProject({ ...editingProject, tagsText: e.target.value })}
                  />
                </div>
              )}
                </>
              )}

              {editModalTab === 'exec' && (
                <>
              <div className="form-group">
                <label>Status</label>
                <select
                  value={editingProject.status}
                  onChange={(e) => setEditingProject({ ...editingProject, status: e.target.value })}
                >
                  <option value="active">Ativo</option>
                  <option value="paused">Pausado</option>
                  <option value="done">Concluído</option>
                </select>
              </div>

              <div className="form-group">
                <label>IDEs deste projeto (opcional — sobrescreve o padrão do app)</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <select
                    value={editingProject.primaryEditor || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, primaryEditor: e.target.value })}
                  >
                    <option value="">Botão 1: Padrão do App</option>
                    {editorsList.map((ed) => (
                      <option key={ed.id} value={ed.id}>
                        {ed.name} {ed.installed ? '✓' : ''}
                      </option>
                    ))}
                  </select>
                  <select
                    value={editingProject.secondaryEditor || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, secondaryEditor: e.target.value })}
                  >
                    <option value="">Botão 2: Padrão do App</option>
                    <option value="none">Nenhum</option>
                    {editorsList.map((ed) => (
                      <option key={ed.id} value={ed.id}>
                        {ed.name} {ed.installed ? '✓' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Comando rápido (botão Start)</label>
                <input
                  type="text"
                  placeholder="Ex: npm run dev ou python main.py"
                  value={editingProject.runCommand}
                  onChange={(e) => setEditingProject({ ...editingProject, runCommand: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Onde salvar tarefas, links e identidade deste projeto</label>
                <select
                  value={editingProject.storageMode || 'central'}
                  onChange={(e) => setEditingProject({ ...editingProject, storageMode: e.target.value })}
                >
                  <option value="central">Centralizado (AppData do Windows)</option>
                  <option value="local">Dentro do projeto (.projecthub/project.json + AI_GUIDE.md)</option>
                </select>
                {editingProject.storageMode === 'local' && (
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
                    Cria <code>.projecthub/project.json</code> e <code>AI_GUIDE.md</code> na pasta para que IAs e outros PCs leiam e atualizem tudo.
                  </div>
                )}
              </div>

              {editingProject.storageMode === 'local' && editingProject.git?.isGit && (
                <div className="form-group">
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProject.gitIgnored)}
                      onChange={(e) => setEditingProject({ ...editingProject, gitIgnored: e.target.checked })}
                    />
                    Ignorar <code>.projecthub/</code> no <code>.gitignore</code> (não enviar para o Git)
                  </label>
                </div>
              )}
                </>
              )}

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setEditingProject(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary">
                  Salvar alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Mover projeto para pasta/grupo */}
      {movingProject && (
        <div className="modal-backdrop" onClick={() => setMovingProject(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Mover "{movingProject.project.displayName}"</h2>
              <button className="icon-btn" onClick={() => setMovingProject(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleMoveProjectToGroup}>
              <div className="form-group">
                <label>Pasta / Grupo de destino</label>
                <input
                  type="text"
                  autoFocus
                  list="move-groups-datalist"
                  placeholder="Digite um grupo novo/existente ou deixe vazio para mover à raiz"
                  value={movingProject.targetGroup}
                  onChange={(e) => setMovingProject({ ...movingProject, targetGroup: e.target.value })}
                />
                <datalist id="move-groups-datalist">
                  {existingGroups.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
                {existingGroups.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    <button
                      type="button"
                      className={`pill-btn ${!movingProject.targetGroup.trim() ? 'active' : ''}`}
                      style={{ padding: '4px 9px', fontSize: 11.5 }}
                      onClick={() => setMovingProject({ ...movingProject, targetGroup: '' })}
                    >
                      Raiz (sem grupo)
                    </button>
                    {existingGroups.map((g) => (
                      <button
                        key={g}
                        type="button"
                        className={`pill-btn ${movingProject.targetGroup === g ? 'active' : ''}`}
                        style={{ padding: '4px 9px', fontSize: 11.5 }}
                        onClick={() => setMovingProject({ ...movingProject, targetGroup: g })}
                      >
                        📁 {g}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
                A pasta <code>{movingProject.project.folderName}</code> será movida fisicamente no disco preservando Git e configurações.
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setMovingProject(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary">
                  Mover pasta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Portas Ativas (Port Killer) */}
      {showPortsModal && (
        <div className="modal-backdrop" onClick={() => setShowPortsModal(false)}>
          <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <Plug size={19} style={{ color: 'var(--accent)' }} />
                <div>
                  <h2>Portas Locais Ativas (Port Killer)</h2>
                  <div style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>
                    Filtre portas do sistema, busque por porta/processo e encerre ou abra no navegador
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <label className="checkbox-row" style={{ fontSize: 11.5, margin: 0, marginRight: 4 }} title="Atualizar lista automaticamente a cada 3 segundos">
                  <input
                    type="checkbox"
                    checked={portsAutoRefresh}
                    onChange={(e) => setPortsAutoRefresh(e.target.checked)}
                  />
                  Auto (3s)
                </label>
                <button type="button" className="btn-secondary" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => refreshPorts(false)}>
                  <RefreshCw size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  Atualizar
                </button>
                <button className="icon-btn" onClick={() => setShowPortsModal(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="ports-toolbar">
              <div className="ports-controls-row">
                <div className="search-box" style={{ flex: 1, minWidth: 200 }}>
                  <Search size={14} />
                  <input
                    type="text"
                    autoFocus
                    placeholder="Buscar por porta (ex: 5173), processo, PID ou projeto..."
                    value={portsSearch}
                    onChange={(e) => setPortsSearch(e.target.value)}
                  />
                  {portsSearch && (
                    <button className="icon-btn" style={{ width: 22, height: 22 }} onClick={() => setPortsSearch('')}>
                      <X size={13} />
                    </button>
                  )}
                </div>

                <select
                  value={portsSort}
                  onChange={(e) => setPortsSort(e.target.value)}
                  style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    borderRadius: 9,
                    padding: '7px 10px',
                    fontSize: 12,
                  }}
                >
                  <option value="relevance">Ordenar: Relevância</option>
                  <option value="port-asc">Ordenar: Porta (Menor → Maior)</option>
                  <option value="port-desc">Ordenar: Porta (Maior → Menor)</option>
                  <option value="name-asc">Ordenar: Processo (A–Z)</option>
                </select>
              </div>

              <div className="ports-controls-row">
                <button
                  type="button"
                  className={`pill-btn ${portsFilter === 'dev' ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => setPortsFilter('dev')}
                >
                  Dev &amp; Projetos ({activePorts.filter((p) => p.category !== 'system' && (portsShowIgnored || !ignoredPortSet.has((p.processName || '').toLowerCase()))).length})
                </button>
                <button
                  type="button"
                  className={`pill-btn ${portsFilter === 'hub' ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => setPortsFilter('hub')}
                >
                  Só do Solario ({activePorts.filter((p) => p.category === 'hub').length})
                </button>
                <button
                  type="button"
                  className={`pill-btn ${portsFilter === 'all' ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => setPortsFilter('all')}
                >
                  Todas ({activePorts.filter((p) => portsShowIgnored || !ignoredPortSet.has((p.processName || '').toLowerCase())).length})
                </button>

                {(appSettings.ignoredPortProcesses || []).length > 0 && (
                  <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
                    <button
                      type="button"
                      className={`pill-btn ${portsShowIgnored ? 'active' : ''}`}
                      style={{ padding: '4px 9px', fontSize: 11.5 }}
                      onClick={() => setPortsShowIgnored((v) => !v)}
                    >
                      {portsShowIgnored ? 'Esconder ocultos' : `Ver ocultos (${appSettings.ignoredPortProcesses.length})`}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '4px 9px', fontSize: 11.5 }}
                      onClick={handleRestorePortProcesses}
                    >
                      Limpar ocultos
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="checklist-list" style={{ maxHeight: 360 }}>
              {portsLoading ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  Verificando portas TCP abertas...
                </div>
              ) : filteredSortedPorts.length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-dim)', fontSize: 13 }}>
                  {activePorts.length === 0
                    ? 'Nenhuma porta local aberta encontrada.'
                    : 'Nenhuma porta corresponde aos filtros/busca atuais. Tente trocar para "Todas".'}
                </div>
              ) : (
                filteredSortedPorts.map((item) => (
                  <div key={`${item.port}-${item.pid}`} className="snippet-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                      <span
                        className="localhost-pill"
                        title={`Abrir http://localhost:${item.port}`}
                        onClick={() => window.projectHub.openUrl(`http://localhost:${item.port}`)}
                      >
                        :{item.port}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{item.processName}</span>
                          {item.category === 'hub' && (
                            <span className="port-cat-badge port-cat-hub">
                              {item.projectName || 'Project Hub'}
                            </span>
                          )}
                          {item.category === 'dev' && (
                            <span className="port-cat-badge port-cat-dev">Dev</span>
                          )}
                          {item.category === 'system' && (
                            <span className="port-cat-badge port-cat-system">Sistema / App</span>
                          )}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>PID {item.pid}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="icon-btn"
                        title={`Abrir http://localhost:${item.port} no navegador`}
                        onClick={() => window.projectHub.openUrl(`http://localhost:${item.port}`)}
                      >
                        <ExternalLink size={14} />
                      </button>
                      {item.processName && item.processName !== 'Desconhecido' && !ignoredPortSet.has(item.processName.toLowerCase()) && (
                        <button
                          type="button"
                          className="icon-btn"
                          title={`Ocultar "${item.processName}" desta lista`}
                          onClick={() => handleHidePortProcess(item.processName)}
                        >
                          <EyeOff size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '5px 11px', fontSize: 12, color: '#fda4af', borderColor: 'rgba(244,63,94,0.35)' }}
                        onClick={async () => {
                          const res = await window.projectHub.killPortPid(item.pid);
                          if (res.ok) {
                            showToast(`Processo ${item.processName} (:${item.port}) encerrado!`);
                            refreshPorts(false);
                          } else {
                            showToast(`Erro ao encerrar: ${res.error}`);
                          }
                        }}
                      >
                        Encerrar (Kill)
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--text-dim)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="port-cat-badge port-cat-hub">Solario</span>
                <span>Iniciado pelo Hub</span>
                <span className="port-cat-badge port-cat-dev">Dev</span>
                <span>Node / Python / Docker / DB</span>
                <span className="port-cat-badge port-cat-system">Sistema / App</span>
                <span>Oculto por padrão</span>
              </div>
              <span>Clique em :PORTA para abrir no navegador</span>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Sync de Workspace na Nuvem (Multi-PC) */}
      {showSyncModal && (
        <div className="modal-backdrop" onClick={() => setShowSyncModal(false)}>
          <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <Cloud size={19} style={{ color: 'var(--accent)' }} />
                <div>
                  <h2>Sync de Workspace na Nuvem (Multi-PC)</h2>
                  <div style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>
                    Usa um repositório privado automático (<code>projecthub-sync</code>) na sua conta do GitHub
                  </div>
                </div>
              </div>
              <button className="icon-btn" onClick={() => setShowSyncModal(false)}>
                <X size={18} />
              </button>
            </div>

            {!appSettings.githubToken ? (
              <div className="setting-card">
                <h3>Conecte o GitHub primeiro</h3>
                <p className="setting-hint">
                  Para sincronizar seus projetos entre 2 PCs pela nuvem, conecte seu Token do GitHub em Configurações → Git & GitHub.
                </p>
                <div style={{ marginTop: 6 }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      setShowSyncModal(false);
                      setSettingsTab('github');
                      setShowSettingsModal(true);
                    }}
                  >
                    Ir para Configurações do GitHub
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="setting-card">
                    <h3>1. Enviar este PC para a Nuvem</h3>
                    <p className="setting-hint">
                      Salva a lista de todos os seus projetos com GitHub + identidade visual, tarefas, links e comandos em <code>projecthub-sync</code>.
                    </p>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={syncBusy}
                      style={{ marginTop: 6 }}
                      onClick={handleSyncPush}
                    >
                      {syncBusy ? 'Enviando...' : 'Salvar Workspace na Nuvem'}
                    </button>
                  </div>

                  <div className="setting-card">
                    <h3>2. Restaurar no Outro PC</h3>
                    <p className="setting-hint">
                      Lê seu backup da nuvem, mostra o que falta nesta pasta e clona tudo automaticamente em 1 clique!
                    </p>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={syncBusy}
                      style={{ marginTop: 6 }}
                      onClick={handleSyncPreview}
                    >
                      {syncBusy ? 'Buscando...' : 'Verificar Backup na Nuvem'}
                    </button>
                  </div>
                </div>

                {syncPreview && (
                  <div className="setting-card">
                    <h3>
                      Backup encontrado ({syncPreview.workspaceName}) —{' '}
                      {new Date(syncPreview.updatedAt).toLocaleString('pt-BR')}
                    </h3>
                    <p className="setting-hint">
                      <strong>{syncPreview.missing.length}</strong> projeto(s) novos para clonar •{' '}
                      <strong>{syncPreview.existing.length}</strong> já existem nesta pasta (serão atualizados com pull).
                    </p>

                    {syncPreview.missing.length > 0 && (
                      <div className="links-row" style={{ marginTop: 4 }}>
                        {syncPreview.missing.map((m) => (
                          <span key={m.folderName} className="tag-badge" style={{ color: '#67e8f9' }}>
                            + Clonar: {m.folderName}
                          </span>
                        ))}
                      </div>
                    )}

                    {syncPreview.nonGitFolders?.length > 0 && (
                      <p className="setting-hint" style={{ marginTop: 6, color: '#fbbf24' }}>
                        Obs: {syncPreview.nonGitFolders.length} pasta(s) do outro PC não tinham Git ({syncPreview.nonGitFolders.join(', ')}).
                      </p>
                    )}

                    <div style={{ marginTop: 10 }}>
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={syncBusy}
                        onClick={handleSyncRestore}
                      >
                        {syncBusy
                          ? 'Clonando e restaurando...'
                          : `Clonar ${syncPreview.missing.length} e Sincronizar Tudo`}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Dayflow Hub Integrado */}
      {showDayflowModal && (
        <div className="modal-backdrop" onClick={() => setShowDayflowModal(false)}>
          <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Timer size={20} style={{ color: '#34d399' }} />
                <div>
                  <h2>Dayflow Integrado</h2>
                  <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                    {dayflowUser
                      ? `Conectado como ${dayflowUser.displayName || dayflowUser.email}`
                      : 'Rotinas flexíveis, blocos de tempo e metas sincronizadas'}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="pill-btn"
                  style={{ padding: '5px 10px', fontSize: 12 }}
                  onClick={() => window.projectHub.openUrl('https://daflow-dun.vercel.app')}
                >
                  <ExternalLink size={13} /> Abrir Dayflow Web
                </button>
                <button className="icon-btn" onClick={() => setShowDayflowModal(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            {!dayflowUser ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="setting-card">
                  <h3>O que é o Dayflow?</h3>
                  <p className="setting-hint">
                    O <strong>Dayflow</strong> é o seu gerenciador de rotinas flexíveis, blocos de tempo reais, metas/sprints e streak diário — sincronizado em tempo real entre PC e celular via Firebase.
                  </p>
                </div>

                <div className="setting-card">
                  <h3>Como funciona a integração com o Solario?</h3>
                  <ul style={{ paddingLeft: 18, fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.7 }}>
                    <li>
                      <strong>Foco em 1 clique:</strong> cada card de projeto ganha um botão <code>Focar</code> que inicia um cronômetro real salvo direto no seu Dayflow.
                    </li>
                    <li>
                      <strong>Checklist → Rotina de Hoje:</strong> envie qualquer tarefa pendente de um projeto direto para os blocos do seu dia no Dayflow.
                    </li>
                    <li>
                      <strong>Painel completo aqui dentro:</strong> acompanhe seus blocos de hoje, registros de tempo, metas e streak sem precisar sair do Hub.
                    </li>
                  </ul>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={dayflowLoggingIn}
                    onClick={async () => {
                      setDayflowLoggingIn(true);
                      try {
                        await signInDayflowGoogle();
                        showToast('Conectado ao Dayflow com sucesso!');
                      } catch (err) {
                        showToast(`Erro no popup (${err.code || err.message}). Tente "Login na mesma janela".`);
                      } finally {
                        setDayflowLoggingIn(false);
                      }
                    }}
                  >
                    {dayflowLoggingIn ? 'Abrindo Google...' : 'Conectar com Google (Popup)'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={dayflowLoggingIn}
                    onClick={async () => {
                      setDayflowLoggingIn(true);
                      try {
                        await signInDayflowGoogleRedirect();
                      } catch (err) {
                        showToast(`Erro no login: ${err.message}`);
                        setDayflowLoggingIn(false);
                      }
                    }}
                  >
                    Login na mesma janela
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="summary-bar" style={{ marginBottom: 14 }}>
                  <div className="summary-card">
                    <div>
                      <div className="summary-label">Focado Hoje</div>
                      <div className="summary-value" style={{ color: '#34d399' }}>
                        {dayflowData.todayMinutes} min
                      </div>
                    </div>
                    <Timer size={18} style={{ color: '#34d399' }} />
                  </div>
                  <div className="summary-card">
                    <div>
                      <div className="summary-label">Blocos de Hoje</div>
                      <div className="summary-value">
                        {dayflowData.dayBlocks.filter((b) => b.status === 'done').length}/{dayflowData.dayBlocks.length}
                      </div>
                    </div>
                    <CheckSquare size={18} style={{ color: 'var(--accent)' }} />
                  </div>
                  <div className="summary-card">
                    <div>
                      <div className="summary-label">
                        Streak • {dayflowData.freezes > 0 ? `❄️ ${dayflowData.freezes} escudo(s)` : `próx ❄️ em ${dayflowData.nextFreezeIn}d`}
                      </div>
                      <div className="summary-value" style={{ color: '#fbbf24' }}>
                        🔥 {dayflowData.streak}d {dayflowData.freezes > 0 ? '❄️' : ''}
                      </div>
                    </div>
                    <Sparkles size={18} style={{ color: '#fbbf24' }} />
                  </div>
                </div>

                <div className="tabs-bar">
                  <button
                    type="button"
                    className={`tab-btn ${dayflowTab === 'today' ? 'active' : ''}`}
                    onClick={() => setDayflowTab('today')}
                  >
                    <CheckSquare size={14} /> Hoje ({dayflowData.dayBlocks.length})
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${dayflowTab === 'logs' ? 'active' : ''}`}
                    onClick={() => setDayflowTab('logs')}
                  >
                    <Timer size={14} /> Registros ({dayflowData.todayLogs.length})
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${dayflowTab === 'notes' ? 'active' : ''}`}
                    onClick={() => setDayflowTab('notes')}
                  >
                    <FileText size={14} /> Notas ({dayflowData.notes.length})
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${dayflowTab === 'goals' ? 'active' : ''}`}
                    onClick={() => setDayflowTab('goals')}
                  >
                    <Sparkles size={14} /> Metas & Conta ({dayflowData.goals.length})
                  </button>
                </div>

                {dayflowTab === 'today' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <form
                      className="checklist-add"
                      style={{ marginBottom: 4 }}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!newDayflowBlockTitle.trim()) return;
                        await addQuickDayflowBlock(dayflowUser.uid, newDayflowBlockTitle, dayflowCategory, 30);
                        setNewDayflowBlockTitle('');
                        showToast('Bloco adicionado ao seu dia no Dayflow!');
                      }}
                    >
                      <input
                        type="text"
                        placeholder="Adicionar bloco rápido para hoje no Dayflow..."
                        value={newDayflowBlockTitle}
                        onChange={(e) => setNewDayflowBlockTitle(e.target.value)}
                      />
                      <button type="submit" className="btn-primary">
                        + Bloco
                      </button>
                    </form>

                    <div className="checklist-list" style={{ maxHeight: 300 }}>
                      {dayflowData.dayBlocks.length === 0 ? (
                        <div style={{ padding: 14, fontSize: 12.5, color: 'var(--text-dim)' }}>
                          Nenhum bloco cadastrado para hoje no Dayflow.
                        </div>
                      ) : (
                        dayflowData.dayBlocks.map((blk) => {
                          const isDone = blk.status === 'done';
                          const isActive = dayflowData.activeSession?.blockId === blk.id;
                          return (
                            <div key={blk.id} className={`checklist-item ${isDone ? 'done' : ''}`}>
                              <input
                                type="checkbox"
                                checked={isDone}
                                onChange={() => toggleDayflowBlockDone(dayflowUser.uid, blk.id)}
                              />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div>{blk.title}</div>
                                <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>
                                  {blk.category} • {blk.plannedMinutes || 0} min
                                </div>
                              </div>
                              <button
                                type="button"
                                className="pill-btn"
                                style={{ padding: '4px 9px', fontSize: 11.5 }}
                                onClick={async () => {
                                  if (isActive) {
                                    await stopDayflowFocus(dayflowUser.uid);
                                    showToast('Sessão encerrada e salva no Dayflow!');
                                  } else {
                                    await startDayflowFocus(dayflowUser.uid, blk.title, blk.category || dayflowCategory, blk.id);
                                    showToast(`Focando em: ${blk.title}`);
                                  }
                                }}
                              >
                                {isActive ? <Square size={11} /> : <Play size={11} />}
                                {isActive ? 'Parar' : 'Focar'}
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {dayflowTab === 'logs' && (
                  <div className="checklist-list" style={{ maxHeight: 320 }}>
                    {dayflowData.todayLogs.length === 0 ? (
                      <div style={{ padding: 14, fontSize: 12.5, color: 'var(--text-dim)' }}>
                        Nenhum registro de foco concluído hoje ainda.
                      </div>
                    ) : (
                      dayflowData.todayLogs.map((lg) => (
                        <div key={lg.id} className="checklist-item">
                          <Timer size={14} style={{ color: '#34d399', flexShrink: 0 }} />
                          <div style={{ flex: 1 }}>
                            <div>{lg.title}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>
                              {lg.category} •{' '}
                              {lg.startTime
                                ? new Date(lg.startTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
                                : ''}
                            </div>
                          </div>
                          <strong style={{ fontSize: 12.5, color: '#34d399' }}>
                            {Math.max(1, Math.round((lg.durationSeconds || 0) / 60))} min
                          </strong>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {dayflowTab === 'notes' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <form
                      style={{ display: 'flex', flexDirection: 'column', gap: 7 }}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!newNoteTitle.trim() && !newNoteBody.trim()) return;
                        await addDayflowNote(dayflowUser.uid, newNoteTitle, newNoteBody);
                        setNewNoteTitle('');
                        setNewNoteBody('');
                        showToast('Nota sincronizada com o Dayflow!');
                      }}
                    >
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          type="text"
                          placeholder="Título da nota..."
                          value={newNoteTitle}
                          onChange={(e) => setNewNoteTitle(e.target.value)}
                          style={{
                            flex: 1,
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border)',
                            borderRadius: 9,
                            padding: '8px 11px',
                            fontSize: 12.5,
                          }}
                        />
                        <button type="submit" className="btn-primary">
                          + Nota
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Escreva um lembrete rápido (aparece no Dayflow do celular)..."
                        value={newNoteBody}
                        onChange={(e) => setNewNoteBody(e.target.value)}
                        style={{
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                          borderRadius: 9,
                          padding: '8px 11px',
                          fontSize: 12.5,
                        }}
                      />
                    </form>

                    <div className="checklist-list" style={{ maxHeight: 240 }}>
                      {dayflowData.notes.length === 0 ? (
                        <div style={{ padding: 12, fontSize: 12.5, color: 'var(--text-dim)' }}>
                          Nenhuma nota sincronizada ainda.
                        </div>
                      ) : (
                        dayflowData.notes.map((n) => (
                          <div key={n.id} className="checklist-item" style={{ alignItems: 'flex-start' }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontWeight: 600, fontSize: 13 }}>{n.title || 'Nota'}</div>
                              <div style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'pre-wrap' }}>
                                {n.content || n.body || ''}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Excluir nota"
                              onClick={() => deleteDayflowNote(dayflowUser.uid, n.id)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {dayflowTab === 'goals' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="checklist-list" style={{ maxHeight: 200 }}>
                      {dayflowData.goals.length === 0 ? (
                        <div style={{ padding: 10, fontSize: 12.5, color: 'var(--text-dim)' }}>
                          Nenhuma meta cadastrada no Dayflow ainda.
                        </div>
                      ) : (
                        dayflowData.goals.map((g) => (
                          <div key={g.id} className="checklist-item">
                            <Sparkles size={14} style={{ color: '#fbbf24', flexShrink: 0 }} />
                            <div style={{ flex: 1 }}>
                              <div>{g.title || g.name || 'Meta'}</div>
                              {g.targetDate && (
                                <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>Prazo: {g.targetDate}</div>
                              )}
                            </div>
                            <span className="tag-badge">{g.status || 'ativa'}</span>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="setting-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                          <span>Categoria padrão:</span>
                          <select
                            value={dayflowCategory}
                            onChange={(e) => setDayflowCategory(e.target.value)}
                            style={{
                              background: 'var(--bg-input)',
                              border: '1px solid var(--border)',
                              borderRadius: 8,
                              padding: '5px 9px',
                              fontSize: 12,
                            }}
                          >
                            <option value="projetos">Projetos</option>
                            <option value="estudos">Estudos</option>
                            <option value="trabalho">Trabalho</option>
                            <option value="pessoal">Pessoal</option>
                          </select>
                        </div>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={async () => {
                            await signOutDayflow();
                            showToast('Desconectado do Dayflow.');
                          }}
                        >
                          Sair da conta
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Atividade Dev (Heatmap) */}
      {showActivityModal && (() => {
        const cells = [];
        const today = new Date();
        for (let i = 111; i >= 0; i -= 1) {
          const d = new Date(today);
          d.setDate(today.getDate() - i);
          const iso = d.toISOString().slice(0, 10);
          const count = activityData?.days?.[iso] || 0;
          const lvl = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4;
          cells.push({
            iso,
            label: `${d.toLocaleDateString('pt-BR')}: ${count} ${count === 1 ? 'commit' : 'commits'}`,
            lvl,
          });
        }
        const maxProjCommits = activityData?.byProject?.[0]?.commits || 1;

        return (
          <div className="modal-backdrop" onClick={() => setShowActivityModal(false)}>
            <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <Activity size={19} style={{ color: 'var(--accent)' }} />
                  <div>
                    <h2>Atividade Dev (Últimas 16 semanas)</h2>
                    {activityData?.onlyMine && activityData?.authorLabel && (
                      <div style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>
                        Filtrando apenas seus commits ({activityData.authorLabel})
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`pill-btn ${activityModalTab === 'commits' ? 'active' : ''}`}
                    style={{ padding: '5px 10px', fontSize: 11.5 }}
                    onClick={() => setActivityModalTab('commits')}
                  >
                    Commits (Heatmap)
                  </button>
                  <button
                    type="button"
                    className={`pill-btn ${activityModalTab === 'time' ? 'active' : ''}`}
                    style={{ padding: '5px 10px', fontSize: 11.5 }}
                    onClick={() => setActivityModalTab('time')}
                  >
                    <Clock size={12} /> Tempo por Projeto
                  </button>
                  {activityModalTab === 'commits' ? (
                    <button
                      type="button"
                      className={`pill-btn ${activityOnlyMine ? 'active' : ''}`}
                      style={{ padding: '5px 10px', fontSize: 11.5 }}
                      onClick={() => {
                        const next = !activityOnlyMine;
                        setActivityOnlyMine(next);
                        openActivityModal(next, timeReportDays);
                      }}
                    >
                      {activityOnlyMine ? 'Só meus commits' : 'Todos do time'}
                    </button>
                  ) : (
                    <select
                      value={timeReportDays}
                      onChange={(e) => {
                        const d = Number(e.target.value) || 30;
                        setTimeReportDays(d);
                        window.projectHub.getProjectTimeReport(d).then((r) => {
                          if (r) setTimeReport(r);
                        });
                      }}
                      style={{
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        padding: '4px 9px',
                        fontSize: 11.5,
                      }}
                    >
                      <option value={7}>Últimos 7 dias</option>
                      <option value={30}>Últimos 30 dias</option>
                      <option value={90}>Últimos 90 dias</option>
                    </select>
                  )}
                  <button className="icon-btn" onClick={() => setShowActivityModal(false)}>
                    <X size={18} />
                  </button>
                </div>
              </div>

              {activityModalTab === 'time' ? (() => {
                const cutoffMs = Date.now() - timeReportDays * 24 * 60 * 60 * 1000;
                const dayflowByProject = {};
                let totalDayflowSeconds = 0;

                if (dayflowUser && Array.isArray(dayflowData.recentLogs)) {
                  for (const lg of dayflowData.recentLogs) {
                    const ts = Number(lg.startTime || lg.createdAt || 0);
                    if (ts < cutoffMs) continue;
                    const dur = Number(lg.durationSeconds) || 0;
                    const titleLow = String(lg.title || '').toLowerCase();
                    const matched = projects.find(
                      (p) =>
                        titleLow.includes(p.displayName.toLowerCase()) ||
                        titleLow.includes(p.folderName.toLowerCase())
                    );
                    if (matched) {
                      dayflowByProject[matched.id] = (dayflowByProject[matched.id] || 0) + dur;
                      totalDayflowSeconds += dur;
                    }
                  }
                }

                const fmtDur = (sec) => {
                  const totalMins = Math.round((sec || 0) / 60);
                  if (totalMins < 1) return `${sec || 0}s`;
                  const h = Math.floor(totalMins / 60);
                  const m = totalMins % 60;
                  return h > 0 ? `${h}h ${m}m` : `${m}m`;
                };

                const allIds = new Set([
                  ...Object.keys(timeReport.runnerByProject || {}),
                  ...Object.keys(dayflowByProject),
                ]);

                const rows = [...allIds]
                  .map((id) => {
                    const p = projects.find((pr) => pr.id === id);
                    const runnerSec = timeReport.runnerByProject?.[id] || 0;
                    const focusSec = dayflowByProject[id] || 0;
                    return {
                      id,
                      name: p ? p.displayName : id,
                      color: p?.color || 'var(--accent)',
                      runnerSec,
                      focusSec,
                      totalSec: runnerSec + focusSec,
                    };
                  })
                  .filter((r) => r.totalSec > 0)
                  .sort((a, b) => b.totalSec - a.totalSec);

                const maxSec = rows[0]?.totalSec || 1;
                const grandTotalSec = (timeReport.totalRunnerSeconds || 0) + totalDayflowSeconds;

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="summary-bar" style={{ marginBottom: 0 }}>
                      <div className="summary-card">
                        <div>
                          <div className="summary-label">Total ({timeReportDays}d)</div>
                          <div className="summary-value">{fmtDur(grandTotalSec)}</div>
                        </div>
                        <Clock size={20} style={{ color: 'var(--accent)' }} />
                      </div>
                      <div className="summary-card">
                        <div>
                          <div className="summary-label">Servidores (Passivo)</div>
                          <div className="summary-value">{fmtDur(timeReport.totalRunnerSeconds || 0)}</div>
                        </div>
                        <Terminal size={20} style={{ color: '#60a5fa' }} />
                      </div>
                      <div className="summary-card">
                        <div>
                          <div className="summary-label">Foco Dayflow</div>
                          <div className="summary-value">{fmtDur(totalDayflowSeconds)}</div>
                        </div>
                        <Timer size={20} style={{ color: '#34d399' }} />
                      </div>
                    </div>

                    <div className="setting-card">
                      <h3>Tempo Investido por Projeto</h3>
                      {rows.length === 0 ? (
                        <div style={{ padding: 14, fontSize: 12.5, color: 'var(--text-dim)' }}>
                          Ainda não há sessões registradas nos últimos {timeReportDays} dias. O Solario passa a registrar automaticamente sempre que um servidor ficar rodando por 5+ segundos.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
                          {rows.map((r) => (
                            <div key={r.id} className="activity-bar-row">
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, gap: 8 }}>
                                <span style={{ fontWeight: 600 }}>{r.name}</span>
                                <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                                  {r.runnerSec > 0 ? `Runner: ${fmtDur(r.runnerSec)}` : ''}
                                  {r.runnerSec > 0 && r.focusSec > 0 ? ' • ' : ''}
                                  {r.focusSec > 0 ? `Foco: ${fmtDur(r.focusSec)}` : ''}
                                  {' • '}
                                  <strong style={{ color: 'var(--text)' }}>{fmtDur(r.totalSec)}</strong>
                                </span>
                              </div>
                              <div className="progress-track">
                                <div
                                  className="progress-fill"
                                  style={{
                                    width: `${Math.max(4, Math.round((r.totalSec / maxSec) * 100))}%`,
                                    background: r.color,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })() : activityLoading || !activityData ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                  Analisando histórico Git dos seus projetos...
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="summary-bar" style={{ marginBottom: 0 }}>
                    <div className="summary-card">
                      <div>
                        <div className="summary-label">Total de Commits</div>
                        <div className="summary-value">{activityData.totalCommits}</div>
                      </div>
                      <GitCommitHorizontal size={20} style={{ color: 'var(--accent)' }} />
                    </div>
                    <div className="summary-card">
                      <div>
                        <div className="summary-label">Dias Ativos</div>
                        <div className="summary-value">{activityData.activeDays}</div>
                      </div>
                      <Activity size={20} style={{ color: '#34d399' }} />
                    </div>
                    <div className="summary-card">
                      <div>
                        <div className="summary-label">
                          Streak Atual {activityData.freezeUsed ? '• ❄️ 1 dia protegido' : ''}
                        </div>
                        <div className="summary-value">
                          {activityData.streak}d {activityData.freezeUsed ? '❄️' : ''}
                        </div>
                      </div>
                      <Sparkles size={20} style={{ color: '#fbbf24' }} />
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8 }}>
                      Heatmap de Commits (passe o mouse nos quadradinhos)
                    </div>
                    <div className="heatmap-wrap">
                      <div className="heatmap-grid">
                        {cells.map((c) => (
                          <div key={c.iso} className={`heatmap-cell lvl-${c.lvl}`} title={c.label} />
                        ))}
                      </div>
                    </div>
                  </div>

                  {activityData.byProject.length > 0 && (
                    <div className="setting-card">
                      <h3>Projetos mais ativos no período</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 4 }}>
                        {activityData.byProject.map((bp) => (
                          <div key={bp.id} className="activity-bar-row">
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                              <span>{bp.name}</span>
                              <strong style={{ color: 'var(--text-muted)' }}>{bp.commits} commits</strong>
                            </div>
                            <div className="progress-track">
                              <div
                                className="progress-fill"
                                style={{
                                  width: `${Math.round((bp.commits / maxProjCommits) * 100)}%`,
                                  background: bp.color,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Modal: Painel de Snippets & Comandos Rápidos */}
      {showSnippetsModal && (() => {
        const snippets = appSettings.snippets || DEFAULT_SNIPPETS;
        const categories = ['Todos', ...new Set(snippets.map((s) => s.category))];
        const q = snippetSearch.trim().toLowerCase();
        const visibleSnippets = snippets.filter((s) => {
          if (snippetFilter !== 'Todos' && s.category !== snippetFilter) return false;
          if (!q) return true;
          return s.title.toLowerCase().includes(q) || s.command.toLowerCase().includes(q);
        });
        const targetProj = activeProjects.find((p) => p.id === snippetTargetProjId);

        const saveSnippets = (next) => updateSettings({ snippets: next });

        return (
          <div className="modal-backdrop" onClick={() => setShowSnippetsModal(false)}>
            <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <Bookmark size={19} style={{ color: 'var(--accent)' }} />
                  <h2>Comandos Rápidos</h2>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className={`pill-btn ${showAddSnippet ? 'active' : ''}`}
                    style={{ padding: '5px 10px', fontSize: 12 }}
                    onClick={() => setShowAddSnippet((v) => !v)}
                  >
                    <Plus size={13} /> Novo
                  </button>
                  <button className="icon-btn" onClick={() => setShowSnippetsModal(false)}>
                    <X size={18} />
                  </button>
                </div>
              </div>

              {showAddSnippet && (
                <form
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '100px 1fr 1fr auto',
                    gap: 8,
                    padding: 10,
                    marginBottom: 12,
                    borderRadius: 10,
                    background: 'rgba(99, 102, 241, 0.08)',
                    border: '1px solid rgba(99, 102, 241, 0.25)',
                  }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newSnippet.title.trim() || !newSnippet.command.trim()) return;
                    saveSnippets([
                      {
                        id: `sn-${Date.now()}`,
                        category: newSnippet.category.trim() || 'Outros',
                        title: newSnippet.title.trim(),
                        command: newSnippet.command.trim(),
                      },
                      ...snippets,
                    ]);
                    setNewSnippet({ title: '', category: newSnippet.category, command: '' });
                    setShowAddSnippet(false);
                    showToast('Comando salvo!');
                  }}
                >
                  <input
                    type="text"
                    placeholder="Categoria"
                    value={newSnippet.category}
                    onChange={(e) => setNewSnippet({ ...newSnippet, category: e.target.value })}
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, padding: '7px 9px', fontSize: 12 }}
                  />
                  <input
                    type="text"
                    placeholder="Descrição (ex: Ver status)"
                    value={newSnippet.title}
                    onChange={(e) => setNewSnippet({ ...newSnippet, title: e.target.value })}
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, padding: '7px 9px', fontSize: 12 }}
                  />
                  <input
                    type="text"
                    placeholder="Comando (ex: git status)"
                    value={newSnippet.command}
                    onChange={(e) => setNewSnippet({ ...newSnippet, command: e.target.value })}
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, padding: '7px 9px', fontSize: 12, fontFamily: 'Consolas, monospace' }}
                  />
                  <button type="submit" className="btn-primary" style={{ padding: '7px 12px', fontSize: 12 }}>
                    Salvar
                  </button>
                </form>
              )}

              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
                <div className="search-box" style={{ minWidth: 0 }}>
                  <Search size={14} />
                  <input
                    type="text"
                    placeholder="Buscar comando (ex: pull, branch, venv, deploy)..."
                    value={snippetSearch}
                    onChange={(e) => setSnippetSearch(e.target.value)}
                    style={{ padding: '7px 12px 7px 34px', fontSize: 12.5 }}
                  />
                </div>
                <select
                  value={snippetTargetProjId}
                  title="Projeto alvo ao clicar em Rodar"
                  onChange={(e) => setSnippetTargetProjId(e.target.value)}
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                    borderRadius: 9,
                    padding: '7px 10px',
                    fontSize: 12,
                    maxWidth: 180,
                  }}
                >
                  {activeProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      Rodar em: {p.displayName}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`pill-btn ${snippetFilter === cat ? 'active' : ''}`}
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    onClick={() => setSnippetFilter(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 360, overflowY: 'auto' }}>
                {visibleSnippets.map((sn) => (
                  <div key={sn.id} className="snippet-row">
                    <div className="snippet-main">
                      <div className="snippet-title-line">
                        <span className="tag-badge" style={{ padding: '1px 6px', fontSize: 10.5 }}>
                          {sn.category}
                        </span>
                        <span>{sn.title}</span>
                      </div>
                      <div className="snippet-code-inline" title={sn.command}>
                        {sn.command}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="tool-icon-btn"
                        title="Copiar comando"
                        onClick={async () => {
                          await navigator.clipboard.writeText(sn.command);
                          showToast('Comando copiado!');
                        }}
                      >
                        <Copy size={13} />
                      </button>
                      {targetProj && (
                        <button
                          type="button"
                          className="tool-icon-btn"
                          title={`Rodar em ${targetProj.displayName}`}
                          onClick={() => {
                            window.projectHub.runProjectCommand(targetProj.path, sn.command);
                            showToast(`Rodando em ${targetProj.displayName}...`);
                          }}
                        >
                          <Play size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 28, height: 28 }}
                        title="Remover comando"
                        onClick={() => saveSnippets(snippets.filter((x) => x.id !== sn.id))}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {appSettings.snippets && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '5px 10px', fontSize: 11.5 }}
                    onClick={() => {
                      updateSettings({ snippets: null });
                      showToast('Lista padrão de comandos restaurada!');
                    }}
                  >
                    Restaurar padrões
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Command Palette (Ctrl+K) */}
      {showPalette && (
        <div className="modal-backdrop" onClick={() => setShowPalette(false)}>
          <div className="palette-box" onClick={(e) => e.stopPropagation()}>
            <div className="palette-input-row">
              <Search size={18} style={{ color: 'var(--accent)' }} />
              <input
                type="text"
                autoFocus
                placeholder="Ir para projeto... (Enter: Antigravity | Shift+Enter: VS Code)"
                value={paletteQuery}
                onChange={(e) => {
                  setPaletteQuery(e.target.value);
                  setPaletteIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setPaletteIndex((i) => Math.min(i + 1, Math.max(paletteMatches.length - 1, 0)));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setPaletteIndex((i) => Math.max(i - 1, 0));
                  } else if (e.key === 'Enter' && paletteMatches[paletteIndex]) {
                    e.preventDefault();
                    const p = paletteMatches[paletteIndex];
                    if (e.shiftKey) window.projectHub.openVSCode(p.path);
                    else window.projectHub.openAntigravity(p.path);
                    setShowPalette(false);
                  }
                }}
              />
              <button className="icon-btn" onClick={() => setShowPalette(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="palette-results">
              {(() => {
                const q = paletteQuery.trim().toLowerCase();
                const globalActions = [
                  { id: 'act-ports', label: 'Portas Locais Ativas (Port Killer)', keys: 'portas killer tcp', icon: Plug, run: openPortsModal },
                  { id: 'act-routines', label: 'Rotinas & Stacks Interligadas', keys: 'rotinas stack multi', icon: Workflow, run: () => setShowRoutinesModal(true) },
                  { id: 'act-activity', label: 'Atividade Dev & Tempo por Projeto', keys: 'atividade commits heatmap tempo horas', icon: Activity, run: () => openActivityModal(activityOnlyMine) },
                  { id: 'act-snippets', label: 'Comandos Rápidos & Snippets', keys: 'comandos snippets', icon: Bookmark, run: () => setShowSnippetsModal(true) },
                  { id: 'act-dayflow', label: 'Dayflow (Foco, Blocos & Metas)', keys: 'dayflow foco pomodoro', icon: Timer, run: () => setShowDayflowModal(true) },
                  { id: 'act-settings', label: 'Configurações do Solario', keys: 'configuracoes tema github solario', icon: Settings, run: () => setShowSettingsModal(true) },
                ].filter((a) => !q || a.label.toLowerCase().includes(q) || a.keys.includes(q));

                return (
                  <>
                    {paletteMatches.length === 0 && globalActions.length === 0 ? (
                      <div style={{ padding: 20, textAlign: 'center', fontSize: 13, color: 'var(--text-dim)' }}>
                        Nenhum projeto ou ferramenta encontrada.
                      </div>
                    ) : (
                      <>
                        {paletteMatches.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`palette-item ${idx === paletteIndex ? 'selected' : ''}`}
                    onMouseEnter={() => setPaletteIndex(idx)}
                    onClick={() => {
                      window.projectHub.openAntigravity(p.path);
                      setShowPalette(false);
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <div className="project-row-icon" style={{ '--card-color': p.color, width: 30, height: 30, fontSize: 16 }}>
                        <ProjectIcon icon={p.icon} alt={p.displayName} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{p.displayName}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>
                          {p.groupName ? `📁 ${p.groupName} / ${p.folderName}` : p.folderName}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 5 }} onClick={(e) => e.stopPropagation()}>
                      <button
                        className="pill-btn"
                        style={{ padding: '4px 8px', fontSize: 11 }}
                        onClick={() => {
                          window.projectHub.openVSCode(p.path);
                          setShowPalette(false);
                        }}
                      >
                        VS Code
                      </button>
                      <button
                        className="pill-btn"
                        style={{ padding: '4px 8px', fontSize: 11 }}
                        onClick={() => {
                          window.projectHub.openTerminal(p.path);
                          setShowPalette(false);
                        }}
                      >
                        Terminal
                      </button>
                      <button
                        className="pill-btn"
                        style={{ padding: '4px 8px', fontSize: 11 }}
                        onClick={() => {
                          setShowPalette(false);
                          openDetails(p, 'overview');
                        }}
                      >
                        Detalhes
                      </button>
                    </div>
                  </div>
                        ))}
                        {globalActions.length > 0 && (
                          <div style={{ borderTop: '1px solid var(--border)', marginTop: 6, paddingTop: 6 }}>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-dim)', padding: '2px 10px 4px', textTransform: 'uppercase' }}>
                              Ferramentas do Hub
                            </div>
                            {globalActions.slice(0, q ? 6 : 4).map((act) => {
                              const ActIcon = act.icon;
                              return (
                                <div
                                  key={act.id}
                                  className="palette-item"
                                  onClick={() => {
                                    setShowPalette(false);
                                    act.run();
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <ActIcon size={15} style={{ color: 'var(--accent)' }} />
                                    <span style={{ fontSize: 13 }}>{act.label}</span>
                                  </div>
                                  <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>Abrir</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}
                  </>
                );
              })()}
            </div>

            <div className="palette-hint">
              <span>↑↓ navegar • Enter abrir no Antigravity • Shift+Enter abrir no VS Code</span>
              <button
                type="button"
                className="pill-btn"
                style={{ padding: '2px 8px', fontSize: 11 }}
                onClick={() => {
                  setShowPalette(false);
                  setShowRoutinesModal(true);
                }}
              >
                <Workflow size={11} /> Rotinas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Rotinas & Stacks Interligadas (Multi-Projeto) */}
      {showRoutinesModal && (
        <div className="modal-backdrop" onClick={() => setShowRoutinesModal(false)}>
          <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <Workflow size={19} style={{ color: 'var(--accent)' }} />
                <div>
                  <h2>Rotinas &amp; Stacks Interligadas</h2>
                  <div style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>
                    Ligue vários projetos em sequência (ex: Backend na porta 3000 → Frontend) em 1 clique
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {!editingRoutine && (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: '6px 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    onClick={() =>
                      setEditingRoutine({
                        id: `rtn-${Date.now()}`,
                        name: '',
                        openEditors: false,
                        steps: [
                          {
                            id: `stp-${Date.now()}`,
                            projectId: activeProjects[0]?.id || '',
                            command: getDefaultStartCommand(activeProjects[0]) || '',
                            waitPort: '',
                            waitMs: 1000,
                            openUrl: false,
                          },
                        ],
                      })
                    }
                  >
                    <Plus size={14} /> Nova Rotina
                  </button>
                )}
                <button className="icon-btn" onClick={() => setShowRoutinesModal(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            {editingRoutine ? (
              <form onSubmit={handleSaveRoutine} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Nome da Rotina</label>
                  <input
                    type="text"
                    placeholder="Ex: E-commerce Completo (API + Web)"
                    value={editingRoutine.name}
                    onChange={(e) => setEditingRoutine((prev) => ({ ...prev, name: e.target.value }))}
                  />
                </div>

                <label className="checkbox-row" style={{ fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(editingRoutine.openEditors)}
                    onChange={(e) => setEditingRoutine((prev) => ({ ...prev, openEditors: e.target.checked }))}
                  />
                  Abrir o editor principal de cada projeto automaticamente ao iniciar a rotina
                </label>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label style={{ margin: 0 }}>Ordem de execução (Passos)</label>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() =>
                        setEditingRoutine((prev) => ({
                          ...prev,
                          steps: [
                            ...(prev.steps || []),
                            {
                              id: `stp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                              projectId: activeProjects[0]?.id || '',
                              command: getDefaultStartCommand(activeProjects[0]) || '',
                              waitPort: '',
                              waitMs: 0,
                              openUrl: false,
                            },
                          ],
                        }))
                      }
                    >
                      + Passo
                    </button>
                  </div>

                  <div className="routine-steps-header">
                    <span>Projeto</span>
                    <span>Comando</span>
                    <span title="Espera essa porta TCP responder antes do próximo passo">Aguardar Porta</span>
                    <span title="Pausa extra em milissegundos">Delay (ms)</span>
                    <span title="Abrir localhost no navegador">URL</span>
                    <span>Ordem</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 280, overflowY: 'auto' }}>
                    {(editingRoutine.steps || []).map((st, idx) => (
                      <div key={st.id} className="routine-step-row">
                        <select
                          value={st.projectId}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            const proj = activeProjects.find((p) => p.id === nextId);
                            const suggested = getDefaultStartCommand(proj) || '';
                            setEditingRoutine((prev) => ({
                              ...prev,
                              steps: prev.steps.map((s) =>
                                s.id === st.id ? { ...s, projectId: nextId, command: suggested || s.command } : s
                              ),
                            }));
                          }}
                        >
                          {activeProjects.map((p) => (
                            <option key={p.id} value={p.id}>
                              {idx + 1}. {p.displayName}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Comando (ex: npm run dev)"
                          value={st.command}
                          onChange={(e) =>
                            setEditingRoutine((prev) => ({
                              ...prev,
                              steps: prev.steps.map((s) => (s.id === st.id ? { ...s, command: e.target.value } : s)),
                            }))
                          }
                        />
                        <input
                          type="text"
                          title="Porta para aguardar antes do próximo passo (opcional)"
                          placeholder="Porta (opc)"
                          value={st.waitPort}
                          onChange={(e) =>
                            setEditingRoutine((prev) => ({
                              ...prev,
                              steps: prev.steps.map((s) => (s.id === st.id ? { ...s, waitPort: e.target.value } : s)),
                            }))
                          }
                        />
                        <input
                          type="number"
                          min="0"
                          step="250"
                          title="Delay extra em milissegundos após subir"
                          placeholder="Delay ms"
                          value={st.waitMs}
                          onChange={(e) =>
                            setEditingRoutine((prev) => ({
                              ...prev,
                              steps: prev.steps.map((s) => (s.id === st.id ? { ...s, waitMs: e.target.value } : s)),
                            }))
                          }
                        />
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }} title="Abrir URL no navegador quando subir">
                          <input
                            type="checkbox"
                            checked={Boolean(st.openUrl)}
                            onChange={(e) =>
                              setEditingRoutine((prev) => ({
                                ...prev,
                                steps: prev.steps.map((s) => (s.id === st.id ? { ...s, openUrl: e.target.checked } : s)),
                              }))
                            }
                          />
                          URL
                        </label>
                        <div style={{ display: 'flex', gap: 3 }}>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 24, height: 24 }}
                            disabled={idx === 0}
                            onClick={() =>
                              setEditingRoutine((prev) => {
                                const arr = [...prev.steps];
                                [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                                return { ...prev, steps: arr };
                              })
                            }
                          >
                            <ChevronUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 24, height: 24 }}
                            disabled={idx === editingRoutine.steps.length - 1}
                            onClick={() =>
                              setEditingRoutine((prev) => {
                                const arr = [...prev.steps];
                                [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
                                return { ...prev, steps: arr };
                              })
                            }
                          >
                            <ChevronDown size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 24, height: 24 }}
                            onClick={() =>
                              setEditingRoutine((prev) => ({
                                ...prev,
                                steps: prev.steps.filter((s) => s.id !== st.id),
                              }))
                            }
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="modal-footer">
                  <button type="button" className="btn-secondary" onClick={() => setEditingRoutine(null)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn-primary">
                    Salvar Rotina
                  </button>
                </div>
              </form>
            ) : (
              <div className="checklist-list" style={{ maxHeight: 400 }}>
                {(appSettings.routines || []).length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-dim)', fontSize: 13 }}>
                    Nenhuma rotina criada ainda. Clique em <strong>+ Nova Rotina</strong> para ligar projetos separados (ex: API + Frontend).
                  </div>
                ) : (
                  (appSettings.routines || []).map((rtn) => {
                    const runningCount = (rtn.steps || []).filter((s) => runningMap[s.projectId]?.running).length;
                    const isBusy = routineProgress?.routineId === rtn.id;
                    return (
                      <div key={rtn.id} className="routine-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {runningCount > 0 && <span className="running-dot" />}
                              <strong style={{ fontSize: 14 }}>{rtn.name}</strong>
                              <span className="tag-badge">{rtn.steps.length} passos</span>
                            </div>
                            <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 3 }}>
                              {rtn.steps
                                .map((s) => {
                                  const p = projects.find((pr) => pr.id === s.projectId);
                                  return `${p ? p.displayName : s.projectId}${s.waitPort ? ` (:${s.waitPort})` : ''}`;
                                })
                                .join(' → ')}
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn-primary"
                              style={{ padding: '5px 11px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                              disabled={Boolean(routineProgress)}
                              onClick={() => handleRunRoutine(rtn)}
                            >
                              <Play size={12} /> {isBusy ? 'Subindo...' : 'Rodar'}
                            </button>
                            {runningCount > 0 && (
                              <>
                                <button
                                  type="button"
                                  className="btn-secondary"
                                  style={{ padding: '5px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                  disabled={Boolean(routineProgress)}
                                  onClick={() => handleRestartRoutine(rtn)}
                                >
                                  <RotateCcw size={12} /> Reiniciar
                                </button>
                                <button
                                  type="button"
                                  className="btn-secondary"
                                  style={{ padding: '5px 10px', fontSize: 12, color: '#fda4af', borderColor: 'rgba(244,63,94,0.4)' }}
                                  onClick={() => handleStopRoutine(rtn)}
                                >
                                  ■ Parar
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              className="icon-btn"
                              title={`Copiar Deep Link: projecthub://routine/${rtn.id}`}
                              onClick={async () => {
                                const link = `projecthub://routine/${encodeURIComponent(rtn.id)}`;
                                await navigator.clipboard.writeText(link);
                                showToast(`Deep link da rotina copiado: ${link}`);
                              }}
                            >
                              <Link2 size={13} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Editar rotina"
                              onClick={() => setEditingRoutine(rtn)}
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Excluir rotina"
                              onClick={() => handleDeleteRoutine(rtn.id)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Conflito de Porta ao dar Play */}
      {portConflictModal && (
        <div className="modal-backdrop" onClick={() => setPortConflictModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <AlertTriangle size={19} style={{ color: '#fbbf24' }} />
                <h2>Porta :{portConflictModal.port} já está ocupada</h2>
              </div>
              <button className="icon-btn" onClick={() => setPortConflictModal(null)}>
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: 16 }}>
              O processo <strong>{portConflictModal.processName}</strong> (PID <code>{portConflictModal.pid}</code>)
              {portConflictModal.ownerProjectName ? ` — ${portConflictModal.ownerProjectName}` : ''} já está escutando na porta{' '}
              <code>:{portConflictModal.port}</code>. Deseja encerrá-lo antes de iniciar{' '}
              <strong>{portConflictModal.project.displayName}</strong>?
            </p>
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setPortConflictModal(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={async () => {
                  const { project, command } = portConflictModal;
                  setPortConflictModal(null);
                  await executeStartServer(project, command);
                }}
              >
                Iniciar mesmo assim
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ background: '#f43f5e' }}
                onClick={async () => {
                  const { project, command, pid, port } = portConflictModal;
                  setPortConflictModal(null);
                  const killRes = await window.projectHub.killPortPid(pid);
                  if (killRes.ok) {
                    showToast(`Porta :${port} liberada!`);
                    await new Promise((r) => setTimeout(r, 300));
                  }
                  await executeStartServer(project, command);
                }}
              >
                Encerrar processo e Iniciar
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
