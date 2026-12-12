export const config = {
  /** Fictional data, answered in the browser by src/mocks. */
  demo: __DEMO__,
  apiUrl: `${import.meta.env.VITE_API_URL ?? ''}/api`,
  /**
   * The full mission workflow (accept, decline, return, contradictions) is a proposal that only the demo server has.
   * The real backend has member accounts and their visits instead (docs/API_INTEGRATION.md).
   */
  associationApi: __DEMO__ || import.meta.env.VITE_ASSOCIATION_API === 'true',
};
