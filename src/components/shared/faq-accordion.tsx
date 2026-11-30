import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { JsonLd } from "@/components/shared/json-ld";
import { cn } from "@/lib/utils";

export interface FaqAccordionItem {
  question: string;
  answer: string;
}

export function FaqAccordion({
  items,
  className,
  withSchema = false,
}: {
  items: FaqAccordionItem[];
  className?: string;
  /** Adds FAQPage structured data matching the visible questions and answers. */
  withSchema?: boolean;
}) {
  return (
    <>
    {withSchema ? (
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((i) => ({ "@type": "Question", name: i.question, acceptedAnswer: { "@type": "Answer", text: i.answer } })),
        }}
      />
    ) : null}
    <Accordion type="single" collapsible className={cn("rounded-2xl border border-border bg-card px-6", className)}>
      {items.map((item) => (
        <AccordionItem key={item.question} value={item.question}>
          <AccordionTrigger className="font-heading py-5 text-base hover:no-underline">
            {item.question}
          </AccordionTrigger>
          <AccordionContent forceMount className="text-sm leading-relaxed text-muted-foreground">
            {item.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
    </>
  );
}
