// Versão Windows: abre as mesmas telas numa janela própria.
const { app, BrowserWindow, ipcMain, net, protocol, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ESQUEMA = 'br.com.gazire.fnotas'; // volta do login do Google
const telas = path.join(__dirname, '..', 'dist');
let janela;
let endereco;

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

function receber(argumentos) {
  const url = argumentos.find((a) => a.startsWith(`${ESQUEMA}://`));
  if (url) { endereco = url; janela?.webContents.send('voltou', url); }
  if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); }
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAsDefaultProtocolClient(ESQUEMA);
  app.on('second-instance', (_e, argumentos) => receber(argumentos));

  app.whenReady().then(() => {
    protocol.handle('app', (pedido) => {
      const arquivo = path.join(telas, decodeURIComponent(new URL(pedido.url).pathname));
      if (!arquivo.startsWith(telas + path.sep)) return new Response('', { status: 404 });
      return net.fetch(pathToFileURL(arquivo).toString());
    });
    janela = new BrowserWindow({ width: 480, height: 840, autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.cjs') } });
    janela.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('https://')) shell.openExternal(url);
      return { action: 'deny' };
    });
    janela.loadURL('app://fnotas/index.html');
    janela.webContents.once('did-finish-load', () => endereco && janela.webContents.send('voltou', endereco));
    receber(process.argv);
  });

  ipcMain.handle('abrir', (_e, url) => { if (String(url).startsWith('https://')) return shell.openExternal(url); });
  app.on('window-all-closed', () => app.quit());
}
