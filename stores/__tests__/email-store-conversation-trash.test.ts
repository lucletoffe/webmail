import { beforeEach, describe, expect, it, vi } from 'vitest';
import { conversationScope, trashOnScreen, useEmailStore } from '../email-store';
import { useAuthStore } from '../auth-store';
import type { Email, Mailbox } from '@/lib/jmap/types';
import type { IJMAPClient } from '@/lib/jmap/client-interface';

// A conversation unfolded in the list shows what its row counts: what was
// thrown away (only in Trash) stays out of it outside Trash, and an old
// version of a draft, still marked $draft in Trash, is never shown as a draft.

const mailbox = (id: string, role: string) => ({ id, name: id, role, totalEmails: 0, unreadEmails: 0 }) as Mailbox;
const mail = (id: string, box: string, keywords: Record<string, boolean> = { $seen: true }) =>
  ({ id, threadId: 't', mailboxIds: { [box]: true }, keywords, receivedAt: '2026-12-23T08:00:00Z', subject: 'Divalto', from: [], preview: '', size: 1, hasAttachment: false }) as unknown as Email;

const thread = [
  mail('r1', 'inbox'),
  mail('s1', 'sent'),
  mail('old1', 'trash', { $draft: true, $seen: true }),
  mail('old2', 'trash', { $draft: true, $seen: true }),
  mail('live', 'drafts', { $draft: true }),
];

describe('a conversation outside Trash', () => {
  let client: IJMAPClient & { getThreadEmails: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    client = { getAccountId: () => 'acct', getThreadEmails: vi.fn(async () => thread) } as never;
    useAuthStore.setState({ activeAccountId: 'login', client, getClientForAccount: () => client } as never);
    useEmailStore.setState({
      isUnifiedView: false, unifiedRole: null, crossView: null, viewingAccountId: null, selectedKeyword: null, searchQuery: '',
      selectedMailbox: 'inbox',
      mailboxes: [mailbox('inbox', 'inbox'), mailbox('drafts', 'drafts'), mailbox('trash', 'trash')],
      accountMailboxes: {},
      emails: [thread[0]],
      threadEmailsCache: new Map(),
    } as never);
  });

  it('leaves out what was thrown away and keeps the live draft', async () => {
    const emails = await useEmailStore.getState().fetchThreadEmails(client, 't');
    expect(emails.map((e) => e.id)).toEqual(['r1', 's1', 'live']);
    expect(useEmailStore.getState().threadEmailsCache.get('t')!.map((e) => e.id)).toEqual(['r1', 's1', 'live']);
  });

  it('knows the Trash on screen, a folder or the unified one', () => {
    expect(trashOnScreen(useEmailStore.getState())).toBe(false);
    useEmailStore.setState({ selectedMailbox: 'trash' });
    expect(trashOnScreen(useEmailStore.getState())).toBe(true);
    useEmailStore.setState({ selectedMailbox: 'unified-trash', isUnifiedView: true, unifiedRole: 'trash' } as never);
    expect(trashOnScreen(useEmailStore.getState())).toBe(true);
  });

  it('counts a message opened from Trash as reading Trash', () => {
    const scope = conversationScope(useEmailStore.getState(), mail('t1', 'trash'));
    expect([...scope.trashIds]).toEqual(['trash']);
    expect(scope.inTrash).toBe(true);
    expect(conversationScope(useEmailStore.getState(), thread[0]).inTrash).toBe(false);
  });
});
