import type { QueryClient } from "@tanstack/react-query";

const WS_URL =
  (import.meta.env.VITE_API_URL ?? "http://localhost:3000").replace(
    /^http/,
    "ws",
  ) + "/ws";

type InvalidateMsg = {
  type: "invalidate";
  entity: "users" | "courses" | "me";
  id?: string;
};
type NotificationMsg = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
};
type PrintMsg = { type: "print"; url: string; copies?: number };
type ServerMsg = InvalidateMsg | NotificationMsg | PrintMsg;

let activeSocket: WebSocket | null = null;
let activeUserId: string | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let shouldStay = false;

export function connectClientWS(userId: string, queryClient: QueryClient) {
  // Already connected for this user? Do nothing.
  if (
    activeUserId === userId &&
    activeSocket &&
    activeSocket.readyState !== WebSocket.CLOSED
  ) {
    return;
  }

  disconnectWS();

  shouldStay = true;
  activeUserId = userId;

  const open = () => {
    if (!shouldStay) return;

    const ws = new WebSocket(`${WS_URL}?userId=${encodeURIComponent(userId)}`);
    activeSocket = ws;

    ws.addEventListener("open", () => console.log("[ws] connected as", userId));

    ws.addEventListener("message", (event) => {
      let msg: ServerMsg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      // Cache invalidation
      if ("type" in msg && msg.type === "invalidate") {
        const key =
          msg.entity === "users"
            ? ["users"]
            : msg.entity === "courses"
              ? ["courses"]
              : ["me"];
        console.log("[ws] invalidate", key);
        queryClient.invalidateQueries({ queryKey: key });
        return;
      }

      // Notifications — route through Electron IPC if available, else browser API
      if (!("type" in msg) && "title" in msg) {
        if (window.api?.showNotification) {
          window.api.showNotification(msg.title, msg.body);
        } else if (
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          const n = new Notification(msg.title, {
            body: msg.body,
            icon: "/icons/logo.png",
            tag: msg.tag || "",
          });
          setTimeout(() => n.close(), 5000);
        }
      }
    });

    ws.addEventListener("close", () => {
      activeSocket = null;
      if (!shouldStay) return;
      console.warn("[ws] disconnected, retrying in 3s");
      reconnectTimer = setTimeout(open, 3000);
    });
  };

  open();
}

export function disconnectWS() {
  shouldStay = false;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (activeSocket) {
    activeSocket.close();
    activeSocket = null;
  }
  activeUserId = null;
}
