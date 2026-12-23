import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { JMAPClient } from '../jmap/client';

// A folder page brings its conversation sizes along: Thread/get rides on the
// list request through a wildcard back-reference (/list/*/threadId), so the
// list does not need a second round trip (and a second render) for them.
// The sizes are what the conversations show: a message only in Trash (an old
// version of a draft, a reply thrown away) is not counted outside Trash, so
// the members' folders ride along too (/list/*/emailIds).

type MethodCall = [string, Record<string, unknown>, string];

const session = {
  capabilities: { 'urn:ietf:params:jmap:core': {} },
  accounts: { 'acct-1': { name: 'test', isPersonal: true, accountCapabilities: { 'urn:ietf:params:jmap:mail': {} } } },
  primaryAccounts: { 'urn:ietf:params:jmap:mail': 'acct-1' },
  apiUrl: 'https://mail.example.com/jmap/api',
  downloadUrl: 'https://mail.example.com/jmap/download/{accountId}/{blobId}/{name}',
  uploadUrl: 'https://mail.example.com/jmap/upload/{accountId}/',
  eventSourceUrl: 'https://mail.example.com/jmap/eventsource',
};

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
const page = [
  { id: 'e1', threadId: 't1', keywords: {}, receivedAt: '2026-01-02T00:00:00Z', mailboxIds: { inbox: true }, size: 1, hasAttachment: false },
  { id: 'e2', threadId: 't2', keywords: {}, receivedAt: '2026-01-01T00:00:00Z', mailboxIds: { inbox: true }, size: 1, hasAttachment: false },
];
const threads = ['Thread/get', { list: [{ id: 't1', emailIds: ['e1', 'x', 'y'] }, { id: 't2', emailIds: ['e2'] }] }, '2'];
const members = ['Email/get', { list: [
  { id: 'e1', mailboxIds: { inbox: true }, keywords: {} },
  // An old version of a draft, thrown away: $draft, only in Trash.
  { id: 'x', mailboxIds: { trash: true }, keywords: { $draft: true } },
  { id: 'y', mailboxIds: { trash: true }, keywords: {} },
  { id: 'e2', mailboxIds: { inbox: true }, keywords: {} },
] }, 'threadMembers'];
const trash = ['Mailbox/query', { ids: ['trash'] }, 'draftTrash'];
const drafts = [['Email/query', { ids: [] }, 'draftIds'], ['Email/get', { list: [] }, 'draftThreads']];

describe('JMAPClient.getEmails thread counts', () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;
  const sent: MethodCall[][] = [];

  beforeEach(() => {
    sent.length = 0;
    fetchSpy = vi.spyOn(globalThis, 'fetch');
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  async function client(answers: unknown[], separate: Record<string, unknown[]> = {}) {
    fetchSpy.mockResolvedValueOnce(json(session));
    const c = JMAPClient.withBearer('https://mail.example.com', 'token', 'user@test.com');
    await c.connect();
    fetchSpy.mockReset();
    fetchSpy.mockImplementation((async (_url: string, init: RequestInit) => {
      const calls = JSON.parse(init.body as string).methodCalls as MethodCall[];
      sent.push(calls);
      if (calls[0][2] === 'asc') {
        return json({ methodResponses: [['Email/query', { ids: [] }, 'asc'], ['Email/query', { ids: [] }, 'desc'], ['Email/get', { list: [] }, 'get']] });
      }
      if (calls[0][2] === '0' && calls[0][0] === 'Email/query') {
        return json({ methodResponses: [['Email/query', { ids: ['e1', 'e2'], total: 2 }, '0'], ['Email/get', { state: 's1', list: page }, '1'], ...answers] });
      }
      return json({ methodResponses: separate[calls[0][0]] ?? [] });
    }) as never);
    return c;
  }

  it('asks for the threads of the page and their members in the same request', async () => {
    const c = await client([threads, ...drafts, trash, members]);

    const result = await c.getEmails('inbox', undefined, 50, 0);

    const list = sent.find((calls) => calls[0][2] === '0')!;
    expect(list[2]).toEqual(['Thread/get', {
      accountId: 'acct-1',
      '#ids': { resultOf: '1', name: 'Email/get', path: '/list/*/threadId' },
    }, '2']);
    expect(list).toContainEqual(['Email/get', {
      accountId: 'acct-1',
      '#ids': { resultOf: '2', name: 'Thread/get', path: '/list/*/emailIds' },
      properties: ['mailboxIds', 'keywords'],
    }, 'threadMembers']);
    expect(sent).toHaveLength(1);
    // Thrown away, x and y are not counted outside Trash.
    expect(result.threadCounts).toEqual({ t1: 1, t2: 1 });
  });

  it('counts what was thrown away in Trash itself, but never an old draft', async () => {
    const c = await client([threads, ...drafts, trash, members]);
    const result = await c.getEmails('trash', undefined, 50, 0);
    expect(result.threadCounts).toEqual({ t1: 2, t2: 1 });
  });

  it('returns no counts when the server could not answer the chained calls', async () => {
    for (const answers of [
      [['error', { type: 'invalidResultReference' }, '2'], ...drafts, trash, members],
      [threads, ...drafts, trash, ['error', { type: 'requestTooLarge' }, 'threadMembers']],
      [threads, ...drafts, ['error', { type: 'unsupportedFilter' }, 'draftTrash'], members],
    ]) {
      const c = await client(answers);
      const result = await c.getEmails('inbox', undefined, 50, 0);
      expect(result.emails.map((e) => e.id)).toEqual(['e1', 'e2']);
      expect(result.threadCounts).toBeUndefined();
    }
  });

  it('counts in requests of its own when the page could not', async () => {
    const c = await client([], {
      'Thread/get': [threads, trash],
      'Email/get': [['Email/get', { list: (members[1] as { list: unknown[] }).list }, '0']],
    });
    (c as unknown as { capabilities: Record<string, unknown> }).capabilities['urn:ietf:params:jmap:core'] = { maxObjectsInGet: 2 };

    await expect(c.getShownThreadCounts(['t1', 't2'])).resolves.toEqual({ t1: 1, t2: 1 });
    await expect(c.getShownThreadCounts(['t1', 't2'], undefined, { inTrash: true })).resolves.toEqual({ t1: 2, t2: 1 });
    // The members in batches the server takes.
    const gets = sent.filter((calls) => calls[0][0] === 'Email/get').map((calls) => calls[0][1].ids);
    expect(gets.slice(0, 2)).toEqual([['e1', 'x'], ['y', 'e2']]);
    // The Trash rides along with the threads: no round trip of its own.
    expect(sent.some((calls) => calls[0][0] === 'Mailbox/query')).toBe(false);
    expect(sent.find((calls) => calls[0][0] === 'Thread/get')!.map((call) => call[0])).toEqual(['Thread/get', 'Mailbox/query']);
  });
});
