import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Layers, Radio, Video, IndianRupee } from "lucide-react";
import { Section, SectionHeading, CtaBanner } from "@/components/site/Section";
import { dashboard } from "@/lib/dashboard";
import { plans, rupees } from "@/lib/plans";

function TeachersPage() {
  return (
    <>
      <Hero />
      <Highlights />
      <Section className="pt-0 lg:pt-0">
        <CtaBanner
          title="Ready for your first channel?"
          description="Already have a creator account? Open the dashboard to choose your plan and name your channel."
          primary={{ label: "Open dashboard", to: dashboard.home }}
          secondary={{ label: "How it works", to: "/features" }}
        />
      </Section>
    </>
  );
}

function Hero() {
  return (
    <Section className="bg-secondary">
      <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        <div>
          <p className="eyebrow mb-5">For teachers</p>
          <h1 className="page-title">Teach on your <span className="text-primary">own channel.</span></h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-muted-foreground">
            Build a lesson library, teach live and earn a share of subscriptions and ads. Choose a plan for each channel you create.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <a className="btn btn-primary" href={dashboard.creatorSignup}>Start teaching <ArrowRight size={18} /></a>
            <Link className="text-link" to="/pricing">Compare plans</Link>
          </div>
        </div>
        <RevenueEstimate />
      </div>
    </Section>
  );
}

function RevenueEstimate() {
  const [plan, setPlan] = useState(plans[0]);
  const [subscriptions, setSubscriptions] = useState("10000");
  const [ads, setAds] = useState("2000");
  const share = (Number(subscriptions) * plan.subscription + Number(ads) * plan.ads) / 100;

  return (
    <div className="rounded-3xl border bg-white p-5 shadow-sm sm:p-8">
      <h2 className="text-2xl font-extrabold tracking-tight">Estimate your share</h2>
      <div className="my-6 grid grid-cols-3 rounded-xl bg-slate-100 p-1 text-xs sm:text-sm">
        {plans.map((item) => (
          <button key={item.name} onClick={() => setPlan(item)} aria-pressed={plan === item}
            className="rounded-lg py-3 font-bold aria-pressed:bg-white aria-pressed:text-primary aria-pressed:shadow-sm">
            {item.name}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <RevenueInput label="Subscription revenue" value={subscriptions} onChange={setSubscriptions} />
        <RevenueInput label="Ad revenue" value={ads} onChange={setAds} />
      </div>
      <div className="mt-6 rounded-2xl bg-foreground p-5 text-white">
        <p className="text-sm text-slate-200">Your monthly share</p>
        <output className="my-2 block break-all text-3xl font-bold tracking-tight sm:text-4xl">{rupees(share)}</output>
        <p className="text-sm text-[#92e4d6]">{plan.subscription}% of subscriptions + {plan.ads}% of ads</p>
      </div>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">
        Illustrative estimate before taxes and the {rupees(plan.monthly)} monthly plan cost. Actual earnings vary.
      </p>
    </div>
  );
}

function RevenueInput({ label, value, onChange }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="min-w-0 text-sm font-bold">
      {label}
      <span className="mt-2 flex items-center gap-2 rounded-xl border px-3 focus-within:border-primary">
        <IndianRupee size={16} />
        <input inputMode="numeric" value={value} maxLength={9} placeholder="0"
          onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
          className="h-12 min-w-0 flex-1 text-base font-semibold" />
      </span>
    </label>
  );
}

function Highlights() {
  const items = [
    { icon: Layers, title: "Separate your subjects", body: "Keep an exam prep series and a school syllabus on different channels under one creator account." },
    { icon: Video, title: "Plan your recordings", body: "A weekly lesson series fits on Starter. If you publish daily, compare the upload limits on Growth and Unlimited." },
    { icon: Radio, title: "Make time for questions", body: "Set aside live sessions for guided problem solving. Each plan includes a monthly allowance for live classes." },
  ];

  return (
    <Section>
      <SectionHeading title="Plan around your timetable" align="left" />
      <div className="mt-10 grid gap-8 md:grid-cols-3">
        {items.map((item) => (
          <div key={item.title}>
            <item.icon size={30} className="text-primary" />
            <h3 className="mt-4 text-xl font-bold">{item.title}</h3>
            <p className="mt-3 leading-7 text-muted-foreground">{item.body}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

export default TeachersPage;
