import { useState, useEffect } from "react";

type NotificationOptions = {
  title: string;
  body: string;
  icon: string;
  tag: string; // same tag replaces a previous notification instead of stacking
  requireInteraction: boolean; // notification stays until user dismisses it
};

type PermissionStatus = NotificationPermission | "unsupported";

export function useNotification() {
  const [permission, setPermission] = useState<PermissionStatus>(() => {
    if (!("Notification" in window)) return "unsupported";
    return Notification.permission;
  });

  // Sync if the user changes permission in browser settings
  useEffect(() => {
    if (!("Notification" in window)) return;
    setPermission(Notification.permission);
  }, []);

  const requestPermission = async (): Promise<PermissionStatus> => {
    if (!("Notification" in window)) return "unsupported";
    const result = await Notification.requestPermission();
    setPermission(result);
    return result;
  };

  const notify = async ({
    title,
    body,
    icon,
    tag,
    requireInteraction,
  }: NotificationOptions): Promise<Notification | null> => {
    // Electron path: hand off to main process
    if (window.api?.showNotification) {
      window.api.showNotification(title, body);
      return null;
    }
    if (!("Notification" in window)) return null;

    // Auto-request if not yet decided
    if (Notification.permission === "default") {
      const result = await requestPermission();
      if (result !== "granted") return null;
    }

    if (Notification.permission !== "granted") return null;

    const notification = new Notification(title, {
      body,
      icon,
      tag,
      requireInteraction,
    });

    // Auto-close after 5s unless requireInteraction is set
    if (!requireInteraction) {
      setTimeout(() => notification.close(), 5000);
    }

    return notification;
  };

  return { notify, requestPermission, permission };
}
