import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EmbedCollapse } from "@/components/turnos/EmbedCollapse";

const render = (props: { canCollapse: boolean; expanded: boolean }) =>
  renderToStaticMarkup(
    createElement(EmbedCollapse, {
      regionId: "embed-region",
      collapsedHeight: 1100,
      onToggle: () => {},
      ...props,
      children: createElement("p", null, "embed"),
    }),
  );

describe("EmbedCollapse", () => {
  it("renders no toggle and no clip when content is short", () => {
    const html = render({ canCollapse: false, expanded: false });
    expect(html).not.toContain("<button");
    expect(html).not.toContain("max-height");
    expect(html).toContain("embed");
  });

  it("clips with a fade and a real, labelled toggle button when collapsed", () => {
    const html = render({ canCollapse: true, expanded: false });
    expect(html).toContain("max-height:1100px");
    expect(html).toMatch(/<button[^>]*type="button"/);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="embed-region"');
    expect(html).toContain('id="embed-region"');
    expect(html).toContain("Ver más horarios");
    expect(html).toContain("from-cream");
  });

  it("removes the clip and offers 'Ver menos' when expanded", () => {
    const html = render({ canCollapse: true, expanded: true });
    expect(html).not.toContain("max-height");
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("Ver menos");
  });
});
