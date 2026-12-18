import { useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, BookOpen, Check, ChevronLeft, ChevronRight, GraduationCap,
  Radio, Search, Video, ClipboardCheck,
} from "lucide-react";
import { Section } from "@/components/site/Section";
import { ChannelCard, ChannelPreview, Portrait } from "@/components/site/ChannelPreview";
import { CHANNELS } from "@/lib/channels";
import { dashboard } from "@/lib/dashboard";
import student from "@/assets/student.webp";

function Index() {
  return (
    <>
      <Hero />
      <FeaturedChannels />
      <SharedBenefits />
      <FinalCta />
    </>
  );
}

function Hero() {
  const navigate = useNavigate();

  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1>
            Learn from the<br />
            teachers <span>you love.
              <svg viewBox="0 0 280 21" aria-hidden="true">
                <path fill="currentColor" d="M2 14C69 -1 196 -7 278 12Q284 16 274 16C188 8 87 10 6 21Q-2 22 2 14Z" />
              </svg>
            </span>
          </h1>
          <p>Follow teacher-led channels, join live classes and revisit lessons for school, competitive exams and more.</p>
          <form className="search-box" action="/browse" role="search" onSubmit={(event) => {
            event.preventDefault();
            const query = String(new FormData(event.currentTarget).get("q") || "").trim();
            navigate(query ? "/browse?q=" + encodeURIComponent(query) : "/browse");
          }}>
            <Search size={22} strokeWidth={2} />
            <input name="q" type="search" aria-label="Search channels" placeholder="Teacher, subject or exam" />
            <button className="btn btn-primary" type="submit">Search <ArrowRight size={18} /></button>
          </form>
          <div className="popular">
            <strong>Popular</strong>
            {["JEE", "NEET", "UPSC", "Class 10"].map((category) => (
              <Link key={category} to={"/browse?category=" + encodeURIComponent(category)}>{category}</Link>
            ))}
          </div>
        </div>
        <div className="hero-art">
          <div className="art-disc" />
          <img src={student} className="student" alt="Student wearing headphones learning on her laptop" fetchPriority="high" />
          <svg className="doodles" viewBox="0 0 600 520" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 217C65 231 111 144 70 148C32 152 83 213 133 109" stroke="#158e83" strokeWidth="2.2" strokeDasharray="6 8" />
            <g stroke="#102e46" strokeWidth="3.3" transform="rotate(10 139 83)">
              <path d="M95 75L173 41L153 111L131 88L117 100L118 86Z" fill="#fff" />
              <path d="M118 86L173 41L129 88L117 100Z" fill="#95e1cf" />
              <path d="M129 88L153 111L173 41Z" fill="#fff2ce" />
            </g>
            <path d="M432 64L445 34M452 77L484 57M469 96L499 93" stroke="#ffa733" strokeWidth="7" />
            <path d="M546 371Q562 369 566 346Q568 367 586 368Q566 374 567 396Q560 373 546 371Z" stroke="#153751" strokeWidth="3" fill="#ffd16b" />
            <path d="M513 422l14 9m-3-13-9 16M59 268l13 7m-3-11-7 15" stroke="#0a867e" strokeWidth="3.4" />
          </svg>
          <Link className="live-label" to="/students">
            <span><Radio /></span> Live classes
          </Link>
          <ChannelPreview className="lesson-card" channel={CHANNELS[0]}>
            <span className="chalkboard" aria-hidden>
              <svg viewBox="0 0 92 46" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M3 42h80M9 21l33 1v19H9zM43 30l36-1m-8-5 8 5-8 5M26 17V1m-5 6 5-6 5 6" />
                <path strokeDasharray="3 3" d="M44 22h37M45 39h39" />
              </svg>
              <i>F = ma</i>
              <Portrait index={0} />
            </span>
            <span className="lesson-title">
              <span><strong>Laws of motion</strong>Try a lesson</span>
              <span><BookOpen /></span>
            </span>
          </ChannelPreview>
        </div>
      </div>
    </section>
  );
}

function FeaturedChannels() {
  const track = useRef<HTMLDivElement>(null);
  function scroll(direction: number) {
    const row = track.current;
    const card = row?.querySelector(".channel");
    if (!row || !card) return;
    const end = row.scrollWidth - row.clientWidth;
    const step = card.getBoundingClientRect().width + parseFloat(getComputedStyle(row).columnGap);
    let left = row.scrollLeft + step * direction;
    if (direction > 0 && row.scrollLeft >= end - 2) left = 0;
    if (direction < 0 && row.scrollLeft <= 2) left = end;
    row.scrollTo({ left });
  }

  return (
    <Section className="py-11 lg:py-14">
      <div className="mb-7 flex items-center justify-between gap-2">
        <h2 className="section-title">Featured channels</h2>
        <div className="flex items-center gap-2">
          <Link to="/browse" className="text-link sm:mr-4">View all <ArrowRight size={17} /></Link>
          <button className="icon-btn hidden sm:grid" aria-label="Previous channels" onClick={() => scroll(-1)}><ChevronLeft size={20} /></button>
          <button className="icon-btn hidden sm:grid" aria-label="Next channels" onClick={() => scroll(1)}><ChevronRight size={20} /></button>
        </div>
      </div>
      <div className="channel-row" ref={track} role="region" aria-label="Featured channels">
        {CHANNELS.map((channel) => <ChannelCard key={channel.name} channel={channel} />)}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">Sample channels with free practice lessons.</p>
    </Section>
  );
}

function SharedBenefits() {
  const items = [
    { icon: Radio, title: "Ask in class", body: "Bring a tricky question to a live class and talk through the steps with your teacher." },
    { icon: Video, title: "Replay a lesson", body: "Pause a worked example, try the next step yourself and rewind when you need to." },
    { icon: ClipboardCheck, title: "Check your progress", body: "Try a practice question after each sample lesson. Get feedback as soon as you answer." },
  ];
  return (
    <Section className="bg-secondary">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="section-title">From first lesson to revision</h2>
        <Link to="/students" className="text-link">For students <ArrowRight size={18} /></Link>
      </div>
      <div className="mt-9 grid gap-8 sm:grid-cols-3 sm:gap-10">
        {items.map((item) => (
          <div key={item.title}>
            <item.icon className="mb-4 text-primary" size={32} />
            <h3 className="text-xl font-bold tracking-tight">{item.title}</h3>
            <p className="mt-2 leading-7 text-muted-foreground">{item.body}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

function FinalCta() {
  return (
    <Section>
      <div className="teacher-banner">
        <div className="max-w-lg p-7 sm:p-12 lg:p-16 lg:pr-0">
          <p className="mb-4 flex items-center gap-2 font-bold text-[#88e5d4]"><GraduationCap /> For teachers</p>
          <h2 className="section-title">Your subject, your own channel.</h2>
          <p className="mt-5 leading-7 text-slate-200">Give students one place to find your video lessons and live classes. Choose a plan that fits your teaching schedule.</p>
          <div className="mt-7 flex flex-wrap items-center gap-5">
            <a href={dashboard.creatorSignup} className="btn btn-amber">Start teaching <ArrowUpRight size={18} /></a>
            <Link to="/pricing" className="font-bold hover:underline">View plans</Link>
          </div>
        </div>
        <div className="teacher-example" aria-hidden>
          <Portrait index={4} />
          <span><Check size={20} /> Chemistry</span>
        </div>
      </div>
    </Section>
  );
}

export default Index;
