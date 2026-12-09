/**
 * The path that a link from the time of hash URLs stands for: `/#/notes` is `/notes`.
 * Such links live on in bookmarks and arrive through the old GitHub Pages address.
 */
export function hashToPath({ search, hash }: { search: string; hash: string }) {
  return hash.startsWith('#/') ? `${hash.slice(1)}${search}` : null
}
