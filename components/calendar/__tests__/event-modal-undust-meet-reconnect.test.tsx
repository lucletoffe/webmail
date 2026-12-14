import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Calendar, CalendarEvent } from '@/lib/jmap/types';

// Sans session Ops, « Générer un lien visio undust »
// répond 401. Le bouton du toast ouvre la connexion d'Ops ; au retour sur le
// webmail la réservation repart une seule fois.

const toastError = vi.fn();
vi.mock('@/stores/toast-store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/stores/toast-store')>();
  return { ...actual, toast: { ...actual.toast, error: (...args: unknown[]) => toastError(...args) } };
});

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}(${Object.values(values).join(',')})` : key,
  useLocale: () => 'en',
  useFormatter: () => ({
    dateTime: (d: Date | string) => String(d),
    relativeTime: (d: Date | string) => String(d),
    number: (n: number) => String(n),
  }),
}));

import { EventModal } from '../event-modal';

const calendars = [
  { id: 'cal-1', name: 'Work', isDefault: true, myRights: { mayWriteAll: true, mayWriteOwn: true } },
] as unknown as Calendar[];

const event = {
  id: 'evt-1', '@type': 'Event', uid: 'uid-1', calendarIds: { 'cal-1': true },
  title: 'connexion IA ERP', description: '', start: '2026-12-15T10:00:00', duration: 'PT1H',
  timeZone: 'Europe/Paris', showWithoutTime: false, participants: null, recurrenceRules: null,
  locations: null, virtualLocations: null, useDefaultAlerts: false, alerts: null,
} as unknown as CalendarEvent;

const ROOM = {
  room_name: 'connexion-ia-erp-abc123',
  organizer_email: 'luc@undust.co',
  url: 'https://meet.undust.co/connexion-ia-erp-abc123',
  host_url: 'https://ops.undust.co/meet/connexion-ia-erp-abc123?host=1',
};

const unauthorized = () =>
  new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
const created = () =>
  new Response(JSON.stringify(ROOM), { status: 201, headers: { 'Content-Type': 'application/json' } });

let fetchMock: ReturnType<typeof vi.fn>;
let openMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  toastError.mockReset();
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  openMock = vi.fn();
  vi.spyOn(window, 'open').mockImplementation(openMock as unknown as typeof window.open);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderEditor() {
  return render(
    <EventModal event={event} startInEditMode calendars={calendars} onSave={vi.fn().mockResolvedValue(undefined)} onClose={vi.fn()} />
  );
}

const reserveCalls = () => fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/api/calendar/meetings/reserve'));

async function clickGenerateAndGet401() {
  fireEvent.click(screen.getByTestId('undust-meet-generate'));
  await waitFor(() => expect(toastError).toHaveBeenCalledTimes(1));
  const [title, options] = toastError.mock.calls[0];
  expect(title).toBe('form.undust_meet_error_401');
  return options as { action: { label: string; onClick: () => void } };
}

function leaveAndReturn() {
  act(() => {
    window.dispatchEvent(new Event('blur'));
  });
  act(() => {
    window.dispatchEvent(new Event('focus'));
    // Le navigateur signale aussi le retour par visibilitychange.
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

const meetingLink = () => screen.getByLabelText('form.meeting_link') as HTMLInputElement;

describe('EventModal — reconnexion à Ops après un 401', () => {
  it('le bouton du toast ouvre la connexion d’Ops dans un nouvel onglet', async () => {
    fetchMock.mockResolvedValueOnce(unauthorized());
    renderEditor();
    const { action } = await clickGenerateAndGet401();

    expect(action.label).toBe('form.undust_meet_reconnect');
    act(() => action.onClick());
    expect(openMock).toHaveBeenCalledWith('https://ops.undust.co/login', '_blank', 'noopener,noreferrer');
  });

  it('au retour sur le webmail, réserve exactement une fois et écrit le lien', async () => {
    fetchMock.mockResolvedValueOnce(unauthorized()).mockResolvedValueOnce(created());
    renderEditor();
    const { action } = await clickGenerateAndGet401();
    act(() => action.onClick());

    leaveAndReturn();

    await waitFor(() => expect(meetingLink().value).toBe(ROOM.url));
    expect(reserveCalls()).toHaveLength(2);
    // Un nouveau retour ne relance plus rien.
    leaveAndReturn();
    expect(reserveCalls()).toHaveLength(2);
  });

  it('ne relance rien sans clic sur le bouton du toast', async () => {
    fetchMock.mockResolvedValueOnce(unauthorized());
    renderEditor();
    await clickGenerateAndGet401();

    leaveAndReturn();
    expect(reserveCalls()).toHaveLength(1);
  });

  it('un lien saisi avant le retour l’emporte : aucune réservation', async () => {
    fetchMock.mockResolvedValueOnce(unauthorized());
    renderEditor();
    const { action } = await clickGenerateAndGet401();
    act(() => action.onClick());

    fireEvent.change(meetingLink(), { target: { value: 'https://zoom.us/j/123' } });
    leaveAndReturn();

    expect(reserveCalls()).toHaveLength(1);
    expect(meetingLink().value).toBe('https://zoom.us/j/123');
  });

  it('un formulaire fermé ne réserve rien au retour', async () => {
    fetchMock.mockResolvedValueOnce(unauthorized());
    const { unmount } = renderEditor();
    const { action } = await clickGenerateAndGet401();
    act(() => action.onClick());

    unmount();
    leaveAndReturn();
    expect(reserveCalls()).toHaveLength(1);
  });

  it('après retour au résumé (Échap), le bouton du toast resté affiché ne réserve rien', async () => {
    fetchMock.mockResolvedValueOnce(unauthorized()).mockResolvedValue(created());
    render(
      <EventModal event={event} calendars={calendars} onSave={vi.fn().mockResolvedValue(undefined)} onClose={vi.fn()} />
    );
    fireEvent.click(screen.getByText('events.edit'));
    const { action } = await clickGenerateAndGet401();

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByTestId('undust-meet-generate')).toBeNull());
    // Le toast survit au passage au résumé : son bouton réarme le suivi.
    act(() => action.onClick());
    leaveAndReturn();

    expect(reserveCalls()).toHaveLength(1);
  });

  it('un second 401 réaffiche le toast sans relancer sans nouveau clic', async () => {
    fetchMock.mockResolvedValue(unauthorized());
    renderEditor();
    const { action } = await clickGenerateAndGet401();
    act(() => action.onClick());

    leaveAndReturn();
    await waitFor(() => expect(toastError).toHaveBeenCalledTimes(2));
    expect(reserveCalls()).toHaveLength(2);

    leaveAndReturn();
    leaveAndReturn();
    expect(reserveCalls()).toHaveLength(2);
  });
});
