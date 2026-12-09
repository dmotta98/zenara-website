import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CuponerasGrid } from "@/components/services/CuponerasGrid";
import { services } from "@/lib/data/services";

describe("CuponerasGrid", () => {
  it("uses an explicit single minmax(0,1fr) track on mobile so the min-w-[420px] tables scroll inside their card instead of widening the page", () => {
    const html = renderToStaticMarkup(createElement(CuponerasGrid, { services }));
    const gridClass = html.match(/^<div class="([^"]*)"/)?.[1].split(" ") ?? [];

    // Without grid-cols-1 the implicit track is `auto`, so each card grows to the
    // table's 420px min-content and the page scrolls horizontally at 360–390px.
    expect(gridClass).toContain("grid-cols-1");
    // Desktop layout unchanged.
    expect(gridClass).toContain("sm:grid-cols-2");
    expect(html).toContain("min-w-[420px]");
  });
});
