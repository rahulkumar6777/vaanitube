import { Link } from "react-router-dom";
import { ArrowRight, BookOpen } from "lucide-react";
import { Section, SectionHeading, CtaBanner } from "@/components/site/Section";
import { ChannelCard, ChannelPreview, Portrait } from "@/components/site/ChannelPreview";
import { CHANNELS } from "@/lib/channels";
import { dashboard } from "@/lib/dashboard";

function StudentsPage() {
  return (
    <>
      <Hero />
      <SubjectStrip />
      <Section className="pt-0 lg:pt-0">
        <CtaBanner
          title="Keep learning with VaaniTube"
          description="Choose Viewer at signup to create your student account. If you already have one, log in to open your dashboard."
          primary={{ label: "Create account", to: dashboard.signup }}
          secondary={{ label: "Log in", to: dashboard.login }}
        />
      </Section>
    </>
  );
}

function Hero() {
  const featured = CHANNELS[1];
  return (
    <Section className="bg-[#fffaed]">
      <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        <div>
          <p className="eyebrow mb-5">For students</p>
          <h1 className="page-title">Find a teacher who makes it <span className="text-primary">click.</span></h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-muted-foreground">
            Watch a lesson at your own pace, bring questions to live classes and revisit the hard parts before your next exam.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <a href={dashboard.signup} className="btn btn-primary">Sign up <ArrowRight size={18} /></a>
            <Link to="/browse" className="text-link">Explore channels</Link>
          </div>
        </div>
        <div className="overflow-hidden rounded-3xl border bg-white shadow-sm">
          <div className="relative flex min-h-48 items-center justify-between bg-[#164849] px-6 text-white sm:min-h-60 sm:px-10">
            <div>
              <p className="mb-3 text-sm font-bold text-[#b7ede3]">{featured.category} · {featured.subject}</p>
              <p className="font-serif text-4xl italic sm:text-5xl">31 × 29</p>
              <p className="mt-2 font-serif text-3xl italic text-amber-200 sm:text-4xl">= 30² − 1²</p>
            </div>
            <div className="absolute -right-2 -bottom-1 w-[49%] max-w-58"><Portrait index={featured.portrait} /></div>
          </div>
          <div className="p-6 sm:p-8">
            <h2 className="text-2xl font-bold tracking-tight">Multiply in your head</h2>
            <p className="mt-2 leading-7 text-muted-foreground">Use the difference of two squares to solve a multiplication problem with {featured.teacher}.</p>
            <ChannelPreview className="text-link mt-5" channel={featured}>
              <BookOpen size={20} /> Try the sample lesson
            </ChannelPreview>
          </div>
        </div>
      </div>
    </Section>
  );
}

function SubjectStrip() {
  return (
    <Section>
      <SectionHeading title="What are you studying?" align="left" />
      <div className="channel-grid mt-8">
        {CHANNELS.slice(4, 8).map((channel) => <ChannelCard key={channel.name} channel={channel} />)}
      </div>
      <Link to="/browse" className="text-link mt-7">Explore all subjects <ArrowRight size={18} /></Link>
    </Section>
  );
}

export default StudentsPage;
