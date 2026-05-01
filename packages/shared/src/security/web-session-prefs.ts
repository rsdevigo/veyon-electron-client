const SESSION_LAST_API_BASE_KEY = 'veyon:web:session-last-api-base';

/**
 * Non-secret preview of last API base URL for the browser SPA (sessionStorage only).
 * Passwords must never use this mechanism.
 */
export function readWebSessionLastApiBase(): string | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const v = sessionStorage.getItem(SESSION_LAST_API_BASE_KEY);
    const t = v?.trim();
    return t ? t : null;
  } catch {
    return null;
  }
}

export function writeWebSessionLastApiBase(url: string): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(SESSION_LAST_API_BASE_KEY, url.trim());
  } catch {
    /* quota / privacy mode */
  }
}
