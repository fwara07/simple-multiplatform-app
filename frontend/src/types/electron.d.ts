export {};

declare global {
  interface Window {
    api?: {
      onNotification: (
        handler: (payload: { title: string; body: string; url?: string; tag?: string }) => void
      ) => () => void;
      showNotification: (title: string, body: string) => void;
    };
  }
}
