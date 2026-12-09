// Outlook / Word write some symbols as an ordinary letter in the Wingdings
// font: AutoCorrect turns ":)" into `<span style="font-family:Wingdings">J</span>`,
// and bullet lists use "§", "Ø" or "ü" in that font. On Windows the font draws
// the symbol; everywhere else (Android, iOS, macOS, Linux) there is no
// Wingdings and the reader sees a stray "J". The plain-text part of the same
// message already carries the real character (U+263A), which is why the list
// preview looks right while the opened message does not.
//
// The reader rewrites the text of every Wingdings run into the Unicode
// characters Unicode 7 encoded for the font. It does so on the DOM DOMPurify
// parsed, from one of its hooks, and only by setting text nodes' nodeValue:
// no markup is produced or re-read, and DOMPurify's own serialisation stays
// the last step (a string tokenizer would read some markup differently from
// the browser).
//
// Same table and same rules as Bulwark Mobile 564a18c5 (src/lib/wingdings.ts,
// whose pass is page source for its WebView): a message shows the same
// symbols in the app and in the webmail. A change to one goes to the other.

/**
 * Wingdings code point (0x21..0xFF) → Unicode. Where the exact Unicode 7
 * character is rarely present in system fonts, a common look-alike is used
 * instead (the checks, crosses and arrows Outlook lists use), so the symbol
 * shows rather than a missing-glyph box. Nothing maps to ASCII.
 */
export const WINGDINGS: Readonly<Record<number, string>> = {
  0x21: '\u{1F589}', 0x22: '✂', 0x23: '✁', 0x24: '\u{1F453}', 0x25: '\u{1F56D}',
  0x26: '\u{1F56E}', 0x27: '\u{1F56F}', 0x28: '\u{1F57F}', 0x29: '✆', 0x2a: '\u{1F582}',
  0x2b: '\u{1F583}', 0x2c: '\u{1F4EA}', 0x2d: '\u{1F4EB}', 0x2e: '\u{1F4EC}', 0x2f: '\u{1F4ED}',
  0x30: '\u{1F5C0}', 0x31: '\u{1F5C1}', 0x32: '\u{1F5CE}', 0x33: '\u{1F5CF}', 0x34: '\u{1F5D0}',
  0x35: '\u{1F5C4}', 0x36: '⌛', 0x37: '\u{1F5AE}', 0x38: '\u{1F5B0}', 0x39: '\u{1F5B2}',
  0x3a: '\u{1F5B3}', 0x3b: '\u{1F5B4}', 0x3c: '\u{1F5AB}', 0x3d: '\u{1F5AC}', 0x3e: '✇',
  0x3f: '✍', 0x40: '\u{1F58E}', 0x41: '✌', 0x42: '\u{1F44C}', 0x43: '\u{1F44D}',
  0x44: '\u{1F44E}', 0x45: '☜', 0x46: '☞', 0x47: '☝', 0x48: '☟',
  0x49: '\u{1F590}',
  // J K L: the AutoCorrect smileys :) :| :(
  0x4a: '☺', 0x4b: '\u{1F610}', 0x4c: '☹',
  0x4d: '\u{1F4A3}', 0x4e: '☠', 0x4f: '\u{1F3F3}', 0x50: '\u{1F3F1}', 0x51: '✈',
  0x52: '☼', 0x53: '\u{1F4A7}', 0x54: '❄', 0x55: '\u{1F546}', 0x56: '✞',
  0x57: '\u{1F548}', 0x58: '✠', 0x59: '✡', 0x5a: '☪', 0x5b: '☯',
  0x5c: 'ॐ', 0x5d: '☸', 0x5e: '♈', 0x5f: '♉', 0x60: '♊',
  0x61: '♋', 0x62: '♌', 0x63: '♍', 0x64: '♎', 0x65: '♏',
  0x66: '♐', 0x67: '♑', 0x68: '♒', 0x69: '♓', 0x6a: '\u{1F670}',
  0x6b: '\u{1F675}', 0x6c: '●', 0x6d: '\u{1F53E}', 0x6e: '■', 0x6f: '□',
  0x70: '\u{1F790}', 0x71: '❑', 0x72: '❒', 0x73: '⬧', 0x74: '⧫',
  0x75: '◆', 0x76: '❖', 0x77: '⬥', 0x78: '⌧', 0x79: '⮹',
  0x7a: '⌘', 0x7b: '\u{1F3F5}', 0x7c: '\u{1F3F6}', 0x7d: '\u{1F676}', 0x7e: '\u{1F677}',
  0x80: '⓪', 0x81: '①', 0x82: '②', 0x83: '③', 0x84: '④',
  0x85: '⑤', 0x86: '⑥', 0x87: '⑦', 0x88: '⑧', 0x89: '⑨',
  0x8a: '⑩', 0x8b: '⓿', 0x8c: '❶', 0x8d: '❷', 0x8e: '❸',
  0x8f: '❹', 0x90: '❺', 0x91: '❻', 0x92: '❼', 0x93: '❽',
  0x94: '❾', 0x95: '❿', 0x96: '\u{1F662}', 0x97: '\u{1F660}', 0x98: '\u{1F661}',
  0x99: '\u{1F663}', 0x9a: '\u{1F65E}', 0x9b: '\u{1F65C}', 0x9c: '\u{1F65D}', 0x9d: '\u{1F65F}',
  0x9e: '·', 0x9f: '•', 0xa1: '⚪', 0xa2: '\u{1F786}', 0xa3: '\u{1F788}',
  0xa4: '◉', 0xa5: '◎', 0xa6: '\u{1F53F}', 0xa7: '▪', 0xa8: '◻',
  0xa9: '\u{1F7C2}', 0xaa: '✦', 0xab: '★', 0xac: '✶', 0xad: '✴',
  0xae: '✹', 0xaf: '✵', 0xb0: '⯐', 0xb1: '⌖', 0xb2: '⟡',
  0xb3: '⌑', 0xb4: '⯑', 0xb5: '✪', 0xb6: '✰',
  // 0xB7..0xC2: clock faces one o'clock .. twelve o'clock
  0xb7: '\u{1F550}', 0xb8: '\u{1F551}', 0xb9: '\u{1F552}', 0xba: '\u{1F553}', 0xbb: '\u{1F554}',
  0xbc: '\u{1F555}', 0xbd: '\u{1F556}', 0xbe: '\u{1F557}', 0xbf: '\u{1F558}', 0xc0: '\u{1F559}',
  0xc1: '\u{1F55A}', 0xc2: '\u{1F55B}',
  0xc3: '⮰', 0xc4: '⮱', 0xc5: '⮲', 0xc6: '⮳', 0xc7: '⮴',
  0xc8: '⮵', 0xc9: '⮶', 0xca: '⮷', 0xcb: '\u{1F66A}', 0xcc: '\u{1F66B}',
  0xcd: '\u{1F655}', 0xce: '\u{1F654}', 0xcf: '\u{1F657}', 0xd0: '\u{1F656}', 0xd1: '\u{1F650}',
  0xd2: '\u{1F651}', 0xd3: '\u{1F652}', 0xd4: '\u{1F653}', 0xd5: '⌫', 0xd6: '⌦',
  // 0xD7..0xDA: arrowheads; Ø (0xD8) is Outlook's "➢" list bullet
  0xd7: '⮘', 0xd8: '➢', 0xd9: '⮙', 0xda: '⮛',
  0xdb: '⮈', 0xdc: '⮊', 0xdd: '⮉', 0xde: '⮋',
  // 0xDF..0xEE: arrows; è (0xE8) is the "➔" Outlook offers for "->"
  0xdf: '←', 0xe0: '→', 0xe1: '↑', 0xe2: '↓', 0xe3: '↖',
  0xe4: '↗', 0xe5: '↙', 0xe6: '↘', 0xe7: '⬅', 0xe8: '➔',
  0xe9: '⬆', 0xea: '⬇', 0xeb: '⬉', 0xec: '⬈', 0xed: '⬋',
  0xee: '⬊', 0xef: '⇦', 0xf0: '⇨', 0xf1: '⇧', 0xf2: '⇩',
  0xf3: '⬄', 0xf4: '⇳', 0xf5: '⬀', 0xf6: '⬁', 0xf7: '⬃',
  0xf8: '⬂', 0xf9: '▭', 0xfa: '▫',
  // û ü ý þ: ballot x, light check mark, ballot box with x, with check
  0xfb: '✗', 0xfc: '✓', 0xfd: '☒', 0xfe: '☑',
};

/** What a Windows-1252 decoder made of the bytes 0x80..0x9F. */
export const CP1252_BYTES: Readonly<Record<string, number>> = {
  '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85,
  '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a,
  '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e, '‘': 0x91, '’': 0x92,
  '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97,
  '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c,
  'ž': 0x9e, 'Ÿ': 0x9f,
};


const HAS = Object.prototype.hasOwnProperty;

/** The Wingdings byte a character of a Wingdings run stands for, if any. */
function wingdingsByte(ch: string): number | null {
  const cp = ch.codePointAt(0)!;
  // Symbol fonts are also addressed through the private use area F020..F0FF.
  if (cp >= 0xf021 && cp <= 0xf0ff) return cp - 0xf000;
  if (cp >= 0x21 && cp <= 0xff && cp !== 0xa0) return cp;
  return HAS.call(CP1252_BYTES, ch) ? CP1252_BYTES[ch]! : null;
}

/** Rewrite the characters of a Wingdings run (decoded text) to Unicode. */
export function wingdingsToUnicode(text: string): string {
  let out = '';
  for (const ch of text) {
    const byte = wingdingsByte(ch);
    out += byte !== null && HAS.call(WINGDINGS, byte) ? WINGDINGS[byte]! : ch;
  }
  return out;
}

function firstFamily(value: string): string {
  const first = value.split(',')[0] || '';
  return first.replace(/!important/i, '').trim().replace(/^["']|["']$/g, '').trim().toLowerCase();
}

/**
 * The family list of a `font` shorthand: what follows the size
 * ('7.0pt "Times New Roman"', 'bold 12px/1.2 Wingdings').
 */
function shorthandFamily(value: string): string | null {
  const m = value.match(/(?:^|\s)[\d.]+(?:px|pt|pc|em|rem|ex|ch|%|in|cm|mm|q|vw|vh|vmin|vmax)(?:\/\S+)?\s+(\S[\s\S]*)$/i);
  return m ? m[1]! : null;
}

/**
 * Whether an element's own font settings make its text Wingdings (true),
 * another font (false), or say nothing (null: the parent's applies). Reads
 * `font-family` and the `font` shorthand in the order they are declared,
 * then Word's symbol run (`mso-char-type:symbol` + `mso-symbol-font-family`),
 * which wins, and `<font face>`.
 */
export function wingdingsFontOf(style: string | null | undefined, face?: string | null): boolean | null {
  let result: boolean | null = null;
  if (face != null && /\S/.test(face)) result = firstFamily(face) === 'wingdings';
  if (!style) return result;
  let symbolType = false;
  let symbolFont: string | null = null;
  for (const decl of style.split(';')) {
    const at = decl.indexOf(':');
    if (at < 0) continue;
    const prop = decl.slice(0, at).trim().toLowerCase();
    const value = decl.slice(at + 1);
    if (prop === 'font-family') {
      // A CSS-wide keyword names no family: the parent's applies.
      const family = firstFamily(value);
      result = /^(inherit|initial|unset|revert)$/.test(family) ? null : family === 'wingdings';
    } else if (prop === 'font') {
      const family = shorthandFamily(value);
      if (family !== null) result = firstFamily(family) === 'wingdings';
    } else if (prop === 'mso-char-type') {
      symbolType = /\bsymbol\b/i.test(value);
    } else if (prop === 'mso-symbol-font-family') {
      symbolFont = value;
    }
  }
  if (symbolType && symbolFont !== null) result = firstFamily(symbolFont) === 'wingdings';
  return result;
}

// Their content is not text a font draws (Bulwark Mobile skips the same).
const SKIPPED_TAGS = new Set(['style', 'script', 'title', 'textarea', 'noscript', 'template', 'svg', 'math']);

/**
 * Whether the text of `node` is drawn in Wingdings: the font of the nearest
 * element up the tree that names one. A loop, no recursion.
 */
function inWingdings(node: Node): boolean {
  for (let el = node.parentElement; el; el = el.parentElement) {
    const tag = el.localName.toLowerCase();
    if (SKIPPED_TAGS.has(tag)) return false;
    const own = wingdingsFontOf(el.getAttribute('style'), tag === 'font' ? el.getAttribute('face') : null);
    if (own !== null) return own;
  }
  return false;
}

/**
 * Rewrite one text node to Unicode when its font is Wingdings. Shaped as a
 * DOMPurify `afterSanitizeElements` hook: every other node is left alone,
 * and the ancestors of a text node are already sanitized when it is reached.
 */
export function convertWingdingsTextNode(node: Node): void {
  const text = node.nodeType === 3 ? node.nodeValue ?? '' : '';
  // Spaces and no-break spaces never change: skip the climb for them.
  if (!/\S/.test(text) || !inWingdings(node)) return;
  const converted = wingdingsToUnicode(text);
  if (converted !== text) node.nodeValue = converted;
}

/**
 * Whether a body can hold a Wingdings run at all: the cheap test that keeps
 * the per-node pass off the mails (almost all of them) that never name it.
 */
export function mayContainWingdings(html: string): boolean {
  return /wingdings/i.test(html);
}
