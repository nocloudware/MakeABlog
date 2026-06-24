const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('makeablog', {
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  verifyGithub: (token) => ipcRenderer.invoke('verify-github', token),
  verifyCloudflare: (token) => ipcRenderer.invoke('verify-cloudflare', token),
  deploy: (config) => ipcRenderer.invoke('deploy', config)
});
