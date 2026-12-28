/** Turns user input into a MySQL boolean full-text query, or a LIKE pattern for short words. */
export function searchTerms(input: string) {
  const words = input
    .normalize('NFC')
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, 6);
  // InnoDB does not index words shorter than three characters.
  const indexed = words.filter((word) => word.length >= 3);
  return {
    fullText: indexed.length > 0 ? indexed.map((word) => `+${word}*`).join(' ') : null,
    like: `%${words.join(' ').replace(/[\\%_]/g, '\\$&')}%`,
  };
}
