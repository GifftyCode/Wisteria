import { closing } from "@/content/landing";
import { links } from "@/lib/pricing";
import { Wisteria } from "./wisteria";

export function ClosingBanner() {
  const action = links.signup ? { label: closing.signupAction, href: links.signup } : closing.demoAction;

  return (
    <section aria-labelledby="closing-title" className="mx-auto max-w-6xl px-6 pb-20">
      <div className="relative isolate overflow-hidden rounded-[2.5rem] bg-iris px-6 py-20 text-center text-white sm:py-24">
        <Wisteria className="absolute -left-4 top-0 -z-10 w-56 opacity-40 max-md:hidden" />
        <Wisteria className="absolute -right-4 top-0 -z-10 w-56 -scale-x-100 opacity-40 max-md:hidden" />
        <h2 id="closing-title" className="mx-auto max-w-xl text-balance font-display text-4xl font-semibold leading-tight sm:text-5xl">
          {closing.title}
        </h2>
        <p className="mx-auto mt-5 max-w-md text-pretty text-lg text-lilac">{closing.text}</p>
        <a
          href={action.href}
          className="mt-8 inline-block rounded-full bg-petal px-8 py-4 text-sm font-semibold text-iris transition-colors duration-200 hover:bg-lilac focus-visible:outline-petal"
        >
          {action.label}
        </a>
      </div>
    </section>
  );
}
