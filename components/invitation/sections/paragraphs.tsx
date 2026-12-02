import { cn, splitParagraphs } from "@/lib/utils";

export interface ParagraphsProps {
  /** Blank-line separated text; single line breaks inside a paragraph are kept. */
  text: string | null | undefined;
  className?: string;
  /** Class for each `<p>`. */
  paragraphClassName?: string;
}

/** Multi-paragraph Bengali copy with comfortable leading and rhythm. */
export function Paragraphs({ text, className, paragraphClassName }: ParagraphsProps) {
  const paragraphs = splitParagraphs(text);
  if (paragraphs.length === 0) return null;
  return (
    <div className={cn("space-y-4", className)}>
      {paragraphs.map((paragraph, index) => (
        <p
          key={index}
          className={cn("leading-[1.9] whitespace-pre-line text-pretty", paragraphClassName)}
        >
          {paragraph}
        </p>
      ))}
    </div>
  );
}
