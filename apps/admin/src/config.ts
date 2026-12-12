export const config = {
  /** Fictional data, answered in the browser by src/mocks. */
  demo: __DEMO__,
  apiUrl: `${import.meta.env.VITE_API_URL ?? ''}/api`,
  /** The association routes are a proposal: the backend does not have them yet (docs/API_INTEGRATION.md). */
  associationApi: __DEMO__ || import.meta.env.VITE_ASSOCIATION_API === 'true',
};
