const { contextBridge, ipcRenderer } = require('electron');
function sync(channel, ...args) {
  const response = ipcRenderer.sendSync(channel, ...args);
  if (!response?.ok) throw Error(response?.error || '本机进度读写失败');
  return response.value;
}
contextBridge.exposeInMainWorld('greensDesktop', {
  getItem: (key) => sync('profile:get', key),
  setItem: (key, raw) => sync('profile:set', key, raw),
  picture: (data) => ipcRenderer.invoke('file:picture', data),
  import: () => ipcRenderer.invoke('file:import'),
  export: (raw) => ipcRenderer.invoke('file:export', raw),
  fullscreen: () => ipcRenderer.invoke('game:fullscreen'),
  quit: () => ipcRenderer.invoke('game:quit'),
});
