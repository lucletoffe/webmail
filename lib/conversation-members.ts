import type { Email } from '@/lib/jmap/types';
import { isOnlyInMailboxes } from '@/lib/reply-drafts';

/**
 * Which of a conversation's messages it shows, and so how many its list row
 * counts. A message only in Trash was thrown away: outside Trash it is no
 * longer part of the conversation (Gmail and Outlook leave it out too). A
 * draft only in Trash is an old version of a draft, never one to continue:
 * it stays out even while Trash is on screen.
 */

type Member = Pick<Email, 'mailboxIds' | 'keywords'>;

export interface ConversationScope {
  /** The Trash folders of the conversation's account. */
  trashIds: ReadonlySet<string>;
  /** Trash itself is on screen: what was thrown away belongs to the view. */
  inTrash?: boolean;
}

/** Whether a conversation read in `scope` shows `email`. */
export function isShownMember(email: Member, { trashIds, inTrash = false }: ConversationScope): boolean {
  if (!isOnlyInMailboxes(email.mailboxIds, trashIds)) return true;
  return inTrash && !email.keywords?.$draft;
}

/**
 * The messages of a conversation it shows in `scope`. The message the user
 * opened (`openId`) always stays, wherever it is.
 */
export function shownMembers<T extends Member & Pick<Email, 'id'>>(emails: readonly T[], scope: ConversationScope & { openId?: string | null }): T[] {
  return emails.filter((e) => e.id === scope.openId || isShownMember(e, scope));
}

/** How many of a conversation's messages it shows in `scope`. */
export function shownMemberCount(emails: readonly Member[], scope: ConversationScope): number {
  let count = 0;
  for (const e of emails) if (isShownMember(e, scope)) count++;
  return count;
}

/**
 * Message counts per thread id: `threads`' members, read through `members`,
 * as `scope` shows them. A thread one of whose members is missing from
 * `members` keeps its full size: no member is left out on a guess. A listed
 * thread counts at least the row's own message.
 */
export function shownThreadCounts(
  threads: readonly { id: string; emailIds?: readonly string[] }[],
  members: ReadonlyMap<string, Member>,
  scope: ConversationScope,
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const thread of threads) {
    const ids = thread.emailIds ?? [];
    const read = ids.map((id) => members.get(id));
    counts[thread.id] = ids.length > 0 && read.every((m): m is Member => !!m) ? Math.max(1, shownMemberCount(read, scope)) : ids.length;
  }
  return counts;
}
