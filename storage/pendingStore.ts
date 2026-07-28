export interface PendingFile {
  uri: string;
  name: string;
  size: number;
}

const store = new Map<string, PendingFile>();

export function setPending(id: string, file: PendingFile) {
  store.set(id, file);
}

export function getPending(id: string): PendingFile | undefined {
  return store.get(id);
}

export function deletePending(id: string) {
  store.delete(id);
}

let _lastInitialUrl: string | null = null;

export function setLastInitialUrl(url: string | null) {
  _lastInitialUrl = url;
}

export function getLastInitialUrl(): string | null {
  return _lastInitialUrl;
}
