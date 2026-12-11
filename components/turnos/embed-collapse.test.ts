import { describe, expect, it } from "vitest";
import {
  COLLAPSED_HEIGHT_NARROW,
  COLLAPSED_HEIGHT_WIDE,
  MIN_HIDDEN_PX,
  ROUTE_SETTLE_MS,
  collapseReducer,
  collapsedHeightFor,
  initialCollapseState,
  shouldClip,
  type CollapseAction,
  type CollapseState,
} from "@/components/turnos/embed-collapse";

const T = COLLAPSED_HEIGHT_NARROW;
const run = (actions: CollapseAction[], from: CollapseState = initialCollapseState) =>
  actions.reduce(collapseReducer, from);
const measured = (height: number, now: number): CollapseAction => ({ type: "measured", height, threshold: T, now });

describe("collapsedHeightFor", () => {
  it("uses the narrow value for phone-width embeds and the wide one for the desktop column", () => {
    expect(collapsedHeightFor(342)).toBe(COLLAPSED_HEIGHT_NARROW);
    expect(collapsedHeightFor(720)).toBe(COLLAPSED_HEIGHT_WIDE);
  });
});

describe("shouldClip", () => {
  it("only clips when enough content would be hidden to justify a button", () => {
    expect(shouldClip(T, T)).toBe(false);
    expect(shouldClip(T + MIN_HIDDEN_PX, T)).toBe(false);
    expect(shouldClip(T + MIN_HIDDEN_PX + 1, T)).toBe(true);
    expect(shouldClip(1777, T)).toBe(true);
  });
});

describe("collapseReducer", () => {
  it("stays collapsed while the booker loads its first, long slot day", () => {
    const state = run([measured(300, 0), measured(703, 100), measured(1777, 900)]);
    expect(state).toMatchObject({ expanded: false, height: 1777 });
  });

  it("toggles on explicit user action", () => {
    const expanded = run([measured(1777, 0), { type: "toggled" }]);
    expect(expanded.expanded).toBe(true);
    expect(collapseReducer(expanded, { type: "toggled" }).expanded).toBe(false);
  });

  it("keeps the collapse when a date click (route change) loads another long day", () => {
    const state = run([
      measured(1777, 0),
      { type: "routeChanged", now: 10_000 },
      measured(900, 10_100),
      measured(1800, 10_000 + ROUTE_SETTLE_MS),
    ]);
    expect(state.expanded).toBe(false);
  });

  it("auto-expands when content grows past the threshold with no navigation to explain it (booking form growing)", () => {
    // Slot click -> route change -> booking form (862px), then validation
    // errors / guests push it over the threshold much later.
    const state = run([
      measured(1777, 0),
      { type: "routeChanged", now: 10_000 },
      measured(862, 10_200),
      measured(T + MIN_HIDDEN_PX + 50, 10_000 + ROUTE_SETTLE_MS + 1),
    ]);
    expect(state.expanded).toBe(true);
  });

  it("does not auto-expand for growth that stays under the clip threshold", () => {
    const state = run([
      measured(1777, 0),
      { type: "routeChanged", now: 10_000 },
      measured(862, 10_200),
      measured(950, 30_000),
    ]);
    expect(state.expanded).toBe(false);
  });

  it("does not undo an expansion when content shrinks or navigates", () => {
    const state = run([
      measured(1777, 0),
      { type: "toggled" },
      { type: "routeChanged", now: 10_000 },
      measured(862, 10_200),
      measured(1777, 11_000),
    ]);
    expect(state).toMatchObject({ expanded: true, height: 1777 });
  });

  it("expands on booking success so a confirmation is never clipped", () => {
    expect(run([measured(1777, 0), { type: "bookingSucceeded" }]).expanded).toBe(true);
  });

  it("ignores repeated identical measurements", () => {
    const state = run([measured(1777, 0)]);
    expect(collapseReducer(state, measured(1777, 99_999))).toEqual(state);
  });
});
