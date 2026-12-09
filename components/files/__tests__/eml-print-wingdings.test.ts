import { describe, expect, it } from 'vitest';
import { emlPrintFields } from '../eml-preview';

// The printout of an attached message starts from the body its preview
// shows: Outlook's Wingdings symbols print converted, and only once.
describe('printout of an attached .eml', () => {
  it('shows the Wingdings symbols as the preview does, converted once', () => {
    const fields = emlPrintFields(
      { subject: 's', html: '<p>Merci <span style="font-family:Wingdings">J</span> <span style="font-family:Wingdings">ž</span></p>' },
      { fallbackSubject: '', unknownSender: '', timeFormat: '24h' },
    );
    const doc = new DOMParser().parseFromString(`<body>${fields.bodyHtml}</body>`, 'text/html');
    expect(doc.body.textContent).toBe('Merci ☺ ·');
  });
});
