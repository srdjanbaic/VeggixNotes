const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let notesWindow;

function createWindow() {
    notesWindow = new BrowserWindow({
        width: 1000,
        height: 700,
        minWidth: 750,
        minHeight: 500,
        frame: false,
        backgroundColor: '#1e1e24',
        icon: path.join(__dirname, 'assets/veggixnotes.png'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    notesWindow.loadFile(path.join(__dirname, 'src/index.html'));

    // Privremeno otvaranje Developer Tools
}

app.whenReady().then(() => {
    createWindow();

    ipcMain.on('window-minimize', () => {
        if (notesWindow) notesWindow.minimize();
    });

    ipcMain.on('window-close', () => {
        if (notesWindow) notesWindow.close();
    });

    ipcMain.on('window-maximize', () => {
        if (!notesWindow) return;

        if (notesWindow.isMaximized()) {
            notesWindow.unmaximize();
        } else {
            notesWindow.maximize();
        }
    });
});

app.on('window-all-closed', () => {
    app.quit();
});
