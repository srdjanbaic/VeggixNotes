const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('veggixNotes', {
    minimize: () => ipcRenderer.send('window-minimize'),
    close: () => ipcRenderer.send('window-close'),
    maximize: () => ipcRenderer.send('window-maximize'),

    exportNote: (data) => ipcRenderer.invoke('export-note', data)
});
