import { beforeEach, describe, expect, it } from 'vitest';
import { listRowKey, listShowsEachMessageIn, useEmailStore, type ListRowsView } from '@/stores/email-store';
import { useSettingsStore } from '@/stores/settings-store';
import { DEFAULT_SEARCH_FILTERS } from '@/lib/jmap/search-utils';
import type { Email, Mailbox } from '@/lib/jmap/types';

// undust: Drafts lists each draft on its own row. The rows, the selection's
// counts and the open message's row all read this one rule.

const view = (extra: Partial<ListRowsView> = {}): ListRowsView => ({
  mailboxes: [{ id: 'mb-in', role: 'inbox' }, { id: 'mb-dr', role: 'drafts' }] as Mailbox[],
  selectedMailbox: 'mb-in',
  searchQuery: '',
  searchFilters: DEFAULT_SEARCH_FILTERS,
  searchMailboxId: '',
  isUnifiedView: false,
  unifiedRole: null,
  isScheduledView: false,
  ...extra,
});

const draft = { id: 'd1', threadId: 't1' } as Email;

beforeEach(() => {
  useSettingsStore.setState({ disableThreading: false });
});

describe('listShowsEachMessageIn', () => {
  it('groups an ordinary folder, and lists each message in Drafts', () => {
    expect(listShowsEachMessageIn(view())).toBe(false);
    expect(listShowsEachMessageIn(view({ selectedMailbox: 'mb-dr' }))).toBe(true);
  });

  it("follows the search's folder in a search", () => {
    expect(listShowsEachMessageIn(view({ searchQuery: 'x', searchMailboxId: 'mb-dr' }))).toBe(true);
    expect(listShowsEachMessageIn(view({ selectedMailbox: 'mb-dr', searchQuery: 'x', searchMailboxId: 'mb-in' }))).toBe(false);
  });

  it('lists each message in an "All Drafts" view, in Scheduled and with grouping off', () => {
    expect(listShowsEachMessageIn(view({ selectedMailbox: '__unified__', isUnifiedView: true, unifiedRole: 'drafts' as never }))).toBe(true);
    expect(listShowsEachMessageIn(view({ isScheduledView: true }))).toBe(true);
    useSettingsStore.setState({ disableThreading: true });
    expect(listShowsEachMessageIn(view())).toBe(true);
  });
});

describe('listRowKey', () => {
  it('is the message in Drafts and the conversation elsewhere, as the list groups them', () => {
    expect(listRowKey(draft, view({ selectedMailbox: 'mb-dr' }))).toBe('d1');
    expect(listRowKey(draft, view())).toBe('t1');
  });

  it('reads the live store for the row an opened message holds', () => {
    useEmailStore.setState(view({ selectedMailbox: 'mb-dr' }));
    expect(listRowKey(draft, useEmailStore.getState())).toBe('d1');
  });
});
