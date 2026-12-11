import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageIntro } from "@/components/layout/PageIntro";

const props = { eyebrow: "Eyebrow", title: "Title", description: "Description" };

function classOfTag(html: string, tag: string) {
  return (html.match(new RegExp(`<${tag}\\b[^>]*class="([^"]*)"`))?.[1] ?? "").split(/\s+/);
}

describe("PageIntro", () => {
  it("light tone (default) keeps the existing container and colors", () => {
    const html = renderToStaticMarkup(createElement(PageIntro, props));
    expect(classOfTag(html, "div")).toEqual(["mx-auto", "max-w-5xl", "px-6", "pt-12", "pb-8"]);
    expect(classOfTag(html, "span")).toContain("text-terracotta");
    expect(classOfTag(html, "h1")).toContain("text-ink");
    expect(classOfTag(html, "p")).toContain("text-ink/70");
    expect(html).not.toContain("bg-ink");
  });

  it("dark tone wraps the same container in a full-bleed ink band with cream text", () => {
    const html = renderToStaticMarkup(createElement(PageIntro, { ...props, tone: "dark" }));
    const outer = classOfTag(html, "div");
    expect(outer).toContain("bg-ink");
    expect(outer).toContain("rounded-b-[2rem]");
    expect(html).toMatch(/class="mx-auto max-w-5xl px-6 pt-12 pb-12"/);
    const eyebrow = classOfTag(html, "span");
    expect(eyebrow).toContain("text-light-brown");
    expect(eyebrow).not.toContain("text-terracotta");
    expect(classOfTag(html, "h1")).toContain("text-cream");
    expect(classOfTag(html, "p")).toContain("text-cream/70");
  });
});

describe("PageIntro leading slot", () => {
  it("renders identical markup when leading is not passed", () => {
    const base = renderToStaticMarkup(createElement(PageIntro, { ...props, tone: "dark" }));
    const withUndefined = renderToStaticMarkup(createElement(PageIntro, { ...props, tone: "dark", leading: undefined }));
    expect(withUndefined).toBe(base);
    expect(base).not.toContain("flex");
  });

  it("renders leading before the eyebrow/h1 block inside a wrapping flex row", () => {
    const leading = createElement("span", { "data-testid": "lead" }, "AB");
    const html = renderToStaticMarkup(createElement(PageIntro, { ...props, tone: "dark", leading }));
    expect(html).toContain('data-testid="lead"');
    expect(html.indexOf('data-testid="lead"')).toBeLessThan(html.indexOf("Eyebrow"));
    expect(html.indexOf('data-testid="lead"')).toBeLessThan(html.indexOf("<h1"));
    expect(html).toMatch(/class="flex flex-wrap items-center gap-4 sm:gap-6"/);
  });
});
