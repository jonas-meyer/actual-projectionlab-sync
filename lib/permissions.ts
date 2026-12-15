// The bridge host is unknown at build time, so the manifest lists broad
// optional_host_permissions and the bridge origin is requested at runtime:
// https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions

/**
 * Match pattern for the bridge origin, e.g. "https://api.example.com/*".
 * Null for an invalid URL, or for http to anything but loopback: every bridge
 * request carries the API key and encryption password.
 */
export function bridgeOriginPattern(bridgeUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(bridgeUrl);
  } catch {
    return null;
  }
  const isLoopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLoopback)) return null;
  return `${url.origin}/*`;
}

export async function hasBridgePermission(bridgeUrl: string): Promise<boolean> {
  const pattern = bridgeOriginPattern(bridgeUrl);
  if (!pattern) return false;
  return browser.permissions.contains({ origins: [pattern] });
}

/** Must be called within a user gesture. */
export async function ensureBridgePermission(bridgeUrl: string): Promise<boolean> {
  const pattern = bridgeOriginPattern(bridgeUrl);
  if (!pattern) return false;
  return browser.permissions.request({ origins: [pattern] });
}
