import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap, UserRound } from "lucide-react";
import { Section } from "@/components/site/Section";
import { dashboard } from "@/lib/dashboard";

const studentSteps = [
  { title: "Find a subject", body: "Search by teacher, subject or exam. Open any sample channel to see a worked example and check your answer." },
  { title: "Sign up as a viewer", body: "Enter your contact details, review the terms and confirm your email using the one-time code." },
  { title: "Open your dashboard", body: "Log in with your verified email and password to access your viewer account." },
];

const teacherSteps = [
  { title: "Register as a creator", body: "Select Creator and complete the signup form. You’ll need your contact details, address and verification documents." },
  { title: "Verify your account", body: "Enter the one-time code sent to your email. Log in to check your creator status before starting a channel." },
  { title: "Set up your channel", body: "Once approved, name the channel, choose a plan and set its duration. Check the total in your dashboard before paying." },
];

function FeaturesPage() {
  const [teacher, setTeacher] = useState(false);
  const steps = teacher ? teacherSteps : studentSteps;

  return (
    <Section className="bg-secondary">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="page-title">How VaaniTube works</h1>
        <div className="my-8 inline-flex rounded-full border bg-white p-1 text-sm font-bold">
          {[{ label: "Students", icon: UserRound }, { label: "Teachers", icon: GraduationCap }].map((option, index) => (
            <button key={option.label} onClick={() => setTeacher(index === 1)} aria-pressed={teacher === (index === 1)}
              className="flex items-center gap-2 rounded-full px-4 py-3 aria-pressed:bg-foreground aria-pressed:text-white sm:px-6">
              <option.icon size={18} />{option.label}
            </button>
          ))}
        </div>
        <ol className="divide-y rounded-3xl border bg-white px-6 text-left sm:px-10">
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-4 py-7 sm:gap-6">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary font-bold text-primary">{i + 1}</span>
              <div>
                <h2 className="text-xl font-bold tracking-tight">{step.title}</h2>
                <p className="mt-2 leading-7 text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
          <a className="btn btn-primary" href={teacher ? dashboard.creatorSignup : dashboard.signup}>
            {teacher ? "Creator signup" : "Student signup"} <ArrowRight size={18} />
          </a>
          <Link className="text-link" to={teacher ? "/pricing" : "/browse"}>
            {teacher ? "Compare plans" : "Browse channels"}
          </Link>
        </div>
      </div>
    </Section>
  );
}

export default FeaturesPage;
