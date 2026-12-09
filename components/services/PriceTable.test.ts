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
    const mobileLinks = anchors().filter((a) => a.label?.startsWith("Comprar cuponera"));
    expect(mobileLinks).toHaveLength(bundleTiers.length);

    for (const tier of bundleTiers) {
      const link = mobileLinks.find((a) => a.href === whatsappHref(tier.sessions, tier.total));
      expect(link, `mobile link for ${tier.sessions} sesiones`).toBeDefined();
      expect(link!.label).toBe(
        `Comprar cuponera de ${tier.sessions} sesiones de ${service.name} (${service.durationMinutes} min) por WhatsApp`,
      );
      expect(link!.target).toBe("_blank");
      expect(link!.rel).toBe("noopener noreferrer");
      // Hidden at sm+ so desktop screen readers don't hear the purchase link twice.
      expect(link!.classes).toContain("sm:hidden");
      // Stretched over the whole row (the <tr> is the positioning context).
      expect(link!.classes).toContain("after:absolute");
      expect(link!.classes).toContain("after:inset-0");
    }

    const rows = [...html.matchAll(/<tr\b[^>]*class="([^"]*)"/g)].map((m) => m[1].split(" "));
    const bodyRows = rows.filter((classes) => classes.includes("relative"));
    expect(bodyRows).toHaveLength(bundleTiers.length);
  });

  it("keeps the desktop Comprar column, hidden only below sm", () => {
    const desktopLinks = anchors().filter((a) => a.text === "Comprar →");
    expect(desktopLinks).toHaveLength(bundleTiers.length);
    for (const link of desktopLinks) {
      expect(link.target).toBe("_blank");
      expect(link.rel).toBe("noopener noreferrer");
    }

    // Header cell + one body cell per tier carry the hidden-below-sm classes.
    const comprarCells = [...html.matchAll(/<t[hd]\b[^>]*class="([^"]*)"/g)]
      .map((m) => m[1].split(" "))
      .filter((classes) => classes.includes("sm:table-cell"));
    expect(comprarCells).toHaveLength(bundleTiers.length + 1);
    for (const classes of comprarCells) expect(classes).toContain("hidden");
  });

  it("only forces the 420px min width (and inner scroll) from sm up", () => {
    const tableClass = html.match(/<table\b[^>]*class="([^"]*)"/)?.[1].split(" ") ?? [];
    expect(tableClass).toContain("sm:min-w-[420px]");
    expect(tableClass).not.toContain("min-w-[420px]");
  });
});
