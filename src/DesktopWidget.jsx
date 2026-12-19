import React, { useEffect, useState } from 'react';
import {
  Code2,
  ExternalLink,
  Maximize2,
  Pin,
  PinOff,
  Play,
  Sparkles,
  Square,
  X,
} from 'lucide-react';

function isImageIcon(icon) {
  return typeof icon === 'string' && (icon.startsWith('hub://') || icon.startsWith('http://') || icon.startsWith('https://'));
}

function getDefaultStartCommand(project) {
  if (project.runCommand) return project.runCommand;
  const scripts = project.npmScripts || [];
  if (scripts.includes('dev')) return 'npm run dev';
  if (scripts.includes('start')) return 'npm start';
  return '';
}

export default function DesktopWidget() {
  const [projects, setProjects] = useState([]);
  const [runningMap, setRunningMap] = useState({});
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);

  const loadData = async () => {
    const [scanRes, procs, wState] = await Promise.all([
      window.projectHub.scanProjects(),
      window.projectHub.getRunningProcesses(),
      window.projectHub.getWidgetState(),
    ]);
    setProjects((scanRes.projects || []).filter((p) => !p.archived));
    setRunningMap(procs || {});
    setAlwaysOnTop(Boolean(wState?.alwaysOnTop));
  };

  useEffect(() => {
    document.body.style.background = 'transparent';
    document.documentElement.style.background = 'transparent';
    loadData();

    const unsubChanged = window.projectHub.onProjectsChanged(() => loadData());
    const unsubStatus = window.projectHub.onRunnerStatus(({ projectId, running, command, detectedUrl }) => {
      setRunningMap((prev) => {
        const next = { ...prev };
        if (running) next[projectId] = { running: true, command, detectedUrl: detectedUrl || prev[projectId]?.detectedUrl || null };
        else delete next[projectId];
        return next;
      });
    });

    return () => {
      unsubChanged();
      unsubStatus();
    };
  }, []);

  const pinned = projects.filter((p) => p.pinned);
  const quickProjects = (pinned.length > 0 ? pinned : projects).slice(0, 4);

  const pendingTasks = [];
  for (const p of projects) {
    for (const t of p.tasks || []) {
      if (!t.done) {
        pendingTasks.push({ project: p, task: t });
      }
    }
  }

  const toggleTaskDone = async (project, taskId) => {
    const nextTasks = (project.tasks || []).map((t) => (t.id === taskId ? { ...t, done: !t.done } : t));
    await window.projectHub.saveProjectMeta(project.id, { tasks: nextTasks });
    await loadData();
  };

  const toggleAlwaysOnTop = async () => {
    const res = await window.projectHub.setWidgetAlwaysOnTop(!alwaysOnTop);
    setAlwaysOnTop(Boolean(res.alwaysOnTop));
  };

  const activeServers = Object.entries(runningMap).filter(([, info]) => info?.running);

  return (
    <div className="widget-shell">
      <header className="widget-header">
        <div className="widget-title">
          <span className="titlebar-dot" />
          <span>Project Hub</span>
        </div>
        <div className="widget-header-actions">
          <button
            className={`icon-btn ${alwaysOnTop ? 'pinned' : ''}`}
            style={{ width: 24, height: 24 }}
            title={alwaysOnTop ? 'Soltar do topo' : 'Fixar sempre no topo'}
            onClick={toggleAlwaysOnTop}
          >
            {alwaysOnTop ? <Pin size={13} /> : <PinOff size={13} />}
          </button>
          <button
            className="icon-btn"
            style={{ width: 24, height: 24 }}
            title="Abrir Project Hub principal"
            onClick={() => window.projectHub.focusMainWindow()}
          >
            <Maximize2 size={13} />
          </button>
          <button
            className="icon-btn"
            style={{ width: 24, height: 24 }}
            title="Ocultar Widget"
            onClick={() => window.projectHub.toggleWidget()}
          >
            <X size={13} />
          </button>
        </div>
      </header>

      <div className="widget-body">
        {activeServers.length > 0 && (
          <div className="widget-section">
            <div className="widget-section-title">Servidores Ativos ({activeServers.length})</div>
            {activeServers.map(([id, info]) => (
              <div key={id} className="widget-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                  <span className="running-dot" />
                  <span className="widget-row-name">{id.split('::')[0]}</span>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {info.detectedUrl && (
                    <button
                      className="icon-btn"
                      style={{ width: 24, height: 24, color: '#67e8f9' }}
                      title={info.detectedUrl}
                      onClick={() => window.projectHub.openUrl(info.detectedUrl)}
                    >
                      <ExternalLink size={12} />
                    </button>
                  )}
                  <button
                    className="icon-btn"
                    style={{ width: 24, height: 24, color: '#fda4af' }}
                    title="Parar servidor"
                    onClick={() => window.projectHub.stopProcess(id)}
                  >
                    <Square size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="widget-section">
          <div className="widget-section-title">
            {pinned.length > 0 ? 'Projetos Favoritos' : 'Projetos Recentes'}
          </div>
          {quickProjects.map((p) => {
            const isRun = Boolean(runningMap[p.id]?.running);
            const startCmd = getDefaultStartCommand(p);
            return (
              <div key={p.id} className="widget-row" style={{ borderLeft: `3px solid ${p.color}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <span className="widget-icon">
                    {isImageIcon(p.icon) ? <img src={p.icon} alt="" /> : p.icon}
                  </span>
                  <span className="widget-row-name" title={p.displayName}>
                    {p.displayName}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 3 }}>
                  <button
                    className="icon-btn"
                    style={{ width: 24, height: 24 }}
                    title="Abrir no Antigravity"
                    onClick={() => window.projectHub.openAntigravity(p.path)}
                  >
                    <Sparkles size={12} />
                  </button>
                  <button
                    className="icon-btn"
                    style={{ width: 24, height: 24 }}
                    title="Abrir no VS Code"
                    onClick={() => window.projectHub.openVSCode(p.path)}
                  >
                    <Code2 size={12} />
                  </button>
                  {(startCmd || isRun) && (
                    <button
                      className="icon-btn"
                      style={{ width: 24, height: 24, color: isRun ? '#fda4af' : '#34d399' }}
                      title={isRun ? 'Parar' : `Iniciar (${startCmd})`}
                      onClick={() => {
                        if (isRun) window.projectHub.stopProcess(p.id);
                        else window.projectHub.startProcess(p.id, p.path, startCmd);
                      }}
                    >
                      {isRun ? <Square size={11} /> : <Play size={11} />}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="widget-section">
          <div className="widget-section-title">Próximas Tarefas ({pendingTasks.length})</div>
          {pendingTasks.length === 0 ? (
            <div style={{ fontSize: 11.5, color: 'var(--text-dim)', padding: '4px 2px' }}>
              Nenhuma tarefa pendente!
            </div>
          ) : (
            pendingTasks.slice(0, 4).map(({ project, task }) => (
              <label key={`${project.id}-${task.id}`} className="widget-task">
                <input
                  type="checkbox"
                  checked={false}
                  onChange={() => toggleTaskDone(project, task.id)}
                />
                <span className="widget-task-text">
                  <strong>{project.displayName}:</strong> {task.text}
                </span>
              </label>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
