/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Address of Aziz's API, such as http://localhost:8000. Empty: the user app uses its fake API (src/api/mock.ts). */
  readonly VITE_API_URL?: string;
}
