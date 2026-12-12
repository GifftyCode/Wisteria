/** Remembers which company a person is working in. The server still checks they belong to it. */
export const workspaceCookie = "workspace";

export function rememberWorkspace(slug: string) {
  document.cookie = `${workspaceCookie}=${encodeURIComponent(slug)}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
