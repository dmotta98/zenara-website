import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PriceTable } from "@/components/services/PriceTable";
import { contactInfo } from "@/lib/data/contact-info";
import { formatUyu, services } from "@/lib/data/services";

const service = services[0];
const bundleTiers = service.tiers.filter((tier) => tier.sessions > 1);
const html = renderToStaticMarkup(createElement(PriceTable, { service }));

function decode(value: string) {
  return value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
}

function anchors() {
  return [...html.matchAll(/<a\b([^>]*)>(.*?)<\/a>/g)].map(([, attrs, inner]) => {
    const attr = (name: string) => {
      const m = attrs.match(new RegExp(`\\b${name}="([^"]*)"`));
      return m ? decode(m[1]) : undefined;
    };
    return {
      href: attr("href"),
      label: attr("aria-label"),
      target: attr("target"),
      rel: attr("rel"),
      classes: (attr("class") ?? "").split(/\s+/),
      text: inner.replace(/<[^>]*>/g, ""),
    };
  });
}

function whatsappHref(sessions: number, total: number) {
  const message = `Hola! Quiero comprar la cuponera de ${sessions} sesiones de ${service.name} (${service.durationMinutes} min) — ${formatUyu(total)}.`;
  return `${contactInfo.whatsappUrl}?text=${encodeURIComponent(message)}`;
}

describe("PriceTable", () => {
  it("renders a mobile-only row link per bundle tier with the WhatsApp href and a descriptive accessible name", () => {
    const mobileLinks = anchors().filter((a) => a.classes.includes("after:absolute"));
    expect(mobileLinks).toHaveLength(bundleTiers.length);

    for (const tier of bundleTiers) {
      const link = mobileLinks.find((a) => a.href === whatsappHref(tier.sessions, tier.total));
      expect(link, `mobile link for ${tier.sessions} sesiones`).toBeDefined();
      expect(link!.label).toBe(
        `Comprar cuponera de ${tier.sessions} sesiones de ${service.name} (${service.durationMinutes} min) por WhatsApp`,
      );
      expect(link!.target).toBe("_blank");
      expect(link!.rel).toBe("noopener noreferrer");
      // Hidden at lg+ so desktop screen readers don't hear the purchase link twice.
      expect(link!.classes).toContain("lg:hidden");
      // Stretched over the whole row (the <tr> is the positioning context).
      expect(link!.classes).toContain("after:absolute");
      expect(link!.classes).toContain("after:inset-0");
    }

    const rows = [...html.matchAll(/<tr\b[^>]*class="([^"]*)"/g)].map((m) => m[1].split(" "));
    const bodyRows = rows.filter((classes) => classes.includes("relative"));
    expect(bodyRows).toHaveLength(bundleTiers.length);
    for (const classes of bodyRows) expect(classes).toContain("max-lg:active:bg-beige/60");
  });

  it("keeps the desktop Comprar column as a small secondary button, hidden only below lg", () => {
    const desktopLinks = anchors().filter((a) => a.text === "Comprar");
    expect(desktopLinks).toHaveLength(bundleTiers.length);
    expect(anchors().some((a) => a.text.includes("→"))).toBe(false);
    for (const tier of bundleTiers) {
      const link = desktopLinks.find((a) => a.href === whatsappHref(tier.sessions, tier.total));
      expect(link, `desktop link for ${tier.sessions} sesiones`).toBeDefined();
      expect(link!.target).toBe("_blank");
      expect(link!.rel).toBe("noopener noreferrer");
      // Same accessible name as the mobile row link.
      expect(link!.label).toBe(
        `Comprar cuponera de ${tier.sessions} sesiones de ${service.name} (${service.durationMinutes} min) por WhatsApp`,
      );
      // secondary variant, sm size.
      for (const c of ["bg-beige", "border-light-brown", "px-3", "py-1.5", "text-xs", "whitespace-nowrap"]) {
        expect(link!.classes).toContain(c);
      }
      expect(link!.classes).not.toContain("underline");
    }

    // Header cell + one body cell per tier carry the hidden-below-lg classes.
    const cells = [...html.matchAll(/<t[hd]\b[^>]*class="([^"]*)"/g)].map((m) => m[1].split(" "));
    expect(cells.some((classes) => classes.includes("sm:table-cell"))).toBe(false);
    const comprarCells = cells.filter((classes) => classes.includes("lg:table-cell"));
    expect(comprarCells).toHaveLength(bundleTiers.length + 1);
    for (const classes of comprarCells) expect(classes).toContain("hidden");
  });

  it("only forces the 420px min width (and inner scroll) from lg up", () => {
    const tableClass = html.match(/<table\b[^>]*class="([^"]*)"/)?.[1].split(" ") ?? [];
    expect(tableClass).toContain("lg:min-w-[420px]");
    expect(tableClass).not.toContain("sm:min-w-[420px]");
    expect(tableClass).not.toContain("min-w-[420px]");
  });

  it("uses ink/70 for the header row and vigencia line, and ink for totals", () => {
    const headerRow = html.match(/<thead><tr\b[^>]*class="([^"]*)"/)?.[1].split(" ") ?? [];
    expect(headerRow).toContain("text-ink/70");
    expect(headerRow).not.toContain("text-ink/60");

    const vigencia = [...html.matchAll(/<span\b[^>]*class="([^"]*)"[^>]*>vigencia/g)].map((m) => m[1].split(" "));
    expect(vigencia.length).toBeGreaterThan(0);
    for (const classes of vigencia) {
      expect(classes).toContain("text-ink/70");
      expect(classes).not.toContain("text-ink/50");
    }

    const totals = [...html.matchAll(/<td\b[^>]*class="([^"]*)"/g)]
      .map((m) => m[1].split(" "))
      .filter((classes) => classes.includes("text-right") && classes.includes("font-semibold"));
    expect(totals).toHaveLength(bundleTiers.length);
    for (const classes of totals) {
      expect(classes).toContain("text-ink");
      expect(classes).not.toContain("text-terracotta");
    }
    expect(html).not.toContain("text-terracotta");
  });
});
