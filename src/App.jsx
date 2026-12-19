import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Archive,
  ArchiveRestore,
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  FolderTree,
  GitBranch,
  GitCommitHorizontal,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  List,
  Maximize2,
  Minimize2,
  Palette,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Star,
  Terminal,
  Trash2,
  X,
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
  { id: 'dark', label: 'Obsidian (Padrão)', color: '#0b0e14' },
  { id: 'midnight', label: 'Midnight Indigo', color: '#070b18' },
  { id: 'emerald', label: 'Deep Emerald', color: '#05110e' },
  { id: 'rose', label: 'Rose Noir', color: '#14080e' },
];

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

function getDefaultStartCommand(project) {
  if (project.runCommand) return project.runCommand;
  const scripts = project.npmScripts || [];
  if (scripts.includes('dev')) return 'npm run dev';
  if (scripts.includes('start')) return 'npm start';
  if (scripts.includes('preview')) return 'npm run preview';
  return '';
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
  const [appSettings, setAppSettings] = useState({ theme: 'dark', wallpaper: '', viewMode: 'grid', gridSize: 'medium', defaultStorage: 'central' });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all | pinned | git | archived

  // Modals
  const [editingProject, setEditingProject] = useState(null);
  const [detailsProject, setDetailsProject] = useState(null);
  const [detailsTab, setDetailsTab] = useState('overview'); // overview | readme | files | console | git
  const [detailsFullscreen, setDetailsFullscreen] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);

  // Runner state
  const [runningMap, setRunningMap] = useState({});
  const [runnerLogs, setRunnerLogs] = useState({});
  const [customConsoleCmd, setCustomConsoleCmd] = useState('');

  // Details Modal state
  const [readmeContent, setReadmeContent] = useState('');
  const [readmeLoading, setReadmeLoading] = useState(false);
  const [newTaskText, setNewTaskText] = useState('');
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [gitDetails, setGitDetails] = useState({ status: '', log: '', loading: false });
  const [commitMsg, setCommitMsg] = useState('');

  // File Explorer state
  const [explorerDir, setExplorerDir] = useState('');
  const [explorerItems, setExplorerItems] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [expandedRows, setExpandedRows] = useState({});

  // New Project Modal state
  const [newProj, setNewProj] = useState({
    name: '',
    template: 'web',
    initGit: true,
    createReadme: true,
    openWith: 'antigravity',
  });

  const [toast, setToast] = useState('');
  const searchRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [scanRes, settingsRes] = await Promise.all([
        window.projectHub.scanProjects(),
        window.projectHub.getSettings(),
      ]);
      setRootDir(scanRes.rootDir);
      setProjects(scanRes.projects);
      setAppSettings(settingsRes);
      setDetailsProject((prev) => {
        if (!prev) return null;
        return scanRes.projects.find((p) => p.id === prev.id) || prev;
      });
    } catch (err) {
      showToast(`Erro ao ler projetos: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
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

    const unsubStatus = window.projectHub.onRunnerStatus(({ projectId, running, command }) => {
      setRunningMap((prev) => {
        const next = { ...prev };
        if (running) next[projectId] = { running: true, command };
        else delete next[projectId];
        return next;
      });
    });

    const unsubChanged = window.projectHub.onProjectsChanged(() => {
      loadAll();
    });

    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setEditingProject(null);
        setDetailsProject(null);
        setShowNewModal(false);
        setShowThemeModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubLog();
      unsubStatus();
      unsubChanged();
    };
  }, []);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter === 'archived') {
        if (!p.archived) return false;
      } else {
        if (p.archived) return false;
        if (filter === 'pinned' && !p.pinned) return false;
        if (filter === 'git' && !p.git?.isGit) return false;
      }
      if (!q) return true;
      return (
        p.displayName.toLowerCase().includes(q) ||
        p.folderName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, search, filter]);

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

  const handleToggleServer = async (project, overrideCmd) => {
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
    setRunnerLogs((prev) => ({ ...prev, [project.id]: '' }));
    const res = await window.projectHub.startProcess(project.id, project.path, cmd);
    if (!res.ok) showToast(res.error || 'Erro ao iniciar processo.');
    else showToast(`Iniciando: ${cmd}`);
  };

  const handleChangeRoot = async () => {
    const picked = await window.projectHub.pickRootFolder();
    if (!picked) return;
    await updateSettings({ rootDir: picked });
    await loadAll();
    showToast('Pasta de projetos atualizada!');
  };

  const openDetails = async (project, initialTab = 'overview') => {
    setDetailsProject(project);
    setDetailsTab(initialTab);
    setNewTaskText('');
    setNewLinkLabel('');
    setNewLinkUrl('');
    setNotesDraft(project.notes || '');
    setCommitMsg('');

    if (project.hasReadme) {
      setReadmeLoading(true);
      const md = await window.projectHub.readReadme(project.path);
      setReadmeContent(md || '*README vazio ou ilegível.*');
      setReadmeLoading(false);
    } else {
      setReadmeContent('');
    }

    if (project.git?.isGit) {
      refreshGitDetails(project.path);
    }

    loadExplorerDir(project.path);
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
    setGitDetails({ status: 'Carregando...', log: '', loading: true });
    const res = await window.projectHub.gitStatus(projectPath);
    setGitDetails({
      status: res.status || 'Working tree limpa (sem alterações).',
      log: res.log || 'Sem commits.',
      loading: false,
    });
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

  const handleSaveIdentity = async (e) => {
    e.preventDefault();
    if (!editingProject) return;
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

  const handleCreateProject = async (e) => {
    e.preventDefault();
    const res = await window.projectHub.createProject(newProj);
    if (!res.ok) {
      showToast(res.error || 'Erro ao criar projeto');
      return;
    }
    setShowNewModal(false);
    setNewProj({ name: '', template: 'web', initGit: true, createReadme: true, openWith: 'antigravity' });
    await loadAll();
    showToast(`Projeto "${res.name}" criado!`);
  };

  const activeProjects = projects.filter((p) => !p.archived);
  const archivedCount = projects.filter((p) => p.archived).length;
  const gitCount = activeProjects.filter((p) => p.git?.isGit).length;
  const pinnedCount = activeProjects.filter((p) => p.pinned).length;

  const shellClass = `app-shell theme-${appSettings.theme || 'dark'} ${appSettings.wallpaper ? 'has-wallpaper' : ''}`;
  const shellStyle = appSettings.wallpaper ? { backgroundImage: `url("${appSettings.wallpaper}")` } : undefined;

  return (
    <div className={shellClass} style={shellStyle}>
      <header className="titlebar">
        <div className="titlebar-left">
          <span className="titlebar-dot" />
          <span>Project Hub</span>
        </div>
        <div
          className="titlebar-path"
          title="Clique para trocar a pasta raiz de projetos"
          onClick={handleChangeRoot}
        >
          📂 {rootDir || 'Selecionar pasta...'}
        </div>
      </header>

      <main className="main-content">
        <div className="hero-header">
          <div className="hero-title">
            <h1>Seus Projetos</h1>
            <p>
              {projects.length} projetos encontrados • {gitCount} com Git • {pinnedCount} fixados
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {gitCount > 0 && (
              <button className="pill-btn" onClick={handlePullAll} title="Executar git pull em todos os projetos">
                <ArrowDownToLine size={15} /> Pull Todos
              </button>
            )}
            <button className="pill-btn" onClick={() => setShowThemeModal(true)} title="Tema e Plano de Fundo">
              <Palette size={15} /> Tema
            </button>
            <button className="pill-btn" onClick={loadAll} title="Recarregar pastas">
              <RefreshCw size={15} /> Atualizar
            </button>
            <button className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setShowNewModal(true)}>
              <FolderPlus size={15} /> Novo Projeto
            </button>
          </div>
        </div>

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
          </div>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="empty-state">
            <p>Nenhum projeto encontrado com os filtros atuais.</p>
          </div>
        ) : appSettings.viewMode === 'list' ? (
          <section className="projects-list">
            {filteredProjects.map((project) => {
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
                          <span>{project.folderName}</span>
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
                        title="Editar identidade"
                        onClick={() => setEditingProject({ ...project, tagsText: project.tags.join(', ') })}
                      >
                        <Pencil size={14} />
                      </button>
                      <button className="pill-btn" onClick={() => window.projectHub.openVSCode(project.path)}>
                        <Code2 size={13} /> VS Code
                      </button>
                      <button className="pill-btn" onClick={() => window.projectHub.openAntigravity(project.path)}>
                        <Sparkles size={13} /> Antigravity
                      </button>
                      <button className="pill-btn" onClick={() => window.projectHub.openTerminal(project.path, 'cmd')}>
                        <Terminal size={13} /> CMD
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
            {filteredProjects.map((project) => {
              const tasks = project.tasks || [];
              const doneCount = tasks.filter((t) => t.done).length;
              const progressPct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

              return (
                <article
                  key={project.id}
                  className={`project-card ${project.banner ? 'has-banner' : ''}`}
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
                          {project.folderName} • {formatRelativeDate(project.mtimeMs)}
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
                      <button
                        className="icon-btn"
                        title="Personalizar identidade visual e banner"
                        onClick={() =>
                          setEditingProject({
                            ...project,
                            tagsText: project.tags.join(', '),
                          })
                        }
                      >
                        <Pencil size={15} />
                      </button>
                    </div>
                  </div>

                  <p className="card-desc">
                    {project.description || 'Sem descrição — clique no lápis para personalizar este projeto.'}
                  </p>

                  <div className="card-meta-row">
                    <span className={`status-badge status-${project.status}`}>
                      {STATUS_LABELS[project.status] || 'Ativo'}
                    </span>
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
                    {project.tags.map((tag) => (
                      <span key={tag} className="tag-badge">
                        {tag}
                      </span>
                    ))}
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
                      <div className="git-branch">
                        <GitBranch size={14} />
                        <span>{project.git.branch}</span>
                      </div>

                      {project.git.dirtyCount > 0 ? (
                        <span className="git-dirty">{project.git.dirtyCount} alterados</span>
                      ) : (
                        <span className="git-clean">Limpo</span>
                      )}

                      <div className="git-actions-mini">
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
                  )}

                  <div className="card-actions">
                    <button
                      className="action-btn primary"
                      onClick={() => {
                        window.projectHub.openVSCode(project.path);
                        showToast(`Abrindo ${project.displayName} no VS Code...`);
                      }}
                    >
                      <Code2 size={14} /> VS Code
                    </button>
                    <button
                      className="action-btn"
                      onClick={() => {
                        window.projectHub.openAntigravity(project.path);
                        showToast(`Abrindo ${project.displayName} no Antigravity...`);
                      }}
                    >
                      <Sparkles size={14} /> Antigravity
                    </button>
                    <button
                      className="action-btn"
                      title="Abrir CMD nesta pasta"
                      onClick={() => window.projectHub.openTerminal(project.path, 'cmd')}
                    >
                      <Terminal size={14} /> CMD
                    </button>
                    <button
                      className="action-btn"
                      title="Explorar arquivos do projeto"
                      onClick={() => openDetails(project, 'files')}
                    >
                      <FolderTree size={14} /> Arquivos
                    </button>
                    {(getDefaultStartCommand(project) || runningMap[project.id]?.running) && (
                      <button
                        className={`action-btn ${runningMap[project.id]?.running ? 'stop' : 'primary'}`}
                        title={
                          runningMap[project.id]?.running
                            ? 'Parar servidor em execução'
                            : `Iniciar: ${getDefaultStartCommand(project)}`
                        }
                        onClick={() => handleToggleServer(project)}
                      >
                        {runningMap[project.id]?.running ? (
                          <>
                            <Square size={13} /> Parar
                          </>
                        ) : (
                          <>
                            <Play size={14} /> Start
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* Modal: Novo Projeto */}
      {showNewModal && (
        <div className="modal-backdrop" onClick={() => setShowNewModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Criar Novo Projeto</h2>
              <button className="icon-btn" onClick={() => setShowNewModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateProject}>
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
                <label>Template inicial</label>
                <select
                  value={newProj.template}
                  onChange={(e) => setNewProj({ ...newProj, template: e.target.value })}
                >
                  {PROJECT_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Abrir após criar</label>
                <select
                  value={newProj.openWith}
                  onChange={(e) => setNewProj({ ...newProj, openWith: e.target.value })}
                >
                  <option value="antigravity">Antigravity IDE</option>
                  <option value="vscode">VS Code</option>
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
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowNewModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary">
                  Criar Projeto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tema e Plano de Fundo do App */}
      {showThemeModal && (
        <div className="modal-backdrop" onClick={() => setShowThemeModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Aparência do Project Hub</h2>
              <button className="icon-btn" onClick={() => setShowThemeModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="form-group">
              <label>Paleta do App</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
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
                        border: '1px solid rgba(255,255,255,0.25)',
                      }}
                    />
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Plano de Fundo (Wallpaper)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={async () => {
                    const url = await window.projectHub.pickWallpaper();
                    if (url) updateSettings({ wallpaper: url });
                  }}
                >
                  <ImageIcon size={14} /> Escolher imagem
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
            </div>

            <div className="form-group">
              <label>Onde salvar dados dos projetos (Padrão do App)</label>
              <select
                value={appSettings.defaultStorage || 'central'}
                onChange={(e) => updateSettings({ defaultStorage: e.target.value })}
              >
                <option value="central">Centralizado no AppData (não cria arquivos nos projetos)</option>
                <option value="local">Dentro de cada projeto (.projecthub/project.json + AI_GUIDE.md)</option>
              </select>
            </div>

            <div className="modal-footer">
              <button className="btn-primary" onClick={() => setShowThemeModal(false)}>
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <button
                  className="pill-btn"
                  style={{ padding: '5px 10px', fontSize: 12, marginRight: 4 }}
                  title="Copiar resumo do projeto e tarefas pendentes para colar em uma IA"
                  onClick={() => handleCopyHandoff(detailsProject)}
                >
                  <Copy size={13} /> Copiar Handoff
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
                className={`tab-btn ${detailsTab === 'console' ? 'active' : ''}`}
                onClick={() => setDetailsTab('console')}
              >
                <Terminal size={15} /> Servidor / Console
                {runningMap[detailsProject.id]?.running && <span className="running-dot" />}
              </button>
              {detailsProject.git?.isGit && (
                <button
                  className={`tab-btn ${detailsTab === 'git' ? 'active' : ''}`}
                  onClick={() => setDetailsTab('git')}
                >
                  <GitBranch size={15} /> Git ({detailsProject.git.branch})
                </button>
              )}
            </div>

            <div className="modal-body-scroll">

            {detailsTab === 'overview' && (
              <div>
                {detailsProject.npmScripts?.length > 0 && (
                  <div className="form-group">
                    <label>Scripts detectados (package.json)</label>
                    <div className="scripts-row">
                      {detailsProject.npmScripts.map((sc) => (
                        <button
                          key={sc}
                          className="script-pill"
                          onClick={() => {
                            setDetailsTab('console');
                            handleToggleServer(detailsProject, `npm run ${sc}`);
                          }}
                        >
                          <Play size={12} /> npm run {sc}
                        </button>
                      ))}
                    </div>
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
              </div>
            )}

            {detailsTab === 'readme' && (
              <div className="markdown-body">
                {readmeLoading ? (
                  <p>Carregando README...</p>
                ) : readmeContent ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{readmeContent}</ReactMarkdown>
                ) : (
                  <p style={{ color: 'var(--text-dim)' }}>
                    Este projeto ainda não possui um arquivo README.md.
                  </p>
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
                  <pre className="file-preview-box">
                    {selectedFile ? filePreview : 'Clique em qualquer arquivo de texto/código à esquerda para ler o conteúdo aqui mesmo.'}
                  </pre>
                </div>
              </div>
            )}

            {detailsTab === 'console' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="text"
                    style={{
                      flex: 1,
                      background: '#0b0e14',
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
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => window.projectHub.openExplorer(detailsProject.path)}
                    title="Abrir pasta no Windows Explorer"
                  >
                    <FolderOpen size={14} />
                  </button>
                </div>

                <pre className="console-output">
                  {runnerLogs[detailsProject.id] ||
                    'Nenhum log ainda. Clique em Iniciar para rodar o servidor ou script embutido aqui.'}
                </pre>
              </div>
            )}

            {detailsTab === 'git' && detailsProject.git?.isGit && (
              <div>
                <div className="form-group">
                  <label>Status atual</label>
                  <pre className="git-output">{gitDetails.status}</pre>
                </div>

                <div className="form-group">
                  <label>Últimos commits</label>
                  <pre className="git-output">{gitDetails.log}</pre>
                </div>

                <div className="form-group">
                  <label>Commit rápido (git add . + commit)</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="text"
                      style={{ flex: 1 }}
                      placeholder="Mensagem do commit..."
                      value={commitMsg}
                      onChange={(e) => setCommitMsg(e.target.value)}
                    />
                    <button
                      className="btn-primary"
                      disabled={!commitMsg.trim() || gitDetails.loading}
                      onClick={() =>
                        handleGitAction(
                          () => window.projectHub.gitCommitAll(detailsProject.path, commitMsg.trim()),
                          'Commit realizado!'
                        )
                      }
                    >
                      Commit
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
              <h2>Identidade de {editingProject.folderName}</h2>
              <button className="icon-btn" onClick={() => setEditingProject(null)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveIdentity}>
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
                <label>Tags / Stack (separadas por vírgula)</label>
                <input
                  type="text"
                  placeholder="React, Node.js, Faculdade"
                  value={editingProject.tagsText}
                  onChange={(e) => setEditingProject({ ...editingProject, tagsText: e.target.value })}
                />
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

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
