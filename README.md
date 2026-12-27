# Solario — Project Hub

Launcher visual e Dev Hub desktop (Electron + React + Vite) para gerenciar e orquestrar projetos locais sem depender do Explorador de Arquivos.

---

## Como baixar e instalar (Windows — Recomendado)

> **Você NÃO precisa baixar o repositório inteiro, nem instalar Node.js ou usar terminal.** Basta baixar apenas o instalador `.exe`:

1. Acesse a página de **[Releases (Última Versão)](https://github.com/LeandroBarbos-dev/Solario/releases/latest)** deste repositório.
2. Em **Assets**, baixe o arquivo **`Solario-Setup-X.X.X.exe`** (ou `Solario Setup X.X.X.exe`).
3. Dê dois cliques no instalador e siga o assistente (ele cria automaticamente o atalho no Menu Iniciar e na Área de Trabalho).
4. Ao abrir pela primeira vez, clique em **Escolher Pasta de Projetos (Workspace)** e selecione onde ficam seus projetos.

### Atualizações automáticas
O próprio **Solario** verifica a aba **Releases** do GitHub ao abrir (ou em **Configurações → Geral → Verificar Atualizações**). Commits de teste no código não disparam alertas — você só é avisado quando uma nova versão oficial é publicada!

---

## Principais Recursos
- **Atalhos em 1 clique:** Abre qualquer projeto no **Antigravity IDE**, **VS Code**, **CMD / PowerShell / Windows Terminal** ou no explorador embutido, além de menu rápido **`⋮`** por card.
- **Git & GitHub automatizados:** Branch, alterações pendentes, indicador `↑/↓`, `git diff` colorido, **Git Stash visual**, troca de branch, padrão automático de commits, **Commit + Push em 1 clique**, **Pull Todos**, **Clonar do GitHub**, **Publicar novo repositório** e **Status do GitHub (Actions / PRs / Issues)** no card.
- **Servidor, Terminal & Docker embutidos:** Start/Restart/Stop de servidores, detecção proativa de conflito de porta, múltiplos processos (*Subir Stack*), **Terminal Interativo embutido (`xterm.js` + `node-pty`)**, controles **Docker Compose** (`Up` / `Down` / `Restart` / `Logs`), **Portas Ativas** com busca/filtros/ordenação e **Rotinas Interligadas** multi-projeto.
- **Identidade visual & personalização:** Cor, ícone (emoji ou imagem), banner/capa, **10 temas prontos + Criador de Tema Personalizado** com contraste automático, cor de destaque livre, fundo transparente, wallpaper de imagem ou vídeo sem áudio, cards (`P`/`M`/`G`) ou lista expansível, múltiplos Workspaces e Drag & Drop.
- **Produtividade:** Command Palette (`Ctrl+K` / `Alt+Space` global), **Painel "Onde eu parei?"** com kit de IA (`.projecthub/AI_GUIDE.md` + `handoff.cjs`), **Time Tracking Passivo** + relatório de horas por projeto, **Deep Links (`projecthub://`)**, **Health Check** de dependências e `.env`, **Mini-Widget de Desktop**, System Tray, Heatmap de Atividade Dev e integração com o **[Dayflow](https://daflow-dun.vercel.app)**.
- **Modo Local `.projecthub/`:** Salve tarefas, links, projetos interligados, identidade e registros de handoff dentro do próprio projeto (com `AI_GUIDE.md` e `handoff.cjs` para IAs e controle no `.gitignore`) para sincronizar entre PCs via Git.

---

## Para desenvolvedores (rodar do código-fonte)
Requisitos: **Node.js 18+** e **Git**.

```bash
git clone https://github.com/LeandroBarbos-dev/Solario.git
cd Solario
npm install
npm start
```

Para gerar o instalador `.exe` (`release/Solario Setup X.X.X.exe`):
```bash
npm run dist
```
