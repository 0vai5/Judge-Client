import type { Icon } from "@phosphor-icons/react";
import {
  ChatCircleText,
  MagnifyingGlass,
  ShieldCheck,
  BookOpen,
} from "@phosphor-icons/react";

interface DifferentiatorItem {
  icon: Icon;
  title: string;
  body: string;
}

const ITEMS: DifferentiatorItem[] = [
  {
    icon: ChatCircleText,
    title: "It interrupts you",
    body: "Not on a timer, and not on every pause — only when the explanation gets vague. That's the part re-reading notes can't do.",
  },
  {
    icon: MagnifyingGlass,
    title: "Feedback is grounded, not guessed",
    body: "Your explanation gets checked against the material you uploaded, not just the model's opinion of what sounds right.",
  },
  {
    icon: ShieldCheck,
    title: "Honest scores, not hype",
    body: "If you skipped something, the report says what and where — not \"great job!\" with nothing underneath it.",
  },
  {
    icon: BookOpen,
    title: "No fine-tuned model, no pretending",
    body: "Scoring runs on a versioned rubric through an LLM judge. That's the actual mechanism — stated plainly, not dressed up.",
  },
];

const Differentiators = () => {
  return (
    <section id="how-it-works" className="mx-auto max-w-4xl px-4 py-20">
      <h2 className="text-center font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
        What's actually different
      </h2>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {ITEMS.map(({ icon: ItemIcon, title, body }) => (
          <div
            key={title}
            className="rounded-2xl border border-border bg-card p-6"
          >
            <ItemIcon
              size={22}
              weight="bold"
              className="text-primary"
              aria-hidden
            />
            <h3 className="mt-3 font-heading text-base font-bold text-foreground">
              {title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Differentiators;