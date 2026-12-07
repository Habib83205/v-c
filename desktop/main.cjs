const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { app, BrowserWindow, Menu, shell, dialog } = require('electron');

// Allow immediate game SFX & comedy audio playback without autoplay blocking
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const appRoot = app.getAppPath();
let httpServer = null;
let mainWindow = null;

function resolveExternalEnvPath() {
  const exeDir =
    process.env.PORTABLE_EXECUTABLE_DIR ||
    (app.isPackaged ? path.dirname(process.execPath) : appRoot);
  const candidate = path.join(exeDir, '.env');
  return fs.existsSync(candidate) ? candidate : null;
}

async function startEmbeddedServer() {
  const userDataRuntime = path.join(app.getPath('userData'), 'runtime');
  fs.mkdirSync(userDataRuntime, { recursive: true });

  process.env.VNC_DATA_DIR = userDataRuntime;
  process.env.VNC_CLIENT_DIST = path.join(appRoot, 'client', 'dist');
  process.env.CORS_ORIGIN = '*';

  const externalEnv = resolveExternalEnvPath();
  if (externalEnv) {
    process.env.VNC_ENV_PATH = externalEnv;
  }

  const serverEntry = path.join(appRoot, 'server', 'dist', 'server', 'src', 'index.js');
  const configEntry = path.join(appRoot, 'server', 'dist', 'server', 'src', 'config.js');

  const [{ createApp }, { loadConfig }] = await Promise.all([
    import(pathToFileURL(serverEntry).href),
    import(pathToFileURL(configEntry).href),
  ]);

  const config = loadConfig();
  const expressApp = createApp(config);

  httpServer = http.createServer(expressApp);

  await new Promise((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(0, '127.0.0.1', () => resolve());
  });

  const addr = httpServer.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to bind local game server port.');
  }

  return `http://127.0.0.1:${addr.port}`;
}

function createMainWindow(serverUrl) {
  const iconPath = path.join(appRoot, 'desktop', 'icon.ico');
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    useContentSize: true,
    minWidth: 960,
    minHeight: 540,
    show: true,
    backgroundColor: '#140E24',
    autoHideMenuBar: true,
    title: 'V&C.exe — Talent installed. Opportunity pending.',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  Menu.setApplicationMenu(null);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(serverUrl)) {
      void shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  win.webContents.on('did-fail-load', (_event, code, desc, url) => {
    console.error(`[V&C.exe] Failed to load ${url}: ${code} ${desc}`);
  });

  win.on('closed', () => {
    mainWindow = null;
  });

  void win.loadURL(serverUrl);
  return win;
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      const serverUrl = await startEmbeddedServer();
      console.log(`[V&C.exe] Embedded server ready at ${serverUrl}`);
      mainWindow = createMainWindow(serverUrl);
    } catch (err) {
      const message = err instanceof Error ? err.stack || err.message : String(err);
      console.error('[V&C.exe] Startup Error:', message);
      dialog.showErrorBox('V&C.exe Startup Error', message);
      app.quit();
    }
  });

  app.on('window-all-closed', () => {
    app.quit();
  });

  app.on('before-quit', () => {
    if (httpServer) {
      try {
        httpServer.close();
      } catch {
        // ignore close errors during exit
      }
      httpServer = null;
    }
  });
}
