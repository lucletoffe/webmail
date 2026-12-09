import { describe, it, expect } from 'vitest';
import DOMPurify from 'dompurify';
import { sanitizeEmailBodyForIframe, sanitizeEmailHtml } from '../email-sanitization';
import { createHash } from 'crypto';
import { CP1252_BYTES, WINGDINGS, convertWingdingsTextNode, mayContainWingdings, wingdingsFontOf, wingdingsToUnicode } from '../wingdings';
import type { Email } from '../jmap/types';
import { buildMessagePrintFields } from '@/components/email/message-print-fields';
import { emlPrintFields } from '@/components/files/eml-preview';

const NBSP = ' ';
const show = (html: string) => sanitizeEmailBodyForIframe(html, true).html;

/** The text a reader sees: the body parsed back, tags dropped. */
function textOf(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  return doc.body.textContent ?? '';
}

describe('wingdingsToUnicode', () => {
  it('maps the AutoCorrect smileys J K L', () => {
    expect(wingdingsToUnicode('JKL')).toBe('☺\u{1F610}☹');
  });

  it('maps the Outlook list bullets § Ø ü', () => {
    expect(wingdingsToUnicode('§Øü')).toBe('▪➢✓');
  });

  it('reads the private use area F020..F0FF as the font byte', () => {
    expect(wingdingsToUnicode('')).toBe('☺');
  });

  it('never yields ASCII, so nothing the page could read as markup', () => {
    for (let b = 0x21; b <= 0xff; b++) {
      for (const ch of wingdingsToUnicode(String.fromCharCode(b))) {
        if (ch !== String.fromCharCode(b)) expect(ch.codePointAt(0)!).toBeGreaterThan(0x7f);
      }
    }
  });

  it('has the same table as Bulwark Mobile (sha256 of the two JSON tables)', () => {
    // Mobile ships JSON.stringify(WINGDINGS) + JSON.stringify(CP1252_BYTES)
    // into its WebView: the same digest there means the same symbols.
    const digest = createHash('sha256').update(JSON.stringify(WINGDINGS) + JSON.stringify(CP1252_BYTES)).digest('hex');
    expect(digest).toBe('98ba8cda06ab5e5cf703ea7089aa301f53a072c7aa0b176783ca84e198e361a9');
  });

  it('leaves the space and the no-break space alone', () => {
    expect(wingdingsToUnicode(` ${NBSP}`)).toBe(` ${NBSP}`);
  });
});

describe('wingdingsFontOf', () => {
  it('reads font-family, Word symbol runs and <font face>', () => {
    expect(wingdingsFontOf('font-family:Wingdings;color:#16314D')).toBe(true);
    expect(wingdingsFontOf("font-family:'Wingdings', serif")).toBe(true);
    expect(wingdingsFontOf('mso-char-type:symbol;mso-symbol-font-family:Wingdings')).toBe(true);
    expect(wingdingsFontOf(null, 'Wingdings')).toBe(true);
  });

  it('is false for another family, Wingdings 2 and Wingdings 3', () => {
    expect(wingdingsFontOf('font-family:Calibri,sans-serif')).toBe(false);
    expect(wingdingsFontOf('font-family:"Wingdings 2"')).toBe(false);
    expect(wingdingsFontOf('font-family:"Wingdings 3"')).toBe(false);
  });

  it('reads the font shorthand, in declaration order', () => {
    expect(wingdingsFontOf('font:7.0pt "Times New Roman"')).toBe(false);
    expect(wingdingsFontOf('font:bold 12px/1.2 Wingdings')).toBe(true);
    expect(wingdingsFontOf('font-family:Wingdings;font:7pt Arial')).toBe(false);
  });

  it('lets a Word symbol run win over the declared family', () => {
    expect(wingdingsFontOf('font-family:Calibri;mso-char-type:symbol;mso-symbol-font-family:Wingdings')).toBe(true);
  });

  it('says nothing when the element names no family', () => {
    expect(wingdingsFontOf('color:red')).toBeNull();
    expect(wingdingsFontOf('mso-symbol-font-family:Wingdings')).toBeNull();
    expect(wingdingsFontOf(null)).toBeNull();
  });
});

describe('Wingdings in a displayed mail body (sanitizeEmailBodyForIframe)', () => {
  it('shows the Outlook smiley as ☺ (the mail of the report, as Outlook wrote it)', () => {
    const html = '<p class=MsoNormal>Merci pour ton retour <span style="font-family:Wingdings;color:#16314D;mso-fareast-language:EN-US">J</span></p>';
    const out = show(html);
    expect(textOf(out)).toBe('Merci pour ton retour ☺');
    // The element and its style are kept as written.
    expect(out).toContain('font-family:Wingdings;color:#16314D;mso-fareast-language:EN-US');
  });

  it('shows the neutral and sad smileys K and L', () => {
    expect(textOf(show('<span style="font-family:Wingdings">K</span> <span style="font-family:Wingdings">L</span>'))).toBe('\u{1F610} ☹');
  });

  it('converts the mso-list bullets and keeps the 7pt span no-break spaces', () => {
    const bullet = (ch: string) =>
      `<p class=MsoListParagraph style='text-indent:-18.0pt;mso-list:l0 level1 lfo1'><span style='font-family:Wingdings;mso-fareast-font-family:Wingdings;mso-bidi-font-family:Wingdings'><span style='mso-list:Ignore'>${ch}<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp;</span></span></span>Point</p>`;
    const out = show(bullet('§') + bullet('Ø') + bullet('ü'));
    expect(textOf(out)).toBe(`▪${NBSP}${NBSP}Point➢${NBSP}${NBSP}Point✓${NBSP}${NBSP}Point`);
    expect(out).toContain('&nbsp;&nbsp;');
  });

  it('converts a Word symbol run (mso-char-type:symbol)', () => {
    const out = show("<p>Bien reçu <span style='mso-char-type:symbol;mso-symbol-font-family:Wingdings'>J</span></p>");
    expect(textOf(out)).toBe('Bien reçu ☺');
  });

  it('follows the font shorthand', () => {
    expect(textOf(show('<span style="font:bold 12pt Wingdings">J</span><span style="font-family:Wingdings"><span style="font:7pt Arial">J</span></span>'))).toBe('☺J');
  });

  it('converts text in <font face="Wingdings">', () => {
    expect(textOf(show('<font face="Wingdings">J</font> ok'))).toBe('☺ ok');
  });

  it('leaves a child that switches back to Calibri as written', () => {
    const out = show('<span style="font-family:Wingdings">J<span style="font-family:Calibri,sans-serif">Java</span>J</span>');
    expect(textOf(out)).toBe('☺Java☺');
  });

  it('leaves Wingdings 2 and Wingdings 3 runs as written', () => {
    const out = show('<span style="font-family:\'Wingdings 2\'">P</span><span style="font-family:\'Wingdings 3\'">J</span>');
    expect(textOf(out)).toBe('PJ');
  });

  it('leaves text outside a Wingdings run as written', () => {
    const out = show('<p>Java §3 Ø ü</p><span style="font-family:Wingdings">J</span>');
    expect(textOf(out)).toBe('Java §3 Ø ü☺');
  });

  it('shows a private use area character (U+F04A) as ☺', () => {
    expect(textOf(show('<span style="font-family:Wingdings"></span>'))).toBe('☺');
  });

  it('never touches an attribute, even inside a Wingdings run', () => {
    const out = show('<span style="font-family:Wingdings" title="J"><a href="https://example.com/J" title="J">J</a></span>');
    const doc = new DOMParser().parseFromString(`<body>${out}</body>`, 'text/html');
    const a = doc.querySelector('a')!;
    expect(a.getAttribute('title')).toBe('J');
    expect(a.getAttribute('href')).toBe('https://example.com/J');
    expect(doc.querySelector('span')!.getAttribute('title')).toBe('J');
    expect(a.textContent).toBe('☺');
  });

  it('leaves the CSS of a <style> element alone, even under a Wingdings element', () => {
    const out = show('<div style="font-family:Wingdings"><style>.J{font-family:Wingdings}</style><span>J</span></div>');
    expect(out).toContain('<style>.J{font-family:Wingdings}</style>');
    expect(textOf(out.replace(/<style>[\s\S]*?<\/style>/, ''))).toBe('☺');
  });

  it('converts once: "ž" (byte 0x9E) shows "·", not the clock of byte 0xB7', () => {
    expect(textOf(show('<span style="font-family:Wingdings">ž</span>'))).toBe('·');
  });

  it('does not convert a body that never names the font', () => {
    expect(textOf(show('<p>J K L</p>'))).toBe('J K L');
  });

  it('leaves no hook behind for the next sanitize', () => {
    show('<span style="font-family:Wingdings">J</span>');
    expect(DOMPurify.sanitize('<span style="font-family:Wingdings">J</span>')).toBe('<span style="font-family:Wingdings">J</span>');
  });
});

describe('Wingdings outside the reader', () => {
  it('a reply quote (sanitizeEmailHtml) keeps the original letter for the recipient', () => {
    expect(sanitizeEmailHtml('<span style="font-family:Wingdings">J</span>')).toBe('<span style="font-family:Wingdings">J</span>');
  });

  it('a printout of the reader\'s body keeps its symbols as converted', () => {
    // The span still names the font: a second conversion would turn "·" into a clock.
    const reader = show('<span style="font-family:Wingdings">Jž</span>');
    const fields = buildMessagePrintFields({
      email: { id: 'p1', subject: 's', from: [{ email: 'a@example.org' }], receivedAt: '2026-12-09T10:00:00Z' } as Email,
      html: reader,
      isHtml: true,
      attachments: [],
      timeFormat: '24h',
      noSubject: '',
      unknownSender: '',
    });
    expect(textOf(fields.bodyHtml)).toBe('☺·');
  });

  it('a printout of an attached .eml shows the symbols as its preview does, converted once', () => {
    const fields = emlPrintFields(
      { subject: 's', html: '<p>Merci <span style="font-family:Wingdings">J</span> <span style="font-family:Wingdings">ž</span></p>' },
      { fallbackSubject: '', unknownSender: '', timeFormat: '24h' },
    );
    expect(textOf(fields.bodyHtml)).toBe('Merci ☺ ·');
  });
});

describe('convertWingdingsTextNode', () => {
  it('only changes a text node under a Wingdings element', () => {
    const doc = new DOMParser().parseFromString('<body><p style="font-family:Wingdings">J</p><p>J</p></body>', 'text/html');
    const [inside, outside] = Array.from(doc.querySelectorAll('p'));
    convertWingdingsTextNode(inside.firstChild!);
    convertWingdingsTextNode(outside.firstChild!);
    convertWingdingsTextNode(inside);
    expect(inside.textContent).toBe('☺');
    expect(outside.textContent).toBe('J');
  });
});

describe('mayContainWingdings', () => {
  it('is a case-insensitive test for the font name', () => {
    expect(mayContainWingdings('<span style="FONT-FAMILY: WINGDINGS">J</span>')).toBe(true);
    expect(mayContainWingdings('<p>J</p>')).toBe(false);
  });
});
