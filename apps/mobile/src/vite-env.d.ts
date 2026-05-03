/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Set by Tauri at build time when targeting a mobile/desktop shell. */
  readonly TAURI_PLATFORM?: string;
  readonly TAURI_ENV_PLATFORM?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
