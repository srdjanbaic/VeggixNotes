
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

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
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

ipcMain.handle('export-note', async (event, data) => {
    const format = data?.format;
    const title = typeof data?.title === 'string' ? data.title : 'Untitled note';
    const content = typeof data?.content === 'string' ? data.content : '';

    if (!['txt', 'pdf'].includes(format)) {
        throw new Error('Unsupported export format.');
    }

    const safeTitle = title
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
        .trim() || 'Untitled note';

    const filters = format === 'txt'
        ? [{ name: 'Text Files', extensions: ['txt'] }]
        : [{ name: 'PDF Files', extensions: ['pdf'] }];

    const result = await dialog.showSaveDialog(notesWindow, {
        defaultPath: `${safeTitle}.${format}`,
        filters
    });

    if (result.canceled || !result.filePath) {
        return { canceled: true };
    }

    if (format === 'txt') {
        await fs.promises.writeFile(
            result.filePath,
            `${title}\n\n${content}`,
            'utf8'
        );
        return { success: true, filePath: result.filePath };
    }

    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {
                    font-family: Arial, sans-serif;
                    color: #222;
                    padding: 35px;
                    line-height: 1.6;
                }
                h1 {
                    font-size: 24px;
                    margin-bottom: 25px;
                    overflow-wrap: break-word;
                }
                .content {
                    font-size: 12pt;
                    white-space: pre-wrap;
                    overflow-wrap: break-word;
                }
            </style>
        </head>
        <body>
            <h1>${escapeHtml(title)}</h1>
            <div class="content">${escapeHtml(content)}</div>
        </body>
        </html>
    `;

    const pdfWindow = new BrowserWindow({
        show: false,
        webPreferences: {
            contextIsolation: true,
            sandbox: true
        }
    });

    try {
        await pdfWindow.loadURL(
            'data:text/html;charset=utf-8,' + encodeURIComponent(html)
        );

        const pdfBuffer = await pdfWindow.webContents.printToPDF({
            pageSize: 'A4',
            printBackground: true,
            margins: {
                top: 0.5,
                bottom: 0.5,
                left: 0.5,
                right: 0.5
            }
        });

        await fs.promises.writeFile(result.filePath, pdfBuffer);

        return { success: true, filePath: result.filePath };
    } finally {
        if (!pdfWindow.isDestroyed()) {
            pdfWindow.close();
        }
    }
});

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

