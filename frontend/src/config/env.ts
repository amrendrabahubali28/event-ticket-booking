/**
 * Returns the normalized backend base URL from the API_BASE_URL environment variable.
 * Trailing slashes are removed so endpoint paths join cleanly.
 */
export function getApiBaseUrl(): string {
  const rawUrl =
    import.meta.env.API_BASE_URL ??
    import.meta.env.VITE_API_BASE_URL ??
    '';
  return String(rawUrl).trim().replace(/\/+$/, '');
}
