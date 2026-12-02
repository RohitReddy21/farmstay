// After a new deploy, tabs opened earlier still reference the old build's chunk files,
// which no longer exist. Reload once to pick up the new build instead of showing an error.
const CHUNK_ERROR_PATTERN = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError/i;
const RELOAD_KEY = 'chunk-reload-at';

export function reloadForNewDeploy() {
    try {
        const lastReload = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
        if (Date.now() - lastReload < 10000) return false;
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch {
        // Storage unavailable: still try one reload.
    }
    window.location.reload();
    return true;
}

export const isChunkLoadError = (error) => CHUNK_ERROR_PATTERN.test(String(error?.message || error || ''));
