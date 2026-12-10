/**
 * True when a character name means the person appears as themselves: documentaries,
 * award shows, talk and making-of appearances. TMDB uses "Self", "Himself", "Herself",
 * often with extras like "Self - Host" or "Himself (archive footage)".
 */
export function isSelfRole(character: string | null | undefined): boolean {
  if (!character) return false
  return /^\s*self\b/i.test(character) || /\b(him|her|them|your|my)sel(f|ves)\b/i.test(character)
}
