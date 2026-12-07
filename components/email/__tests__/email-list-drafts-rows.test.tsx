import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { EmailList } from '../email-list';
import { useEmailStore } from '@/stores/email-store';
import { useMessageListTabsStore } from '@/stores/message-list-tabs-store';
import type { Email, Mailbox } from '@/lib/jmap/types';

// undust: two drafts of one conversation showed as one Drafts row, so only
// the newest could be opened. Drafts lists each draft on its own row; the
// other folders keep one row per conversation.

vi.mock('@/hooks/use-email-drag', () => ({
  useEmailDrag: () => ({ dragHandlers: {}, isDragging: false }),
}));
vi.mock('@/components/ui/avatar', () => ({ Avatar: () => null }));
vi.mock('@/stores/auth-store', async () => {
  const { create } = await import('zustand');
  return {
    useAuthStore: create(() => ({ client: null, identities: [], username: null, activeAccountId: 'acct-1', getClientForAccount: () => undefined })),
  };
});
vi.mock('@/stores/account-store', () => {
  const state = { accounts: [], getAccountById: () => undefined };
  return {
    useAccountStore: Object.assign(
      (selector?: (s: typeof state) => unknown) => (selector ? selector(state) : state),
      { getState: () => state },
    ),
  };
});

const folder = (id: string, role: string): Mailbox => ({
  id, name: id, role, sortOrder: 0, totalEmails: 2, unreadEmails: 0, totalThreads: 1, unreadThreads: 0,
  myRights: {} as Mailbox['myRights'], isSubscribed: true,
} as Mailbox);

const mail = (id: string, time: string, mailboxId: string, draft = false): Email => ({
  id,
  threadId: 'thread-acteys',
  mailboxIds: { [mailboxId]: true },
  keywords: draft ? { $seen: true, $draft: true } : { $seen: true },
  size: 1000,
  receivedAt: `2026-12-07T${time}:00Z`,
  from: [{ name: 'Luc', email: 'luc@example.org' }],
  to: [{ name: 'Acteys', email: 'contact@acteys.example' }],
  subject: `Re: ACTEYS - Divalto ${id}`,
  hasAttachment: false,
});

const DRAFTS = [mail('d2', '17:00', 'drafts', true), mail('d1', '16:00', 'drafts', true)];
const INBOX = [mail('m2', '15:00', 'inbox'), mail('m1', '14:00', 'inbox')];

const initialEmailState = useEmailStore.getState();
const initialTabsState = useMessageListTabsStore.getState();

beforeEach(() => {
  useEmailStore.setState(initialEmailState, true);
  useEmailStore.setState({ mailboxes: [folder('inbox', 'inbox'), folder('drafts', 'drafts')] });
  useMessageListTabsStore.setState(initialTabsState, true);
});

describe('the rows of Drafts', () => {
  it('lists each draft of one conversation on a row of its own', () => {
    useEmailStore.setState({ selectedMailbox: 'drafts', emails: DRAFTS });
    render(<EmailList emails={DRAFTS} />);
    expect(useEmailStore.getState().listRows).toEqual([
      { key: 'd2', members: ['d2'] },
      { key: 'd1', members: ['d1'] },
    ]);
  });

  it('leaves the other folders one row per conversation', () => {
    useEmailStore.setState({ selectedMailbox: 'inbox', emails: INBOX });
    render(<EmailList emails={INBOX} />);
    expect(useEmailStore.getState().listRows).toEqual([{ key: 'm2', members: ['m2', 'm1'] }]);
  });
});
