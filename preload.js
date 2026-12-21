// Puente mínimo entre la página y la app de escritorio.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sonetiq', {
  desktop: true,
  platform: process.platform,
  setPlaying: on => ipcRenderer.send('playing', !!on),
  openData: () => ipcRenderer.invoke('open-data'),
  version: () => ipcRenderer.invoke('version')
});
