const TOPICS = [
  "Thermodynamics",
  "Organic Chemistry",
  "Data Structures",
  "Linear Algebra",
  "Cell Biology",
  "Microeconomics",
  "Discrete Math",
  "Circuit Theory",
];

const TopicMarquee = () => {
  const track = [...TOPICS, ...TOPICS];

  return (
    <section className="overflow-hidden border-b border-border py-8">
      <p className="mb-4 text-center font-mono text-xs tracking-wide text-muted-foreground uppercase">
        Built to listen for
      </p>

      <div className="relative">
        <div className="marquee-track flex w-max gap-8 motion-reduce:animate-none">
          {track.map((topic, i) => (
            <span
              key={`${topic}-${i}`}
              className="font-heading text-lg font-[500] whitespace-nowrap text-muted-foreground/70"
            >
              {topic}
            </span>
          ))}
        </div>
        {/* fade edges so the loop doesn't cut off hard */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-background to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-background to-transparent" />
      </div>

      <style>{`
        .marquee-track {
          animation: marquee-scroll 28s linear infinite;
        }
        @keyframes marquee-scroll {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
      `}</style>
    </section>
  );
};

export default TopicMarquee;