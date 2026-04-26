const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("mochaArch", {
  chooseAudioFiles: () => ipcRenderer.invoke("dialog:open-audio"),
  chooseCoverImage: () => ipcRenderer.invoke("dialog:open-cover"),
  minimizeWindow: () => ipcRenderer.invoke("window:minimize"),
  maximizeWindow: () => ipcRenderer.invoke("window:maximize"),
  closeWindow: () => ipcRenderer.invoke("window:close")
});
