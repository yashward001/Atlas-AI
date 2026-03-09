export interface ActionCardItem {
  id: string;
  kind: "Plan" | "Draft" | "Checklist";
  title: string;
  body: string;
}

interface ActionCardsProps {
  items: ActionCardItem[];
}

export function ActionCards({ items }: ActionCardsProps) {
  return (
    <div className="grid w-full gap-3 md:grid-cols-3">
      {items.map((item) => (
        <article
          key={item.id}
          className="rounded-2xl border border-atlas-line bg-white/80 p-4 shadow-sm transition duration-200 hover:shadow-md"
        >
          <p className="mb-2 text-[11px] uppercase tracking-[0.14em] text-atlas-accent">{item.kind}</p>
          <h3 className="mb-2 text-sm font-medium text-atlas-text">{item.title}</h3>
          <p className="text-sm text-atlas-muted">{item.body}</p>
        </article>
      ))}
    </div>
  );
}
