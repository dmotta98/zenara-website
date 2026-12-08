import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Logo } from "@/components/ui/Logo";

const photosDir = path.join(process.cwd(), "public", "photos");

describe("Logo", () => {
  it("generated logo assets are each under 10 KB", () => {
    const files = readdirSync(photosDir).filter((f) => f.startsWith("logo-"));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(statSync(path.join(photosDir, file)).size, file).toBeLessThan(10 * 1024);
    }
  });

  it("renders the same 40px round badge from the small variants, not /logo.png", () => {
    const html = renderToStaticMarkup(createElement(Logo));
    expect(html).toContain("relative h-10 w-10 overflow-hidden rounded-full");
    expect(html).toContain('alt="Zenara"');
    expect(html).toContain("object-cover");
    expect(html).toContain("/photos/logo-");
    expect(html).toContain('sizes="40px"');
    expect(html).not.toContain("/logo.png");
  });
});
