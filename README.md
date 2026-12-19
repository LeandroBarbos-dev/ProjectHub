# Project Hub

Launcher visual e Dev Hub desktop (Electron + React + Vite) para gerenciar projetos locais sem depender do Explorador de Arquivos.

---

## Como baixar e instalar (Windows — Recomendado)

> **Você NÃO precisa baixar o repositório inteiro, nem instalar Node.js ou usar terminal.** Basta baixar apenas o instalador `.exe`:

1. Acesse a página de **[Releases (Última Versão)](https://github.com/LeandroBarbos-dev/ProjectHub/releases/latest)** deste repositório.
2. Em **Assets**, baixe o arquivo **`Project Hub Setup X.X.X.exe`**.
3. Dê dois cliques no instalador e siga o assistente (ele cria automaticamente o atalho no Menu Iniciar e na Área de Trabalho).
4. Ao abrir pela primeira vez, clique em **Escolher Pasta de Projetos (Workspace)** e selecione onde ficam seus projetos.

### Atualizações automáticas
O próprio **Project Hub** verifica a aba **Releases** do GitHub ao abrir (ou em **Configurações → Geral → Verificar Atualizações**). Commits de teste no código não disparam alertas — você só é avisado quando uma nova versão oficial é publicada!

---

## Principais Recursos
- **Atalhos em 1 clique:** Abre qualquer projeto no **Antigravity IDE**, **VS Code**, **CMD / PowerShell / Windows Terminal** ou no explorador embutido.
- **Git & GitHub automatizados:** Branch, alterações pendentes, indicador `↑/↓`, `git diff` colorido, troca de branch, padrão automático de commits, **Commit + Push em 1 clique**, **Pull Todos**, **Clonar do GitHub** e **Publicar novo repositório no GitHub**.
- **Servidor & Console embutidos:** Start/Stop de servidores e múltiplos processos (*Subir Stack*) com logs ao vivo e detecção automática de links `localhost`.
- **Identidade visual & personalização:** Cor, ícone (emoji ou imagem), banner/capa, 5 paletas com gradiente ambiente, fundo transparente (para ver wallpaper animado / Rainmeter), wallpaper de imagem ou vídeo sem áudio (com histórico dos últimos 3 fundos), cards (`P`/`M`/`G`) ou lista expansível, múltiplos Workspaces salvos e Drag & Drop.
- **Produtividade:** Command Palette (`Ctrl+K` / `Alt+Space` global), **Mini-Widget de Desktop**, System Tray, Iniciar com o Windows, Explorador de Arquivos com Syntax Highlighting, `README.md` editável, Editor de `.env`, Limpeza de `node_modules`/`.venv`, Painel de Comandos Rápidos, Heatmap de Atividade Dev (com Streak Freeze) e integração com o **[Dayflow](https://daflow-dun.vercel.app)**.
- **Modo Local `.projecthub/`:** Salve tarefas, links e identidade dentro do próprio projeto (com `AI_GUIDE.md` para IAs e controle no `.gitignore`) para sincronizar entre PCs via Git.

---

## Para desenvolvedores (rodar do código-fonte)
Requisitos: **Node.js 18+** e **Git**.

```bash
git clone https://github.com/LeandroBarbos-dev/ProjectHub.git
cd ProjectHub
npm install
npm start
```

Para gerar o instalador `.exe` (`release/Project Hub Setup X.X.X.exe`):
```bash
npm run dist
```
