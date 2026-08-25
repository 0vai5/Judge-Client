import { ArrowRight } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const Hero = () => {
  return (
    <section className="mx-auto max-w-3xl px-4 pt-20 pb-16 text-center sm:pt-28">
      <h1 className="font-heading text-4xl leading-tight font-[900] text-foreground sm:text-5xl">
        Teach it. Learn it.
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
        Say it out loud. The moment your explanation stops making sense, it
        catches you — and asks the question a real student would.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/auth/signup"
          className={cn(buttonVariants({ size: "lg" }), "gap-2")}
        >
          Start explaining
          <ArrowRight weight="bold" />
        </Link>
        <a
          href="#how-it-works"
          className={buttonVariants({ variant: "ghost", size: "lg" })}
        >
          See how it works
        </a>
      </div>

      {/* Signature: a frozen snapshot of the core loop — an explanation
          getting caught mid-sentence, not an abstract orb or screenshot. */}
      <div className="mx-auto mt-16 max-w-lg rounded-3xl border border-border bg-card p-6 text-left shadow-sm">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 font-mono text-xs tracking-wide text-muted-foreground">
            YOU
          </span>
          <p className="flex-1 text-sm leading-relaxed text-foreground">
            "...so when pressure increases in a closed system, the molecules
            just move faster, because, well — that's what happens—"
          </p>
        </div>

        <div className="my-4 flex items-center gap-2 pl-[3.25rem]">
          <span
            aria-hidden
            className="h-2 w-2 rounded-full bg-primary motion-safe:animate-pulse motion-reduce:animate-none"
          />
          <span className="font-mono text-[11px] tracking-wide text-primary">
            interrupting
          </span>
        </div>

        <div className="flex items-start gap-3">
          <span className="mt-0.5 font-mono text-xs tracking-wide text-primary">
            EXPLAINLY
          </span>
          <p className="flex-1 text-sm leading-relaxed text-foreground">
            "Wait — why does pressure increasing make them move faster?"
          </p>
        </div>
      </div>
    </section>
  );
};

export default Hero;