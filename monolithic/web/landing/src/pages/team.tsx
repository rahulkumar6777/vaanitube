import { Section, CtaBanner } from "@/components/site/Section";
import { Brand } from "@/components/site/Brand";
import { dashboard } from "@/lib/dashboard";

function TeamPage() {
  return (
    <>
      <Section>
        <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <div>
            <p className="eyebrow mb-5">About VaaniTube</p>
            <h1 className="page-title">A place for teachers and their students</h1>
            <div className="mt-6 space-y-4 text-lg leading-8 text-muted-foreground">
              <p>A good teacher can change how a student feels about an entire subject. We built VaaniTube to help students find that teacher and keep learning with them.</p>
              <p>Teachers can organise their work into channels, bring students together for live classes and share in the revenue their lessons generate.</p>
            </div>
          </div>
          <div className="rounded-3xl bg-secondary p-7 sm:p-12">
            <Brand />
            <div className="mt-10 flex items-center gap-5 border-t border-primary/20 pt-8">
              <span className="grid size-15 shrink-0 place-items-center rounded-full bg-foreground text-2xl font-bold text-white">R</span>
              <div>
                <h2 className="text-xl font-extrabold">Rahul Kumar</h2>
                <p className="mt-1 text-sm font-bold text-primary">Founder &amp; CEO</p>
              </div>
            </div>
            <p className="mt-6 leading-7 text-muted-foreground">Rahul is a backend and DevOps developer building VaaniTube.</p>
          </div>
        </div>
      </Section>
      <Section className="pt-0 lg:pt-0">
        <CtaBanner title="Join VaaniTube" description="Explore the sample lessons or set up an account to start teaching."
          primary={{ label: "Browse channels", to: "/browse" }}
          secondary={{ label: "Creator signup", to: dashboard.creatorSignup }} />
      </Section>
    </>
  );
}

export default TeamPage;
