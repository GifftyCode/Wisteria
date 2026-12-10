import type { SectionId } from "@/content/site";

/** A landing page section with its heading, anchor and accessible label. */
export function Section({
  id,
  title,
  accent,
  text,
  headingClassName = "mb-14",
  className = "max-w-6xl",
  children,
}: {
  id: SectionId;
  title: string;
  accent: string;
  text: string;
  headingClassName?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`mx-auto scroll-mt-8 px-6 pb-28 ${className}`}>
      <div className={`mx-auto max-w-2xl text-center ${headingClassName}`}>
        <h2 id={`${id}-title`} className="text-balance font-display text-4xl font-semibold leading-tight sm:text-5xl">
          {title} <span className="block italic text-plum">{accent}</span>
        </h2>
        <p className="mt-4 text-lg text-muted">{text}</p>
      </div>
      {children}
    </section>
  );
}
