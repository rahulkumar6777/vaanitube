import { useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import { ChannelCard } from "@/components/site/ChannelPreview";
import { Section, CtaBanner } from "@/components/site/Section";
import { CATEGORIES, CHANNELS, matchesChannel } from "@/lib/channels";
import { dashboard } from "@/lib/dashboard";

function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const category = params.get("category") || "All";
  const cat = CATEGORIES.includes(category) ? category : "All";
  const filtered = CHANNELS.filter((channel) =>
    (cat === "All" || channel.category === cat) && matchesChannel(channel, q)
  );

  function filter(query: string, category: string) {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    if (category !== "All") next.set("category", category);
    setParams(next, { replace: true, preventScrollReset: true });
  }

  return (
    <>
      <Section className="bg-secondary pb-9 lg:pb-10">
        <h1 className="page-title">Explore channels</h1>
        <p className="mt-4 text-muted-foreground">Pick a sample channel to try a short lesson and a practice question.</p>
        <div className="search-box mt-7 max-w-2xl">
          <Search size={21} />
          <input value={q} onChange={(event) => filter(event.target.value, cat)}
            aria-label="Search channels" placeholder="Search teachers, exams or subjects" />
          {q && <button aria-label="Clear search" className="p-3" onClick={() => filter("", cat)}><X size={20} /></button>}
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => filter(q, c)} aria-pressed={cat === c}
              className="rounded-full border bg-white px-4 py-2.5 text-sm font-semibold hover:border-primary aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-white">
              {c}
            </button>
          ))}
        </div>
      </Section>
      <Section className="pt-9 lg:pt-10">
        <p role="status" className="mb-7 font-semibold">{filtered.length} {filtered.length === 1 ? "channel" : "channels"}</p>
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-10 text-center">
            <h2 className="text-xl font-bold">No matching channels</h2>
            <p className="mt-2 text-muted-foreground">Try another subject or clear the filters to see all channels.</p>
            <button className="btn btn-primary mt-5" onClick={() => filter("", "All")}>Clear filters</button>
          </div>
        ) : (
          <div className="channel-grid">
            {filtered.map((channel) => <ChannelCard key={channel.name} channel={channel} />)}
          </div>
        )}
        <div className="mt-16">
          <CtaBanner title="Teach your subject here" description="Set up a creator account to start your own channel."
            primary={{ label: "Start teaching", to: dashboard.creatorSignup }}
            secondary={{ label: "See pricing", to: "/pricing" }} />
        </div>
      </Section>
    </>
  );
}

export default BrowsePage;
