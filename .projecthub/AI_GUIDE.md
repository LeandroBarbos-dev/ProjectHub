# Solario (Project Hub) — Guia para IAs (.projecthub/project.json)

Este projeto usa o **Solario (Project Hub)** para gerenciar identidade visual, tarefas, links, comandos, anotações e resumo de retomada ("Onde eu parei?") na pasta `.projecthub/`.

## Como ler e atualizar este projeto
Qualquer agente de IA (Antigravity, Copilot, Cursor, Claude Code, etc.) pode acompanhar e registrar seu progresso de duas formas:

### Opção 1 (Recomendada): Executar o script `handoff.cjs`
Ao finalizar uma sessão ou tarefa importante, rode no terminal na raiz do projeto:

```bash
node .projecthub/handoff.cjs --summary "Resumo claro do que foi feito" --next "Próximo passo 1" --next "Próximo passo 2" --agent "Antigravity"
```

Flags disponíveis:
- `--summary "..."` (`-s`): resumo do estado atual / onde parou.
- `--next "..."` (`-n`): próximo passo sugerido (pode repetir várias vezes).
- `--blocker "..."` (`-b`): bloqueio ou pendência encontrada (use `--clear-blockers` para limpar).
- `--done-task "trecho"`: marca como concluída em `tasks` a tarefa que contiver esse texto.
- `--agent "Nome"` (`-a`): nome do agente/modelo que atualizou.

O script preserva os campos existentes, lê `git status` / último commit e atualiza automaticamente `.projecthub/project.json` (`aiHandoff`) e `.projecthub/HANDOFF.md`.

### Opção 2: Editar `.projecthub/project.json` diretamente
```json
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
```

### Regras ao editar via IA
1. **Sempre preserve os campos existentes** que você não precisa alterar.
2. **Para adicionar uma tarefa**: insira um objeto em `tasks` com `id` único (timestamp em string), `text` claro e `done: false`.
3. **Para concluir uma tarefa**: altere `done` de `false` para `true` no item correspondente.
4. **Valores válidos para `status`**: `"active"`, `"paused"` ou `"done"`.
5. Mantenha o JSON válido e codificado em UTF-8.

## Instruções personalizadas do usuário
Responda em português, seja objetivo no resumo do que foi implementado, liste 2 a 4 próximos passos práticos e registre se os testes/builds passaram.
