#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const hubDir = __dirname;
const projectRoot = path.resolve(hubDir, '..');
const jsonPath = path.join(hubDir, 'project.json');
const handoffMdPath = path.join(hubDir, 'HANDOFF.md');

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('Uso: node .projecthub/handoff.cjs --summary "..." [--next "..."] [--blocker "..."] [--clear-blockers] [--done-task "..."] [--agent "Antigravity"]');
  process.exit(0);
}

let summary = '';
const nextSteps = [];
let blocker = null;
let clearBlockers = false;
let agent = 'Agente IA';
const doneMatches = [];

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  const nextVal = args[i + 1];
  if ((arg === '--summary' || arg === '-s') && nextVal !== undefined) { summary = nextVal; i += 1; }
  else if ((arg === '--next' || arg === '-n') && nextVal !== undefined) { nextSteps.push(nextVal); i += 1; }
  else if ((arg === '--blocker' || arg === '-b') && nextVal !== undefined) { blocker = nextVal; i += 1; }
  else if (arg === '--clear-blockers') { clearBlockers = true; }
  else if ((arg === '--agent' || arg === '-a') && nextVal !== undefined) { agent = nextVal; i += 1; }
  else if (arg === '--done-task' && nextVal !== undefined) { doneMatches.push(nextVal.toLowerCase()); i += 1; }
}

function runGit(cmd) {
  try { return execSync(cmd, { cwd: projectRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return ''; }
}

const gitBranch = runGit('git rev-parse --abbrev-ref HEAD');
const gitLastCommit = runGit('git log -1 --format=%h|%s');
const gitStatusRaw = runGit('git status --short');
const dirtyFiles = gitStatusRaw ? gitStatusRaw.split(/\r?\n/).filter(Boolean) : [];

let data = {};
if (fs.existsSync(jsonPath)) {
  try { data = JSON.parse(fs.readFileSync(jsonPath, 'utf8')); } catch { data = {}; }
}

if (doneMatches.length > 0 && Array.isArray(data.tasks)) {
  data.tasks = data.tasks.map((t) => {
    const txt = String(t.text || '').toLowerCase();
    if (doneMatches.some((m) => txt.includes(m))) return { ...t, done: true };
    return t;
  });
}

const prevHandoff = (data.aiHandoff && typeof data.aiHandoff === 'object') ? data.aiHandoff : {};
const nowIso = new Date().toISOString();
const nextHandoff = {
  summary: summary || prevHandoff.summary || (gitLastCommit ? `Último commit: ${gitLastCommit}` : 'Sessão registrada'),
  nextSteps: nextSteps.length > 0 ? nextSteps : (Array.isArray(prevHandoff.nextSteps) ? prevHandoff.nextSteps : []),
  blockers: clearBlockers ? '' : (blocker !== null ? blocker : (prevHandoff.blockers || '')),
  updatedBy: agent || prevHandoff.updatedBy || 'Agente IA',
  updatedAt: nowIso,
  gitBranch: gitBranch || '',
  gitLastCommit: gitLastCommit || '',
  dirtyFilesCount: dirtyFiles.length,
};

data.aiHandoff = nextHandoff;
fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2), 'utf8');

const pendingTasks = Array.isArray(data.tasks) ? data.tasks.filter((t) => !t.done).map((t) => `- [ ] ${t.text}`) : [];
const mdLines = [
  `# Onde eu parei — ${data.displayName || path.basename(projectRoot)}`,
  `Atualizado em **${nowIso}** por **${nextHandoff.updatedBy}**`,
  '',
  '## Resumo',
  nextHandoff.summary,
  '',
  '## Próximos passos',
  ...(nextHandoff.nextSteps.length ? nextHandoff.nextSteps.map((s) => `- ${s}`) : ['- Nenhum próximo passo informado.']),
  ...(nextHandoff.blockers ? ['', '## Bloqueios', nextHandoff.blockers] : []),
  '',
  '## Estado do Git',
  gitBranch ? `- Branch: \`${gitBranch}\`` : '- Sem repositório Git detectado',
  ...(gitLastCommit ? [`- Último commit: \`${gitLastCommit}\``] : []),
  `- Arquivos modificados no momento: ${dirtyFiles.length}`,
  ...(pendingTasks.length ? ['', '## Tarefas pendentes (.projecthub/project.json)', ...pendingTasks] : []),
];
fs.writeFileSync(handoffMdPath, mdLines.join('\n') + '\n', 'utf8');
console.log('Handoff atualizado em .projecthub/project.json e .projecthub/HANDOFF.md');
