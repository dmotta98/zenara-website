// Pure logic for the "Ver más horarios" collapse around the Cal.com embed
// (see CalcomEmbed.tsx). Kept free of React/DOM so it can be unit-tested.

/**
 * Collapsed max-height (px) of the embed, chosen so the booker header, the
 * full month calendar and ~5-6 slots stay visible. Measured 2026-12-11 with
 * the real `zenara/pocitos-30` embed (20 slots, 09:00-18:30):
 *
 * - Narrow (iframe ~342px wide, 390px viewport): first slot starts ~762px
 *   into the iframe, slots repeat every ~51px, full slot day = 1777px.
 *   762 + 6.5 * 51 ~= 1100 -> 5 clear slots plus a 6th under the fade.
 * - Wide (iframe 720px wide = the page's max-w-3xl column at 1280px): the
 *   calendar cells are bigger, first slot at ~1014px, pitch ~46px, full slot
 *   day = 1952px. 1014 + 7 * 46 ~= 1340 -> 6 clear slots plus one fading.
 *
 * Cal.com never switches to its side-by-side layout inside this column (it
 * still stacks slots under the calendar at 720px), so "desktop" needs
 * clipping too. The switch is keyed on the embed's own width rather than a
 * viewport breakpoint because Cal.com lays out by iframe width.
 */
export const COLLAPSED_HEIGHT_NARROW = 1100;
export const COLLAPSED_HEIGHT_WIDE = 1340;
export const WIDE_MIN_WIDTH = 640;

/** Don't bother hiding less than ~2 slots behind a button. */
export const MIN_HIDDEN_PX = 120;

/**
 * How long after an iframe route change (date/month/slot click, "Atrás") a
 * height increase is still attributed to that navigation. Growth outside
 * this window is unexplained (form validation errors, added guests...) and
 * auto-expands. A slow slot fetch that lands later also expands — the safe
 * direction: a long page beats a clipped form.
 */
export const ROUTE_SETTLE_MS = 5000;

export function collapsedHeightFor(width: number): number {
  return width >= WIDE_MIN_WIDTH ? COLLAPSED_HEIGHT_WIDE : COLLAPSED_HEIGHT_NARROW;
}

export function shouldClip(height: number, threshold: number): boolean {
  return height > threshold + MIN_HIDDEN_PX;
}

export type CollapseState = {
  expanded: boolean;
  height: number;
  /** Timestamp (ms) of the last Cal.com `__routeChanged`; null before any. */
  lastRouteChangeAt: number | null;
};

export type CollapseAction =
  | { type: "measured"; height: number; threshold: number; now: number }
  | { type: "routeChanged"; now: number }
  | { type: "toggled" }
  | { type: "bookingSucceeded" };

export const initialCollapseState: CollapseState = { expanded: false, height: 0, lastRouteChangeAt: null };

export function collapseReducer(state: CollapseState, action: CollapseAction): CollapseState {
  switch (action.type) {
    case "measured": {
      const { height, threshold, now } = action;
      if (state.expanded || height === state.height) return { ...state, height };
      // Before any route change the booker is just loading its first view
      // (calendar + auto-selected day): clipping that is the whole point.
      const interacted = state.lastRouteChangeAt !== null;
      const explainedByNavigation =
        state.lastRouteChangeAt !== null && now - state.lastRouteChangeAt <= ROUTE_SETTLE_MS;
      const unexplainedGrowth =
        interacted && !explainedByNavigation && height > state.height && shouldClip(height, threshold);
      return { ...state, height, expanded: unexplainedGrowth };
    }
    case "routeChanged":
      return { ...state, lastRouteChangeAt: action.now };
    case "toggled":
      return { ...state, expanded: !state.expanded };
    case "bookingSucceeded":
      return { ...state, expanded: true };
  }
}
