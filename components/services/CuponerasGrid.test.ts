import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CuponerasGrid } from "@/components/services/CuponerasGrid";
import { services } from "@/lib/data/services";

describe("CuponerasGrid", () => {
  it("uses an explicit single minmax(0,1fr) track on mobile so a card never grows to its table's min-content width and widens the page", () => {
    const html = renderToStaticMarkup(createElement(CuponerasGrid, { services }));
    const gridClass = html.match(/^<div class="([^"]*)"/)?.[1].split(" ") ?? [];

    // Without grid-cols-1 the implicit track is `auto`, so each card grows to the
    // table's min-content width and the page can scroll horizontally at 360–390px.
    expect(gridClass).toContain("grid-cols-1");
    // Desktop layout unchanged.
    expect(gridClass).toContain("sm:grid-cols-2");
    // The 420px table floor (with its inner scroll) only applies from lg up,
    // so the narrow 2-column cards between sm and lg never scroll sideways.
    expect(html).toContain("lg:min-w-[420px]");
    expect(html).not.toContain("sm:min-w-[420px]");
  });
});
