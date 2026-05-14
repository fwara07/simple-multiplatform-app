import { contextBridge, ipcRenderer } from 'electron';

console.log('preload loaded');

contextBridge.exposeInMainWorld('api', {
  onNotification: (handler: (payload: any) => void) => {
    const listener = (_: unknown, payload: any) => handler(payload);
    ipcRenderer.on('notification', listener);
    return () => ipcRenderer.removeListener('notification', listener);
  },
  showNotification: (title: string, body: string) => {
    ipcRenderer.send("show-notification", { title, body });
  },
});
