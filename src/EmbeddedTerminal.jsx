import React, { useEffect, useRef, useState } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { Plus, Terminal, X } from 'lucide-react';

export default function EmbeddedTerminal({ projectId, projectPath, defaultShell = 'powershell', fullscreenKey }) {
  const [available, setAvailable] = useState(true);
  const [sessions, setSessions] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const containerRef = useRef(null);
  const termRef = useRef(null);
  const fitRef = useRef(null);
  const activeIdRef = useRef('');
  const buffersRef = useRef({});
  activeIdRef.current = activeId;

  const createTab = async (shellType = defaultShell) => {
    setErrorMsg('');
    const cols = termRef.current?.cols || 90;
    const rows = termRef.current?.rows || 22;
    const count = sessions.length + 1;
    const label = `${shellType === 'cmd' ? 'CMD' : 'PS'} ${count}`;
    const res = await window.projectHub.ptyCreate({
      projectId,
      cwd: projectPath,
      shellType,
      cols,
      rows,
      title: label,
    });
    if (res?.ok && res.session) {
      buffersRef.current[res.session.sessionId] = res.session.buffer || '';
      setSessions((prev) => [...prev, res.session]);
      setActiveId(res.session.sessionId);
    } else {
      setErrorMsg(res?.error || 'Não foi possível iniciar o terminal interativo.');
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setErrorMsg('');
      const avail = await window.projectHub.ptyAvailable();
      if (cancelled) return;
      if (!avail?.available) {
        setAvailable(false);
        setLoading(false);
        return;
      }
      setAvailable(true);
      const existing = await window.projectHub.ptyList(projectId);
      if (cancelled) return;
      if (existing && existing.length > 0) {
        for (const s of existing) {
          buffersRef.current[s.sessionId] = s.buffer || '';
        }
        setSessions(existing);
        setActiveId(existing[existing.length - 1].sessionId);
      } else {
        const res = await window.projectHub.ptyCreate({
          projectId,
          cwd: projectPath,
          shellType: defaultShell === 'cmd' ? 'cmd' : 'powershell',
          cols: 90,
          rows: 22,
          title: defaultShell === 'cmd' ? 'CMD 1' : 'PS 1',
        });
        if (!cancelled && res?.ok && res.session) {
          buffersRef.current[res.session.sessionId] = res.session.buffer || '';
          setSessions([res.session]);
          setActiveId(res.session.sessionId);
        } else if (!cancelled && res && !res.ok) {
          setErrorMsg(res.error || 'Erro ao iniciar PTY.');
        }
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId, projectPath]);

  useEffect(() => {
    const unsubData = window.projectHub.onPtyData(({ sessionId, data }) => {
      buffersRef.current[sessionId] = ((buffersRef.current[sessionId] || '') + data).slice(-45000);
      if (sessionId === activeIdRef.current && termRef.current) {
        termRef.current.write(data);
      }
    });

    const unsubExit = window.projectHub.onPtyExit(({ sessionId, exitCode }) => {
      if (sessionId === activeIdRef.current && termRef.current) {
        termRef.current.writeln(`\r\n[Terminal encerrado (código ${exitCode ?? 0})]`);
      }
      delete buffersRef.current[sessionId];
      setSessions((prev) => {
        const next = prev.filter((s) => s.sessionId !== sessionId);
        if (activeIdRef.current === sessionId) {
          setActiveId(next[next.length - 1]?.sessionId || '');
        }
        return next;
      });
    });

    return () => {
      unsubData();
      unsubExit();
    };
  }, []);

  useEffect(() => {
    if (loading || !containerRef.current || !activeId) return () => {};

    const term = new XTerm({
      cursorBlink: true,
      fontSize: 12.5,
      fontFamily: "Consolas, 'Cascadia Code', 'Fira Code', monospace",
      theme: {
        background: '#080b10',
        foreground: '#e2e8f0',
        cursor: '#818cf8',
        selectionBackground: 'rgba(99, 102, 241, 0.35)',
      },
      scrollback: 2500,
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(containerRef.current);

    const savedBuffer = buffersRef.current[activeId];
    if (savedBuffer) {
      term.write(savedBuffer);
    }

    const doFit = () => {
      try {
        fitAddon.fit();
        window.projectHub.ptyResize(activeId, term.cols, term.rows);
      } catch {}
    };
    requestAnimationFrame(() => {
      doFit();
      term.focus();
    });

    const dataDisposable = term.onData((d) => {
      window.projectHub.ptyWrite(activeId, d);
    });

    const ro = new ResizeObserver(() => doFit());
    ro.observe(containerRef.current);

    termRef.current = term;
    fitRef.current = fitAddon;

    return () => {
      ro.disconnect();
      dataDisposable.dispose();
      term.dispose();
      termRef.current = null;
      fitRef.current = null;
    };
  }, [activeId, loading]);

  useEffect(() => {
    if (!fitRef.current || !termRef.current || !activeId) return;
    const t = setTimeout(() => {
      try {
        fitRef.current.fit();
        window.projectHub.ptyResize(activeId, termRef.current.cols, termRef.current.rows);
      } catch {}
    }, 80);
    return () => clearTimeout(t);
  }, [fullscreenKey, activeId]);

  const handleCloseTab = async (e, sessionId) => {
    e.stopPropagation();
    delete buffersRef.current[sessionId];
    await window.projectHub.ptyKill(sessionId);
    setSessions((prev) => {
      const next = prev.filter((s) => s.sessionId !== sessionId);
      if (activeId === sessionId) {
        setActiveId(next[next.length - 1]?.sessionId || '');
      }
      return next;
    });
  };

  if (!available) {
    return (
      <div className="setting-card" style={{ padding: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>Terminal interativo indisponível</div>
        <div className="setting-hint">
          O módulo nativo <code>node-pty</code> não pôde ser carregado neste ambiente. Você ainda pode usar o terminal externo ou o runner de comandos.
        </div>
      </div>
    );
  }

  return (
    <div className="pty-wrapper">
      <div className="pty-tabs-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', flex: 1 }}>
          {sessions.map((s) => (
            <div
              key={s.sessionId}
              className={`pty-tab ${s.sessionId === activeId ? 'active' : ''}`}
              onClick={() => setActiveId(s.sessionId)}
            >
              <Terminal size={11} />
              <span>{s.title}</span>
              <button
                type="button"
                className="pty-tab-close"
                title="Fechar aba do terminal"
                onClick={(e) => handleCloseTab(e, s.sessionId)}
              >
                <X size={11} />
              </button>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
          <button
            type="button"
            className="pill-btn"
            style={{ padding: '4px 9px', fontSize: 11.5 }}
            onClick={() => createTab('powershell')}
          >
            <Plus size={11} /> PowerShell
          </button>
          <button
            type="button"
            className="pill-btn"
            style={{ padding: '4px 9px', fontSize: 11.5 }}
            onClick={() => createTab('cmd')}
          >
            <Plus size={11} /> CMD
          </button>
        </div>
      </div>

      {errorMsg && (
        <div style={{ fontSize: 12, color: '#fda4af', padding: '4px 2px' }}>{errorMsg}</div>
      )}

      {loading ? (
        <div className="pty-empty">Iniciando sessão de terminal...</div>
      ) : sessions.length === 0 ? (
        <div className="pty-empty">
          Nenhuma aba de terminal aberta. Clique em <strong>+ PowerShell</strong> ou <strong>+ CMD</strong> acima.
        </div>
      ) : (
        <div ref={containerRef} className="pty-xterm-host" />
      )}
    </div>
  );
}
