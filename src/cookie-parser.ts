/**
 * Simple cookie parser utility
 */

/**
 * Parse a cookie header string into an object
 * @param cookieHeader - The Cookie header value
 * @returns Parsed cookies as key-value pairs
 */
export function parse(cookieHeader: string): Record<string, string> {
  const cookies: Record<string, string> = {};

  if (!cookieHeader) {
    return cookies;
  }

  cookieHeader.split(';').forEach((cookie) => {
    const [name, ...rest] = cookie.trim().split('=');
    if (name) {
      cookies[name] = rest.join('=');
    }
  });

  return cookies;
}
