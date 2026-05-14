export const isElectron =
  typeof window !== 'undefined' && 'api' in window;

export function useIsElectron(): boolean {
  return isElectron;
}