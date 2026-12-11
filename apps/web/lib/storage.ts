const STORAGE_KEY = "ska_api_key";

export function loadApiKey(): string {
  if (typeof window === "undefined") {
    return "";
  }
  return window.localStorage.getItem(STORAGE_KEY) ?? "";
}

export function saveApiKey(key: string): void {
  window.localStorage.setItem(STORAGE_KEY, key);
}