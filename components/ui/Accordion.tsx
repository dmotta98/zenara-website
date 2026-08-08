type AccordionEntry = { id: string; question: string; answer: string };

export function Accordion({ items }: { items: AccordionEntry[] }) {
  return (
    <div className="divide-y divide-light-brown/30 rounded-3xl bg-white ring-1 ring-light-brown/20">
      {items.map((item) => (
        <details key={item.id} className="group p-5">
          <summary className="cursor-pointer list-none font-semibold text-ink marker:content-none flex items-center justify-between gap-4">
            {item.question}
            <span className="text-terracotta transition-transform group-open:rotate-45 text-xl leading-none">
              +
            </span>
          </summary>
          <p className="mt-3 text-ink/80 leading-relaxed">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
