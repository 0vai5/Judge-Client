import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";

const CTA = () => {
  return (
    <section className="border-y border-border bg-muted/60">
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
          Why this exists
        </p>
        <h2 className="mt-3 font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
          I went looking for something like this in 2023. I didn't find it.
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm text-muted-foreground sm:text-base">
          Re-reading notes never told me what I actually understood. What I
          needed was something patient enough to listen, and honest enough
          to say when I was faking it.
        </p>
        <Link
          to="/auth/signup"
          className={buttonVariants({ size: "lg", className: "mt-6" })}
        >
          Try explaining something
        </Link>
      </div>
    </section>
  );
};

export default CTA;