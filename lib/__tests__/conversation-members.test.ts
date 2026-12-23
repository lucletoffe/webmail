import { describe, expect, it } from 'vitest';
import type { Email } from '@/lib/jmap/types';
import { isShownMember, shownMemberCount, shownMembers, shownThreadCounts } from '../conversation-members';

// A conversation of 27 on the server, 8 messages and 1 draft on screen: an
// agent's draft replaced 18 times left its old versions in Trash, still
// marked $draft. The row counted 27 and the conversation showed 8.

const trashIds = new Set(['trash']);
const mail = (id: string, mailbox: string, keywords: Record<string, boolean> = { $seen: true }) =>
  ({ id, mailboxIds: { [mailbox]: true }, keywords }) as unknown as Email;

const received = ['r1', 'r2', 'r3', 'r4', 'r5'].map((id) => mail(id, 'inbox'));
const sent = ['s1', 's2', 's3'].map((id) => mail(id, 'sent'));
const oldDrafts = Array.from({ length: 18 }, (_, i) => mail(`old${i}`, 'trash', { $draft: true, $seen: true }));
const liveDraft = mail('live', 'drafts', { $draft: true });
const thread = [...received, ...sent, ...oldDrafts, liveDraft];

describe('the messages a conversation shows', () => {
  it('leaves out what is only in Trash, and keeps the live draft', () => {
    const shown = shownMembers(thread, { trashIds });
    expect(shown).toHaveLength(9);
    expect(shown).toContain(liveDraft);
    expect(shown.some((e) => e.id.startsWith('old'))).toBe(false);
  });

  it('keeps a message in Trash and in another folder', () => {
    expect(isShownMember({ mailboxIds: { trash: true, inbox: true }, keywords: {} }, { trashIds })).toBe(true);
  });

  it('shows what was thrown away while Trash is on screen, but never an old draft', () => {
    const trashed = mail('t1', 'trash');
    expect(isShownMember(trashed, { trashIds, inTrash: true })).toBe(true);
    expect(isShownMember(trashed, { trashIds })).toBe(false);
    expect(isShownMember(oldDrafts[0], { trashIds, inTrash: true })).toBe(false);
  });

  it('always keeps the message opened', () => {
    expect(shownMembers([oldDrafts[0], ...received], { trashIds, openId: 'old0' })).toHaveLength(6);
  });

  it('leaves everything in when the Trash is not known', () => {
    expect(shownMemberCount(thread, { trashIds: new Set() })).toBe(27);
  });
});

describe('the counts of a page of conversations', () => {
  const members = new Map(thread.map((e) => [e.id, e] as const));

  it('counts what the conversation shows', () => {
    const counts = shownThreadCounts([{ id: 't', emailIds: thread.map((e) => e.id) }], members, { trashIds });
    expect(counts).toEqual({ t: 9 });
  });

  it('keeps the full size of a thread whose members were not all read', () => {
    const counts = shownThreadCounts([{ id: 't', emailIds: [...thread.map((e) => e.id), 'unread-member'] }], members, { trashIds });
    expect(counts).toEqual({ t: 28 });
  });

  it('counts at least the row itself, and nothing for an empty thread', () => {
    const counts = shownThreadCounts(
      [{ id: 'old', emailIds: ['old0', 'old1'] }, { id: 'none', emailIds: [] }],
      members,
      { trashIds, inTrash: true },
    );
    expect(counts).toEqual({ old: 1, none: 0 });
  });
});
