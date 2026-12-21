// SONETIQ para escritorio: ventana de Chromium con la app, permisos de audio y ajustes para tocar en vivo.
const { app, BrowserWindow, Menu, session, shell, powerSaveBlocker, ipcMain, dialog } = require('electron');
const path = require('path');

// En vivo el audio no puede esperar a un clic ni frenarse si la ventana queda detrás de otra.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.setAppUserModelId('com.sonetiq.app');

let win = null, playing = false, blocker = null;
const isMac = process.platform === 'darwin';

// Permisos que la app usa: micrófono (grabar avisos y ver los nombres de las interfaces),
// elegir la salida de audio, pantalla completa y mantener la pantalla encendida.
const ALLOWED = new Set(['media', 'speaker-selection', 'fullscreen', 'screen-wake-lock', 'wake-lock']);

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 380, minHeight: 560,
    backgroundColor: '#0b0b0c', title: 'SONETIQ', show: false, autoHideMenuBar: true,
    ...(isMac ? {} : { icon: path.join(__dirname, 'build', 'icon.png') }),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      backgroundThrottling: false, spellcheck: false
    }
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));

  // La app nunca navega a otra página; los enlaces externos se abren en el navegador.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());

  // Evita cerrar por error en pleno servicio.
  win.on('close', e => {
    if (!playing) return;
    const r = dialog.showMessageBoxSync(win, {
      type: 'warning', buttons: ['Seguir tocando', 'Cerrar SONETIQ'], defaultId: 0, cancelId: 0,
      title: 'SONETIQ', message: 'Hay una canción sonando.', detail: '¿Seguro que quieres cerrar SONETIQ? La música se detendrá.'
    });
    if (r === 0) e.preventDefault();
  });
  win.on('closed', () => { win = null; });
}

function buildMenu() {
  const openData = () => shell.openPath(app.getPath('userData'));
  const reload = () => {
    if (!win) return;
    if (playing && dialog.showMessageBoxSync(win, { type: 'warning', buttons: ['Cancelar', 'Recargar'], defaultId: 0, cancelId: 0, message: 'Hay una canción sonando.', detail: 'Recargar detiene la música.' }) === 0) return;
    win.webContents.reload();
  };
  const about = () => dialog.showMessageBox(win, {
    type: 'info', title: 'SONETIQ', message: 'SONETIQ ' + app.getVersion(),
    detail: 'Reproductor de secuencias multitrack para bandas de iglesia.\nTus canciones y ajustes se guardan en:\n' + app.getPath('userData')
  });
  const quit = () => win ? win.close() : app.quit();
  const view = { label: 'Ver', submenu: [
    { role: 'togglefullscreen', label: 'Pantalla completa' },
    { type: 'separator' },
    { role: 'resetZoom', label: 'Tamaño normal' },
    { role: 'zoomIn', label: 'Acercar' },
    { role: 'zoomOut', label: 'Alejar' },
    { type: 'separator' },
    { label: 'Recargar', click: reload },
    { role: 'toggleDevTools', label: 'Herramientas de desarrollo' }
  ] };
  // En Mac el menú de la app lleva Cmd+Q y hace falta el menú Edición para copiar y pegar en los campos de texto.
  const template = isMac ? [
    { label: app.name, submenu: [
      { label: 'Acerca de SONETIQ', click: about },
      { type: 'separator' },
      { label: 'Abrir carpeta de datos', click: openData },
      { type: 'separator' },
      { role: 'hide', label: 'Ocultar SONETIQ' },
      { role: 'hideOthers', label: 'Ocultar otros' },
      { role: 'unhide', label: 'Mostrar todo' },
      { type: 'separator' },
      { label: 'Salir de SONETIQ', accelerator: 'Cmd+Q', click: quit }
    ] },
    { label: 'Edición', submenu: [
      { role: 'undo', label: 'Deshacer' }, { role: 'redo', label: 'Rehacer' }, { type: 'separator' },
      { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }, { role: 'selectAll', label: 'Seleccionar todo' }
    ] },
    view,
    { label: 'Ventana', submenu: [ { role: 'minimize', label: 'Minimizar' }, { role: 'zoom', label: 'Zoom' }, { type: 'separator' }, { role: 'front', label: 'Traer todo al frente' } ] },
    { role: 'help', label: 'Ayuda', submenu: [ { label: 'Acerca de SONETIQ', click: about } ] }
  ] : [
    { label: 'SONETIQ', submenu: [
      { label: 'Abrir carpeta de datos', click: openData },
      { type: 'separator' },
      { label: 'Salir', accelerator: 'Alt+F4', click: quit }
    ] },
    view,
    { label: 'Ayuda', submenu: [ { label: 'Acerca de SONETIQ', click: about } ] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.on('playing', (_e, on) => {
  playing = !!on;
  // pantalla encendida y sin suspender mientras suena
  if (playing && blocker === null) blocker = powerSaveBlocker.start('prevent-display-sleep');
  if (!playing && blocker !== null) { powerSaveBlocker.stop(blocker); blocker = null; }
});
ipcMain.handle('open-data', () => shell.openPath(app.getPath('userData')));
ipcMain.handle('version', () => app.getVersion());

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_wc, perm, cb) => cb(ALLOWED.has(perm)));
  ses.setPermissionCheckHandler((_wc, perm) => ALLOWED.has(perm));
  ses.setDevicePermissionHandler(() => false);
  buildMenu();
  createWindow();
});
app.on('window-all-closed', () => app.quit());
