// The conversation view runs its own sanitizer pass, not
// sanitizeEmailBodyForIframe: Outlook's Wingdings smiley has to be converted
// there too, or the phone shows a stray "J" (lib/wingdings.ts).
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';

const t = Object.assign((k: string) => k, { raw: (k: string) => k, rich: (k: string) => k });
vi.mock('next-intl', () => ({
  useTranslations: () => t,
  useLocale: () => 'en',
}));
vi.mock('@/hooks/use-wopi-status', () => ({ useWopiStatus: () => ({ enabled: false }), canWopiOpen: () => false }));
vi.mock('@/hooks/use-own-domain-address', () => ({ useOwnDomainAddress: () => () => false }));

const HTML = '<p class=MsoNormal>Merci <span style="font-family:Wingdings;color:#16314D;mso-fareast-language:EN-US">J</span> Jean</p>';

describe('conversation view shows Outlook\'s Wingdings symbols', () => {
  it('renders the AutoCorrect smiley as ☺ and leaves the rest as written', async () => {
    const { ThreadConversationView } = await import('@/components/email/thread-conversation-view');
    const email = {
      id: 'w1', threadId: 'tw1', mailboxIds: { a: true }, keywords: { $seen: true },
      from: [{ name: 'Sender', email: 'sender@t.example' }], to: [{ email: 'me@example.org' }],
      subject: 's', receivedAt: '2026-12-09T10:00:00Z', size: 1, preview: 'Merci ☺', hasAttachment: false,
      htmlBody: [{ partId: '1', type: 'text/html' }], textBody: [], attachments: [],
      bodyValues: { '1': { value: HTML } },
    };
    const { container } = render(
      <ThreadConversationView
        thread={{ threadId: 'tw1', emails: [email], latestEmail: email } as never}
        emails={[email] as never}
        onBack={() => {}}
      />,
    );
    const srcdoc = container.querySelector('iframe')!.getAttribute('srcdoc') ?? '';
    expect(srcdoc).toContain('mso-fareast-language:EN-US">☺</span> Jean');
    // The hook is gone: the next sanitize (a reply quote) keeps the letter.
    const DOMPurify = (await import('dompurify')).default;
    expect(DOMPurify.sanitize('<span style="font-family:Wingdings">J</span>')).toBe('<span style="font-family:Wingdings">J</span>');
  }, 30_000);
});
