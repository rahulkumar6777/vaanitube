import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Section, SectionHeading, CtaBanner } from "@/components/site/Section";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { dashboard } from "@/lib/dashboard";
import { plans, rupees } from "@/lib/plans";

const questions = [
  {
    q: "Do students need a creator plan?",
    a: "These plans are for teachers who publish a channel. Students can try the public lessons and register as viewers without choosing a creator plan.",
  },
  {
    q: "How long does a plan last?",
    a: "When you create a channel, choose a duration between 1 and 24 months. Multiply the monthly rate by the number of months to estimate your total.",
  },
  {
    q: "How is my share calculated?",
    a: "The subscription and ad percentages apply separately. On Starter, ₹1,000 in subscriptions and ₹100 in ad revenue give you ₹800 before costs and taxes.",
  },
  {
    q: "Where do I choose and pay for a plan?",
    a: "Register as a creator and complete verification. Once eligible, open your creator dashboard to name the channel, select a plan and review the amount before payment.",
  },
];

function PricingPage() {
  const [yearly, setYearly] = useState(false);

  return (
    <>
      <Section className="bg-secondary text-center">
        <p className="eyebrow mb-4">Creator pricing</p>
        <h1 className="page-title">Find your teaching plan</h1>
        <p className="mx-auto mt-5 max-w-xl leading-7 text-muted-foreground">
          Compare publishing limits and your share of revenue per channel. Choose your plan in the dashboard after creator signup.
        </p>
        <div className="mt-7 inline-flex rounded-full border bg-white p-1 text-sm font-bold">
          {["Monthly", "12 months"].map((label, index) => (
            <button key={label} onClick={() => setYearly(index === 1)} aria-pressed={yearly === (index === 1)}
              className="rounded-full px-6 py-3 aria-pressed:bg-foreground aria-pressed:text-white">{label}</button>
          ))}
        </div>
        <div className="mt-10 grid gap-4 text-left md:grid-cols-3 lg:gap-6">
          {plans.map((plan) => (
            <article key={plan.name} className="flex flex-col rounded-3xl border bg-white p-6 shadow-sm md:p-4 lg:p-7">
              <h2 className="text-xl font-extrabold text-primary">{plan.name}</h2>
              <p className="my-5 text-sm text-muted-foreground">
                <strong className="mr-1 text-3xl tracking-tight text-foreground lg:text-4xl">
                  {rupees(plan.monthly * (yearly ? 12 : 1))}
                </strong>
                {yearly ? "/ year" : "/ month"}
              </p>
              <ul className="flex-1 space-y-4 border-t py-6 text-sm">
                {[
                  plan.videos + " videos per month",
                  plan.duration === "Unlimited" ? "No video length limit" : plan.duration + " per video",
                  plan.streams + " live classes per month",
                  plan.subscription + "% subscription share",
                  plan.ads + "% ad share",
                ].map((feature) => (
                  <li key={feature} className="flex items-center gap-3">
                    <Check size={17} className="shrink-0 text-primary" /> {feature}
                  </li>
                ))}
              </ul>
              <a href={dashboard.creatorSignup} className="btn btn-primary w-full px-2">Creator signup <ArrowRight size={17} /></a>
            </article>
          ))}
        </div>
      </Section>
      <Section>
        <SectionHeading title="Pricing questions" />
        <Accordion type="single" collapsible className="mx-auto mt-9 max-w-3xl">
          {questions.map(({ q, a }) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger className="gap-4 py-5 text-base font-bold">{q}</AccordionTrigger>
              <AccordionContent className="text-base leading-7 text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>
      <Section className="pt-0 lg:pt-0">
        <CtaBanner title="Already a creator?" description="Choose a plan and review your total in your dashboard."
          primary={{ label: "Open dashboard", to: dashboard.home }}
          secondary={{ label: "Estimate your share", to: "/teachers" }} />
      </Section>
    </>
  );
}

export default PricingPage;
