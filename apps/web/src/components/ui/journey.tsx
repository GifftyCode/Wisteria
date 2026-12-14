export type JourneyStep = { step: string; detail?: string; state: "done" | "now" | "next" };

/** A short timeline, used on the landing page and on the candidate's own tracker. */
export function Journey({ items, className = "" }: { items: JourneyStep[]; className?: string }) {
  return (
    <ol className={`rounded-2xl bg-petal p-5 ${className}`}>
      {items.map((item) => (
        <li
          key={item.step}
          aria-current={item.state === "now" ? "step" : undefined}
          className="relative pb-5 pl-8 text-sm last:pb-0 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:left-[0.4375rem] [&:not(:last-child)]:before:top-4 [&:not(:last-child)]:before:h-full [&:not(:last-child)]:before:w-px [&:not(:last-child)]:before:bg-lilac"
        >
          <span
            aria-hidden="true"
            className={`absolute left-0 top-1 size-3.5 rounded-full border-2 border-plum ${
              item.state === "done" ? "bg-plum" : item.state === "now" ? "bg-petal ring-4 ring-lilac" : "bg-petal"
            }`}
          />
          <p className={item.state === "next" ? "text-muted" : "font-semibold"}>
            {item.step}
            {item.state === "done" && <span className="sr-only"> (done)</span>}
          </p>
          {item.detail && <p className="text-muted">{item.detail}</p>}
        </li>
      ))}
    </ol>
  );
}
