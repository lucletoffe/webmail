import { describe, it, expect } from "vitest";
import {
  createOpsReconnectTracker,
  OPS_RECONNECT_WINDOW_MS,
  undustOpsLoginUrl,
} from "../undust-meet";

describe("undustOpsLoginUrl", () => {
  it("vise la page de connexion d'Ops par défaut", () => {
    expect(undustOpsLoginUrl("https://ops.undust.co/api/calendar/meetings/reserve")).toBe(
      "https://ops.undust.co/login"
    );
  });

  it("suit l'origine de l'URL de réservation réglée au build", () => {
    expect(undustOpsLoginUrl("https://projet.undust.co/api/calendar/meetings/reserve")).toBe(
      "https://projet.undust.co/login"
    );
  });
});

describe("createOpsReconnectTracker", () => {
  function clock(start = 1_000_000) {
    let t = start;
    return { now: () => t, advance: (ms: number) => (t += ms) };
  }

  it("relance une fois au retour, après avoir quitté le webmail", () => {
    const c = clock();
    const tr = createOpsReconnectTracker(c.now);
    tr.arm();
    tr.left();
    c.advance(30_000);
    expect(tr.returned()).toBe(true);
    // focus + visibilitychange arrivent tous deux au retour : une seule relance.
    expect(tr.returned()).toBe(false);
  });

  it("ne relance rien sans clic sur « Se reconnecter »", () => {
    const tr = createOpsReconnectTracker();
    tr.left();
    expect(tr.returned()).toBe(false);
  });

  it("ne relance rien sur un focus sans sortie du webmail", () => {
    const tr = createOpsReconnectTracker();
    tr.arm();
    expect(tr.returned()).toBe(false);
  });

  it("une sortie antérieure au clic ne compte pas", () => {
    const tr = createOpsReconnectTracker();
    tr.left();
    tr.arm();
    expect(tr.returned()).toBe(false);
  });

  it("ne relance plus au-delà de la fenêtre, et se désarme", () => {
    const c = clock();
    const tr = createOpsReconnectTracker(c.now);
    tr.arm();
    tr.left();
    c.advance(OPS_RECONNECT_WINDOW_MS + 1);
    expect(tr.returned()).toBe(false);
    tr.left();
    expect(tr.returned()).toBe(false);
  });

  it("cancel désarme (formulaire fermé)", () => {
    const tr = createOpsReconnectTracker();
    tr.arm();
    tr.left();
    tr.cancel();
    expect(tr.returned()).toBe(false);
  });
});
