import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button, LinkButton } from "@/components/ui/Button";

// Classes the default (md) size rendered before `size` existed; home and
// header depend on them, so they must stay exactly the same set.
const legacyBase = [
  "inline-flex",
  "items-center",
  "justify-center",
  "rounded-full",
  "px-6",
  "py-3",
  "text-sm",
  "font-semibold",
  "transition-colors",
];
const smClasses = ["px-3", "py-1.5", "text-xs", "whitespace-nowrap"];

function classesOf(html: string) {
  const m = html.match(/class="([^"]*)"/);
  return (m?.[1] ?? "").split(/\s+/).filter(Boolean);
}

type SizeProps = { size?: "md" | "sm"; variant?: "primary" | "secondary" | "ghost" };

const renderers = {
  Button: (props: SizeProps) => renderToStaticMarkup(createElement(Button, { ...props, children: "Label" })),
  LinkButton: (props: SizeProps) =>
    renderToStaticMarkup(createElement(LinkButton, { href: "/x", ...props, children: "Label" })),
};

describe.each(Object.entries(renderers))("%s sizes", (_name, render) => {
  it("default size renders the same classes as before (md)", () => {
    const classes = classesOf(render({}));
    expect(new Set(classes)).toEqual(
      new Set([...legacyBase, "bg-terracotta", "text-cream", "hover:bg-terracotta-dark"]),
    );
    expect(new Set(classesOf(render({ size: "md" })))).toEqual(new Set(classes));
  });

  it("sm size uses compact padding and text, not the md ones", () => {
    const classes = classesOf(render({ size: "sm", variant: "secondary" }));
    for (const c of smClasses) expect(classes).toContain(c);
    for (const c of ["px-6", "py-3", "text-sm"]) expect(classes).not.toContain(c);
    expect(classes).toContain("border-light-brown");
  });
});
