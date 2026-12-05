/** Extracts only facts the user states plainly. Capped, newest value wins. */
const RULES: [RegExp, string][] = [
  [/\bmy name is ([\p{L}'-]{2,20})/iu, 'Owner name: '],
  [/\bismim ([\p{L}'-]{2,20})/iu, 'Owner name: '],
  [/\bi (?:really )?(?:like|love) (?!you\b)([\p{L} '-]{2,30})/iu, 'Owner likes: '],
];

export function updateMemory(memory: string[], text: string): string[] {
  let next = memory;
  for (const [re, label] of RULES) {
    const value = text.match(re)?.[1]?.trim();
    if (!value) continue;
    const line = label + value;
    next = next.filter((m) => (label === 'Owner name: ' ? !m.startsWith(label) : m !== line)).concat(line);
  }
  return next.slice(-12);
}
