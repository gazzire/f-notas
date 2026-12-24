const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('janelaWindows', {
  abrir: (url) => ipcRenderer.invoke('abrir', url),
  aoVoltar: (f) => ipcRenderer.on('voltou', (_e, url) => f(url)),
});
