/**
 * Shared section heading - keeps every homepage section consistent.
 */
export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <div
      className={`max-w-2xl space-y-3 ${align === "center" ? "mx-auto text-center" : ""}`}
    >
      <p className="text-sm font-semibold tracking-widest text-brand uppercase">
        {eyebrow}
      </p>
      <h2 className="font-display text-3xl font-semibold tracking-tight text-heading sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="text-body/80 leading-relaxed">{description}</p>
      )}
    </div>
  );
}
