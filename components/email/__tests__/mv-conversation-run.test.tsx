import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import type { Email } from '@/lib/jmap/types';
import { MvConversationRun, conversationOpenPlan } from '../email-viewer';

const mail = (n: number): Email => ({
  id: `m${n}`,
  threadId: 't',
  mailboxIds: { inbox: true },
  keywords: { $seen: true },
  size: 1,
  receivedAt: `2024-01-0${n}T10:00:00Z`,
  from: [{ name: `Sender ${n}`, email: `s${n}@example.com` }],
  subject: 'Subject',
  preview: `Preview ${n}`,
  hasAttachment: false,
} as Email);

const cards = (c: HTMLElement) => [...c.querySelectorAll('[data-mv-conversation-card]')].map((e) => e.getAttribute('data-email-id'));

describe('MvConversationRun', () => {
  it('folds a long run to its first and last message around a count, and unfolds it', () => {
    const { container } = render(
      <MvConversationRun emails={[mail(1), mail(2), mail(3), mail(4), mail(5)]} timeFormat="24h" collapseLongRun />,
    );
    expect(cards(container)).toEqual(['m1', 'm5']);

    fireEvent.click(screen.getByText('3'));
    expect(cards(container)).toEqual(['m1', 'm2', 'm3', 'm4', 'm5']);
  });

  it('shows a short run whole, and opens the message clicked', () => {
    const onOpen = vi.fn();
    const { container } = render(<MvConversationRun emails={[mail(1), mail(2)]} timeFormat="24h" onOpen={onOpen} collapseLongRun />);
    expect(cards(container)).toEqual(['m1', 'm2']);

    fireEvent.click(screen.getByText('Sender 2'));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'm2' }));
  });

  // A live draft of the conversation (the thrown-away ones never get here)
  // is marked Draft and opens in the composer, never unfolded in place.
  it('marks a draft and opens it in the composer', () => {
    const draft = { ...mail(3), id: 'd', keywords: { $draft: true }, from: [{ name: 'Me', email: 'me@example.com' }] } as Email;
    const onOpen = vi.fn();
    const onEditDraft = vi.fn();
    const { container } = render(
      <MvConversationRun emails={[mail(1), draft]} timeFormat="24h" onOpen={onOpen} onEditDraft={onEditDraft}
        expandedIds={new Set(['d'])} renderExpanded={() => <div data-testid="unfolded" />} />,
    );
    expect(cards(container)).toEqual(['m1', 'd']);
    expect(screen.queryByTestId('unfolded')).toBeNull();
    expect(screen.getAllByTestId('conversation-draft-label')).toHaveLength(1);
    expect(container.querySelector('[data-conversation-draft]')!.getAttribute('data-email-id')).toBe('d');

    fireEvent.click(screen.getByText('Me'));
    expect(onEditDraft).toHaveBeenCalledWith(expect.objectContaining({ id: 'd' }));
    expect(onOpen).not.toHaveBeenCalled();
  });
});

describe('conversationOpenPlan', () => {
  it('never unfolds a draft, read or not', () => {
    const draft = { ...mail(3), id: 'd', keywords: { $draft: true } } as Email;
    const unread = { ...mail(2), keywords: {} } as Email;
    expect(conversationOpenPlan([mail(1), unread, draft], 'm1').expanded).toEqual(['m2']);
  });
});
