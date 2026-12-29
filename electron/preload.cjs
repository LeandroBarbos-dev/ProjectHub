const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('projectHub', {
  scanProjects: () => ipcRenderer.invoke('projects:scan'),
  saveProjectMeta: (projectId, meta) => ipcRenderer.invoke('projects:saveMeta', projectId, meta),
  refreshAiKit: (projectId) => ipcRenderer.invoke('projects:refreshAiKit', projectId),
  setGitIgnore: (projectPath, ignore) => ipcRenderer.invoke('projects:setGitIgnore', projectPath, ignore),
  readReadme: (projectPath) => ipcRenderer.invoke('projects:readReadme', projectPath),
  saveReadme: (projectPath, content) => ipcRenderer.invoke('projects:saveReadme', projectPath, content),
  exportConfig: () => ipcRenderer.invoke('settings:export'),
  importConfig: () => ipcRenderer.invoke('settings:import'),
  setAutoLaunch: (enabled) => ipcRenderer.invoke('settings:setAutoLaunch', enabled),
  createDesktopShortcut: () => ipcRenderer.invoke('app:createDesktopShortcut'),
  getAppVersion: () => ipcRenderer.invoke('app:getVersion'),
  checkForUpdates: () => ipcRenderer.invoke('app:checkUpdates'),
  downloadAppUpdate: () => ipcRenderer.invoke('app:downloadUpdate'),
  installAppUpdate: () => ipcRenderer.invoke('app:installUpdate'),
  onUpdaterStatus: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('updater:status', handler);
    return () => ipcRenderer.removeListener('updater:status', handler);
  },

  syncWorkspacePush: () => ipcRenderer.invoke('workspace:syncPush'),
  syncWorkspacePreview: () => ipcRenderer.invoke('workspace:syncPullPreview'),
  syncWorkspaceRestore: (payload) => ipcRenderer.invoke('workspace:syncRestore', payload),

  listActivePorts: () => ipcRenderer.invoke('system:listPorts'),
  killPortPid: (pid) => ipcRenderer.invoke('system:killPid', pid),
  checkPortConflict: (projectId, command) => ipcRenderer.invoke('system:checkPortConflict', projectId, command),
  waitForPort: (port, timeoutMs) => ipcRenderer.invoke('system:waitForPort', port, timeoutMs),
  showNotification: (title, body) => ipcRenderer.invoke('system:notify', title, body),

  listCustomTemplates: () => ipcRenderer.invoke('templates:list'),
  saveProjectAsTemplate: (projectPath, templateName) => ipcRenderer.invoke('templates:saveFromProject', projectPath, templateName),
  deleteCustomTemplate: (templateName) => ipcRenderer.invoke('templates:delete', templateName),
  pickBannerImage: (projectId, storageMode) => ipcRenderer.invoke('projects:pickBanner', projectId, storageMode),
  pickIconImage: (projectId, storageMode) => ipcRenderer.invoke('projects:pickIcon', projectId, storageMode),
  onProjectsChanged: (cb) => {
    const handler = () => cb();
    ipcRenderer.on('projects:changed', handler);
    return () => ipcRenderer.removeListener('projects:changed', handler);
  },
  listFiles: (dirPath) => ipcRenderer.invoke('projects:listFiles', dirPath),
  readFilePreview: (filePath) => ipcRenderer.invoke('projects:readFilePreview', filePath),
  readEnvFile: (projectPath) => ipcRenderer.invoke('projects:readEnv', projectPath),
  saveEnvFile: (projectPath, content) => ipcRenderer.invoke('projects:saveEnv', projectPath, content),
  syncEnvFromExample: (projectPath) => ipcRenderer.invoke('projects:syncEnvFromExample', projectPath),
  ignoreEnvInGit: (projectPath) => ipcRenderer.invoke('projects:ignoreEnvInGit', projectPath),
  getDiskInfo: (projectPath) => ipcRenderer.invoke('projects:getDiskInfo', projectPath),
  cleanDepsDir: (projectPath, dirName) => ipcRenderer.invoke('projects:cleanDeps', projectPath, dirName),
  openFileExternal: (filePath) => ipcRenderer.invoke('actions:openExplorer', filePath),
  createProject: (payload) => ipcRenderer.invoke('projects:create', payload),
  cloneProject: (payload) => ipcRenderer.invoke('projects:clone', payload),
  moveProjectToGroup: (payload) => ipcRenderer.invoke('projects:moveToGroup', payload),
  publishToGitHub: (payload) => ipcRenderer.invoke('github:publish', payload),
  listGitHubRepos: () => ipcRenderer.invoke('github:listRepos'),
  verifyGitHubToken: (token) => ipcRenderer.invoke('github:verifyToken', token),
  getGitHubRepoHealth: (remoteUrl, forceRefresh) => ipcRenderer.invoke('github:repoHealth', remoteUrl, forceRefresh),
  getGitHubBatchHealth: (items, forceRefresh) => ipcRenderer.invoke('github:batchHealth', items, forceRefresh),
  dockerComposeStatus: (projectPath) => ipcRenderer.invoke('docker:status', projectPath),
  dockerComposeAction: (projectPath, action) => ipcRenderer.invoke('docker:action', projectPath, action),
  consumePendingDeepLink: () => ipcRenderer.invoke('app:consumePendingDeepLink'),
  onDeepLink: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('ui:deepLink', handler);
    return () => ipcRenderer.removeListener('ui:deepLink', handler);
  },
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  pickRootFolder: () => ipcRenderer.invoke('settings:pickFolder'),
  pickWallpaper: () => ipcRenderer.invoke('settings:pickWallpaper'),

  openVSCode: (projectPath) => ipcRenderer.invoke('actions:openVSCode', projectPath),
  openAntigravity: (projectPath) => ipcRenderer.invoke('actions:openAntigravity', projectPath),
  openEditor: (projectPath, editorId) => ipcRenderer.invoke('actions:openEditor', projectPath, editorId),
  detectEditors: (forceRefresh) => ipcRenderer.invoke('editors:detect', forceRefresh),
  pickCustomEditorExe: () => ipcRenderer.invoke('editors:pickExe'),
  openTerminal: (projectPath, shellType) => ipcRenderer.invoke('actions:openTerminal', projectPath, shellType),
  openExplorer: (projectPath) => ipcRenderer.invoke('actions:openExplorer', projectPath),
  openUrl: (url) => ipcRenderer.invoke('actions:openUrl', url),
  runProjectCommand: (projectPath, command) => ipcRenderer.invoke('actions:runCommand', projectPath, command),

  startProcess: (projectId, projectPath, command) => ipcRenderer.invoke('runner:start', projectId, projectPath, command),
  stopProcess: (projectId) => ipcRenderer.invoke('runner:stop', projectId),
  restartProcess: (projectId, projectPath, command) => ipcRenderer.invoke('runner:restart', projectId, projectPath, command),
  getRunningProcesses: () => ipcRenderer.invoke('runner:list'),
  onRunnerLog: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('runner:log', handler);
    return () => ipcRenderer.removeListener('runner:log', handler);
  },
  onRunnerStatus: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('runner:status', handler);
    return () => ipcRenderer.removeListener('runner:status', handler);
  },

  toggleWidget: () => ipcRenderer.invoke('widget:toggle'),
  getWidgetState: () => ipcRenderer.invoke('widget:state'),
  setWidgetAlwaysOnTop: (val) => ipcRenderer.invoke('widget:setAlwaysOnTop', val),
  focusMainWindow: () => ipcRenderer.invoke('window:focusMain'),
  showDesktopBehind: () => ipcRenderer.invoke('window:showDesktopBehind'),
  windowMinimize: () => ipcRenderer.invoke('window:minimize'),
  windowMaximize: () => ipcRenderer.invoke('window:maximize'),
  windowClose: () => ipcRenderer.invoke('window:close'),
  onOpenPalette: (cb) => {
    const handler = () => cb();
    ipcRenderer.on('ui:openPalette', handler);
    return () => ipcRenderer.removeListener('ui:openPalette', handler);
  },

  gitStatus: (projectPath) => ipcRenderer.invoke('git:status', projectPath),
  gitBranches: (projectPath) => ipcRenderer.invoke('git:branches', projectPath),
  gitCheckout: (projectPath, branch) => ipcRenderer.invoke('git:checkout', projectPath, branch),
  gitDiff: (projectPath) => ipcRenderer.invoke('git:diff', projectPath),
  gitStashList: (projectPath) => ipcRenderer.invoke('git:stashList', projectPath),
  gitStashSave: (projectPath, message, includeUntracked) => ipcRenderer.invoke('git:stashSave', projectPath, message, includeUntracked),
  gitStashApply: (projectPath, ref, pop) => ipcRenderer.invoke('git:stashApply', projectPath, ref, pop),
  gitStashDrop: (projectPath, ref) => ipcRenderer.invoke('git:stashDrop', projectPath, ref),
  gitFetch: (projectPath) => ipcRenderer.invoke('git:fetch', projectPath),
  gitFetchAll: () => ipcRenderer.invoke('git:fetchAll'),
  gitPull: (projectPath) => ipcRenderer.invoke('git:pull', projectPath),
  gitPullAll: () => ipcRenderer.invoke('git:pullAll'),
  gitActivity: (onlyMine) => ipcRenderer.invoke('git:activity', onlyMine),
  gitPush: (projectPath) => ipcRenderer.invoke('git:push', projectPath),
  gitCommitAll: (projectPath, message) => ipcRenderer.invoke('git:commitAll', projectPath, message),

  ptyAvailable: () => ipcRenderer.invoke('pty:available'),
  ptyList: (projectId) => ipcRenderer.invoke('pty:list', projectId),
  ptyCreate: (payload) => ipcRenderer.invoke('pty:create', payload),
  ptyWrite: (sessionId, data) => ipcRenderer.invoke('pty:write', sessionId, data),
  ptyResize: (sessionId, cols, rows) => ipcRenderer.invoke('pty:resize', sessionId, cols, rows),
  ptyKill: (sessionId) => ipcRenderer.invoke('pty:kill', sessionId),
  onPtyData: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('pty:data', handler);
    return () => ipcRenderer.removeListener('pty:data', handler);
  },
  onPtyExit: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('pty:exit', handler);
    return () => ipcRenderer.removeListener('pty:exit', handler);
  },
  getProjectTimeReport: (days) => ipcRenderer.invoke('analytics:projectTimeReport', days),
});
