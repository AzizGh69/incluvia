/**
 * For the online demo only: "admin" becomes "admin@<domain>". `domain` is VITE_SHORT_LOGINS, set by
 * backend/scripts/online.py when it builds the apps. Without it, the text is kept as it is.
 */
export const completeLogin = (login: string, domain?: string) => {
  const value = login.trim();
  return domain && value && !value.includes('@') ? `${value}@${domain}` : value;
};
