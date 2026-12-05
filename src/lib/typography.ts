const NBSP = '\u00A0';

/**
 * Normalizes an i18next language code (e.g. 'pl-PL', 'ua', 'uk-UA', 'en-US')
 * to its primary language subtag.
 */
export function normalizeLanguage(language?: string): string {
  const base = (language ?? 'pl').toLowerCase().split(/[-_]/)[0];
  return base === 'ua' ? 'uk' : base;
}

/**
 * Language-specific patterns for short words (orphans / "wiszące spójniki")
 * that should not be left stranded at the end of a line.
 */
const HANGING_WORD_PATTERNS: Record<string, RegExp> = {
  // Polish: single-letter conjunctions and prepositions (a, i, o, u, w, z)
  pl: /(?<=^|[\s(„"«—–-])([aiouwzAIOUWZ]) +(?=\S)/g,
  // Ukrainian: single-letter prepositions, conjunctions, and particles
  uk: /(?<=^|[\s(„"«—–-])([авзійоуяєАВЗІЙОУЯЄ]) +(?=\S)/gu,
  // English: single-letter words (a, I)
  en: /(?<=^|[\s("“‘«—–-])([aAI]) +(?=\S)/g,
};

/**
 * Applies language-appropriate typographic line-breaking rules to text,
 * binding hanging single-letter words to the following word with a
 * non-breaking space so they are not stranded at the end of a line.
 */
export function formatTextForLanguage(text: string, language?: string): string {
  const lang = normalizeLanguage(language);
  const pattern = HANGING_WORD_PATTERNS[lang];
  if (!pattern) return text;

  return text.replace(pattern, `$1${NBSP}`);
}
