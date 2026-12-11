import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocationSelector } from "@/components/turnos/LocationSelector";
import { locations } from "@/lib/data/locations";

const noop = () => {};

describe("LocationSelector", () => {
  it("is a labelled radio group of real radio inputs, one per location, with the days line", () => {
    const html = renderToStaticMarkup(
      createElement(LocationSelector, { locations, value: "carrasco", onChange: noop }),
    );
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain("¿Dónde te atendés?");
    expect(html.match(/type="radio"/g)).toHaveLength(2);
    expect(html).toContain("Martes, miércoles y jueves");
    expect(html).toContain("Lunes, viernes y domingo");
    // Exactly the selected one is checked.
    expect(html.match(/checked=""/g)).toHaveLength(1);
    expect(html).toMatch(/value="carrasco"[^>]*checked=""|checked=""[^>]*value="carrasco"/);
  });

  it("still renders a single configured location (selected) so the client sees where they're booking", () => {
    const html = renderToStaticMarkup(
      createElement(LocationSelector, { locations: [locations[1]], value: "carrasco", onChange: noop }),
    );
    expect(html.match(/type="radio"/g)).toHaveLength(1);
    expect(html).toContain("checked=\"\"");
    expect(html).toContain("Carrasco");
  });
});
