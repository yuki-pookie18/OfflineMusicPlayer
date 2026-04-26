const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let mainWindow;

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 680,
    backgroundColor: "#12101a",
    title: "MusicPlayer",
    frame: false,
    webPreferences: {
      preload: path.join(__dirname, "src", "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, "src", "index.html"));
};

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

ipcMain.handle("dialog:open-audio", async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: "Add MP3 music",
    properties: ["openFile", "multiSelections"],
    filters: [{ name: "MP3 audio", extensions: ["mp3"] }]
  });

  if (canceled) {
    return [];
  }

  return filePaths.map((filePath) => ({
    path: filePath,
    fileUrl: pathToFileURL(filePath).href,
    name: path.basename(filePath, path.extname(filePath))
  }));
});

ipcMain.handle("dialog:open-cover", async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: "Choose album cover",
    properties: ["openFile"],
    filters: [
      { name: "Images", extensions: ["jpg", "jpeg", "png", "webp", "gif"] }
    ]
  });

  if (canceled || filePaths.length === 0) {
    return null;
  }

  const [filePath] = filePaths;

  return {
    path: filePath,
    fileUrl: pathToFileURL(filePath).href,
    name: path.basename(filePath)
  };
});

ipcMain.handle("window:minimize", () => {
  mainWindow?.minimize();
});

ipcMain.handle("window:maximize", () => {
  if (!mainWindow) {
    return false;
  }

  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
    return false;
  }

  mainWindow.maximize();
  return true;
});

ipcMain.handle("window:close", () => {
  mainWindow?.close();
});
