import { app, BrowserWindow } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Notification } from "electron";
import { execFile } from "node:child_process";
import { ipcMain } from "electron";

const USER_ID = process.env.USER_ID ?? "office-desktop-1"; // replace with real auth later

async function printUrl(url: string, copies: number = 1) {
  console.log(`[print] starting — url=${url} copies=${copies}`);
  showNotification("Print starting", url);

  const printWin = new BrowserWindow({
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });

  try {
    console.log("[print] loading URL...");
    await printWin.loadURL(url);
    console.log("[print] URL loaded, sending to printer...");

    const printers = await printWin.webContents.getPrintersAsync();
    console.log("[print] available printers:", printers);

    await new Promise<void>((resolve, reject) => {
      printWin.webContents.print(
        { silent: true, printBackground: true, copies },
        (success, errorType) => {
          if (success) resolve();
          else reject(new Error(errorType || "unknown print error"));
        },
      );
    });

    console.log("[print] success");
    showNotification("Print sent", `Sent to printer: ${url}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[print] failed:", msg);
    showNotification("Print failed", msg);
  } finally {
    printWin.close();
  }
}

function showNotification(title: string, body: string) {
  if (process.platform === "darwin") {
    const escape = (s: string) => s.replace(/"/g, '\\"');
    execFile("osascript", [
      "-e",
      `display notification "${escape(body)}" with title "${escape(title)}"`,
    ]);
  } else {
    new Notification({ title, body }).show();
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = !app.isPackaged;

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.mjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    win.loadURL("http://localhost:5173");
    win.webContents.openDevTools();
  } else {
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  win.webContents.on("did-finish-load", async () => {
    const printers = await win.webContents.getPrintersAsync();
    console.log("[startup] system printers:", printers);
  });

  // Connect to server's SSE stream
  const connectWS = () => {
    const ws = new WebSocket(
      `ws://localhost:3000/ws?userId=${encodeURIComponent(USER_ID)}`,
    );

    ws.addEventListener("open", () => {
      console.log("WS connected");
    });

    ws.addEventListener("message", (event) => {
      try {
        const payload = JSON.parse(event.data as string);
        console.log("WS received:", payload);

        if (payload.type === "print") {
          printUrl(payload.url, payload.copies);
        }
      } catch (err) {
        console.error("WS parse error:", err);
      }
    });

    ws.addEventListener("close", () => {
      console.warn("WS disconnected, retrying in 3s");
      setTimeout(connectWS, 3000);
    });

    ws.addEventListener("error", () => {
      // 'close' fires right after, where we retry
    });
  };

  connectWS();
}

console.log("Notification.isSupported():", Notification.isSupported());

if (process.platform === "win32") {
  app.setAppUserModelId("com.yourname.myapp"); // match your build.appId in package.json
}

ipcMain.on(
  "show-notification",
  (_event, { title, body }: { title: string; body: string }) => {
    showNotification(title, body);
  },
);

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
