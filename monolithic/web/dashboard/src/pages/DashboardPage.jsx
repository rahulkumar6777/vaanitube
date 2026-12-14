import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  BadgeIndianRupee,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clapperboard,
  Clock3,
  CreditCard,
  Eye,
  FileVideo,
  Gauge,
  LockKeyhole,
  MessageSquare,
  Play,
  Plus,
  Radio,
  Search,
  Sparkles,
  TrendingUp,
  UploadCloud,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { channelApi } from "../lib/api.js";

const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID;
const razorpayScriptUrl = "https://checkout.razorpay.com/v1/checkout.js";

const filters = ["All", "Courses", "Music", "Live", "Gaming", "News", "Coding", "Podcasts", "Recently uploaded"];

const videos = [
  {
    title: "Build a creator workflow that actually ships",
    channel: "Vaani Studio",
    views: "128K views",
    age: "2 days ago",
    duration: "18:42",
    thumbnail: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "React dashboard patterns for fast product teams",
    channel: "Frontend Circle",
    views: "81K views",
    age: "5 days ago",
    duration: "24:11",
    thumbnail: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "How modern video platforms organize feeds",
    channel: "Product School",
    views: "44K views",
    age: "1 week ago",
    duration: "12:09",
    thumbnail: "https://images.unsplash.com/photo-1498050108023-c5249f4df0854?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Creator analytics explained without noise",
    channel: "Growth Notes",
    views: "203K views",
    age: "2 weeks ago",
    duration: "31:34",
    thumbnail: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Authentication, sessions, and refresh token rotation",
    channel: "Security Desk",
    views: "96K views",
    age: "3 weeks ago",
    duration: "16:28",
    thumbnail: "https://images.unsplash.com/photo-1518779578993-ec3579fee39f?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Turning lessons into watchable episodes",
    channel: "Teacher Lab",
    views: "58K views",
    age: "1 month ago",
    duration: "21:06",
    thumbnail: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80",
  },
];

const continueWatching = [
  { title: "Node auth hardening", channel: "Security Desk", progress: "68%", time: "7 min left" },
  { title: "Shorts planning sprint", channel: "Vaani Studio", progress: "32%", time: "13 min left" },
  { title: "Live class setup", channel: "Teacher Lab", progress: "84%", time: "4 min left" },
];

const subscriptions = [
  { channel: "Vaani Studio", status: "Live now", accent: "bg-red-600" },
  { channel: "Frontend Circle", status: "2 new videos", accent: "bg-sky-600" },
  { channel: "Teacher Lab", status: "New course", accent: "bg-emerald-600" },
  { channel: "Growth Notes", status: "Community post", accent: "bg-amber-500" },
];

const creatorStats = [
  { label: "Views", value: "284.6K", change: "+18.4%", icon: Eye, tone: "text-sky-700 bg-sky-50" },
  { label: "Subscribers", value: "18,420", change: "+912", icon: UsersRound, tone: "text-emerald-700 bg-emerald-50" },
  { label: "Watch time", value: "9.8K hrs", change: "+7.1%", icon: Clock3, tone: "text-amber-700 bg-amber-50" },
  { label: "Revenue", value: "₹42.7K", change: "+11.6%", icon: BadgeIndianRupee, tone: "text-red-700 bg-red-50" },
];

const creatorVideos = [
  { title: "Complete MERN auth flow", status: "Published", views: "62.4K", comments: 148, revenue: "₹8,900" },
  { title: "Build creator billing with Razorpay", status: "Processing", views: "Queued", comments: 0, revenue: "₹0" },
  { title: "JWT refresh token mistakes", status: "Draft", views: "Not live", comments: 23, revenue: "₹0" },
  { title: "Designing a clean dashboard", status: "Scheduled", views: "Today 7:30 PM", comments: 41, revenue: "₹0" },
];

const creatorTasks = [
  { title: "Review 23 comments", meta: "High intent replies", icon: MessageSquare },
  { title: "Schedule weekend live", meta: "Suggested slot 8:00 PM", icon: Radio },
  { title: "Upload thumbnail pack", meta: "3 drafts pending", icon: FileVideo },
];

const planOptions = [
  {
    id: "starter",
    name: "Starter",
    price: 499,
    details: "22 videos / month",
  },
  {
    id: "growth",
    name: "Growth",
    price: 999,
    details: "50 videos / month",
  },
  {
    id: "unlimited",
    name: "Unlimited",
    price: 1999,
    details: "Unlimited publishing",
  },
];

const classNames = (...classes) => classes.filter(Boolean).join(" ");

const formatAmount = (paise) =>
  new Intl.NumberFormat("en-IN", {
    currency: "INR",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(Number(paise || 0) / 100);

const loadRazorpayCheckout = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector(`script[src="${razorpayScriptUrl}"]`);
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), { once: true });
      existingScript.addEventListener("error", () => reject(new Error("Unable to load Razorpay checkout")), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = razorpayScriptUrl;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error("Unable to load Razorpay checkout"));
    document.body.appendChild(script);
  });

function LoadingGrid() {
  return (
    <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div className="animate-pulse" key={index}>
          <div className="aspect-video rounded-[8px] bg-neutral-200" />
          <div className="mt-3 flex gap-3">
            <div className="h-9 w-9 rounded-full bg-neutral-200" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-4 w-4/5 rounded bg-neutral-200" />
              <div className="h-3 w-1/2 rounded bg-neutral-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AuthGate() {
  return (
    <section className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-xl flex-col items-center justify-center px-5 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <LockKeyhole size={25} />
      </div>
      <h1 className="text-2xl font-bold tracking-normal text-neutral-950 sm:text-3xl">Sign in to watch VaaniTube</h1>
      <p className="mt-3 text-sm leading-6 text-neutral-600">
        Your feed, watch history, and creator tools open after authentication.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link className="inline-flex h-11 items-center gap-2 rounded-full bg-neutral-950 px-5 text-sm font-semibold text-white transition hover:bg-neutral-800" to="/login">
          <Sparkles size={17} />
          Login
        </Link>
        <Link className="inline-flex h-11 items-center gap-2 rounded-full border border-neutral-300 px-5 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-100" to="/signup">
          <UserPlus size={17} />
          Create account
        </Link>
      </div>
    </section>
  );
}

function RoleSwitcher({ activeWorkspace, onChange }) {
  return (
    <div className="inline-grid grid-cols-2 rounded-full bg-neutral-200 p-1">
      {[
        { id: "viewer", label: "Watch" },
        { id: "creator", label: "Studio" },
      ].map((item) => (
        <button
          className={classNames(
            "h-9 rounded-full px-4 text-sm font-semibold transition",
            activeWorkspace === item.id ? "bg-neutral-950 text-white shadow-sm" : "text-neutral-700 hover:bg-neutral-300",
          )}
          key={item.id}
          onClick={() => onChange(item.id)}
          type="button"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

function VideoCard({ video }) {
  return (
    <article className="group min-w-0">
      <button className="relative block aspect-video w-full overflow-hidden rounded-[8px] bg-neutral-200 text-left shadow-sm" type="button">
        <img className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" src={video.thumbnail} alt="" loading="lazy" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent opacity-80" />
        <span className="absolute bottom-2 right-2 rounded bg-black/85 px-1.5 py-0.5 text-xs font-semibold text-white">{video.duration}</span>
        <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-950 opacity-0 shadow-lg transition group-hover:opacity-100">
          <Play size={18} fill="currentColor" />
        </span>
      </button>
      <div className="mt-3 flex min-w-0 gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-amber-500 text-sm font-bold text-white">
          {video.channel.charAt(0)}
        </div>
        <div className="min-w-0">
          <h2 className="line-clamp-2 text-[15px] font-semibold leading-5 text-neutral-950">{video.title}</h2>
          <p className="mt-1 truncate text-sm text-neutral-600">{video.channel}</p>
          <p className="text-sm text-neutral-600">
            {video.views} / {video.age}
          </p>
        </div>
      </div>
    </article>
  );
}

function ViewerDashboard({ canSwitchToStudio, onSwitchToStudio }) {
  const [activeFilter, setActiveFilter] = useState(filters[0]);

  return (
    <div className="px-4 py-5 sm:px-6">
      <div className="mb-5 flex flex-col gap-4 border-b border-neutral-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-normal text-neutral-600">
            <Play size={14} fill="currentColor" />
            Viewer
          </div>
          <h1 className="text-2xl font-bold text-neutral-950 sm:text-3xl">Home</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">
            Videos, subscriptions, and watch progress stay focused on quick discovery.
          </p>
        </div>

        {canSwitchToStudio && (
          <button
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-neutral-950 px-4 text-sm font-semibold text-white transition hover:bg-neutral-800"
            onClick={onSwitchToStudio}
            type="button"
          >
            <ArrowUpRight size={17} />
            Open studio
          </button>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="min-w-0">
          <div className="sticky top-16 z-20 -mx-4 mb-5 flex gap-2 overflow-x-auto border-b border-neutral-200 bg-neutral-50 px-4 pb-3 sm:-mx-6 sm:px-6 xl:top-16">
            {filters.map((filter) => (
              <button
                className={classNames(
                  "h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition",
                  activeFilter === filter ? "bg-neutral-950 text-white" : "bg-neutral-200 text-neutral-800 hover:bg-neutral-300",
                )}
                key={filter}
                onClick={() => setActiveFilter(filter)}
                type="button"
              >
                {filter}
              </button>
            ))}
          </div>

          <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 2xl:grid-cols-3">
            {videos.map((video) => (
              <VideoCard key={video.title} video={video} />
            ))}
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-[8px] border border-neutral-200 bg-white p-4 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-neutral-950">Continue</h2>
              <Clock3 size={18} className="text-neutral-500" />
            </div>
            <div className="space-y-4">
              {continueWatching.map((item) => (
                <div key={item.title}>
                  <div className="flex items-start justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-neutral-950">{item.title}</p>
                      <p className="mt-0.5 truncate text-neutral-500">{item.channel}</p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-neutral-500">{item.time}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-200">
                    <span className="block h-full rounded-full bg-red-600" style={{ width: item.progress }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[8px] border border-neutral-200 bg-white p-4 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-neutral-950">Subscriptions</h2>
              <UsersRound size={18} className="text-neutral-500" />
            </div>
            <div className="space-y-3">
              {subscriptions.map((item) => (
                <button className="flex w-full items-center gap-3 rounded-[8px] p-2 text-left transition hover:bg-neutral-100" key={item.channel} type="button">
                  <span className={classNames("flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white", item.accent)}>
                    {item.channel.charAt(0)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-neutral-950">{item.channel}</span>
                    <span className="block truncate text-xs font-medium text-neutral-500">{item.status}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function StatCard({ stat }) {
  return (
    <article className="rounded-[8px] border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-neutral-500">{stat.label}</p>
          <p className="mt-2 text-2xl font-bold text-neutral-950">{stat.value}</p>
        </div>
        <span className={classNames("flex h-10 w-10 items-center justify-center rounded-[8px]", stat.tone)}>
          <stat.icon size={20} />
        </span>
      </div>
      <p className="mt-3 flex items-center gap-1 text-sm font-bold text-emerald-700">
        <TrendingUp size={15} />
        {stat.change}
      </p>
    </article>
  );
}

function ChannelSetupPanel({ accessToken }) {
  const [form, setForm] = useState({ channelName: "", months: "1", planid: "starter" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const selectedPlan = useMemo(() => planOptions.find((plan) => plan.id === form.planid) || planOptions[0], [form.planid]);
  const totalPrice = selectedPlan.price * Number(form.months || 1);

  const updateField = (event) => {
    setForm((currentForm) => ({
      ...currentForm,
      [event.target.name]: event.target.value,
    }));
  };

  const verifyPayment = async (paymentResponse) => {
    setIsVerifying(true);
    setError("");

    try {
      const payload = await channelApi.verifyPayment(paymentResponse, accessToken);
      setOrder((currentOrder) => ({ ...currentOrder, ...payload, verified: true }));
      setMessage(payload?.message || "Channel activated successfully.");
    } catch (verifyError) {
      setError(verifyError.message);
    } finally {
      setIsVerifying(false);
    }
  };

  const openCheckout = async (paymentOrder) => {
    if (!razorpayKey) {
      setMessage("Payment order created. Razorpay key is not configured in this frontend yet.");
      return;
    }

    await loadRazorpayCheckout();

    const checkout = new window.Razorpay({
      amount: paymentOrder.amount,
      currency: paymentOrder.currency || "INR",
      description: `${selectedPlan.name} channel plan`,
      handler: verifyPayment,
      key: razorpayKey,
      name: "VaaniTube",
      order_id: paymentOrder.orderId,
      prefill: {},
      theme: {
        color: "#dc2626",
      },
    });

    checkout.open();
  };

  const submitChannel = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    setMessage("");
    setOrder(null);

    try {
      const payload = await channelApi.initPayment(
        {
          channelName: form.channelName.trim(),
          months: Number(form.months),
          planid: form.planid,
        },
        accessToken,
      );

      setOrder(payload);
      setMessage(payload?.message || "Payment order created.");
      await openCheckout(payload);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rounded-[8px] border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-neutral-950">Create channel</h2>
          <p className="mt-1 text-sm leading-5 text-neutral-600">Real API order, dashboard data stays mocked for now.</p>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-red-50 text-red-700">
          <CreditCard size={20} />
        </span>
      </div>

      {(message || error) && (
        <div
          className={classNames(
            "mb-4 flex items-start gap-2 rounded-[8px] border px-3 py-2 text-sm font-medium",
            error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700",
          )}
        >
          {error ? <AlertCircle size={17} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={17} className="mt-0.5 shrink-0" />}
          <span>{error || message}</span>
        </div>
      )}

      <form className="space-y-4" onSubmit={submitChannel}>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-neutral-800">Channel name</span>
          <input
            className="h-11 w-full rounded-[8px] border border-neutral-300 bg-white px-3 text-sm outline-none transition focus:border-neutral-950"
            maxLength={50}
            name="channelName"
            onChange={updateField}
            placeholder="Vaani Code Lab"
            required
            value={form.channelName}
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-neutral-800">Plan</span>
          <select
            className="h-11 w-full rounded-[8px] border border-neutral-300 bg-white px-3 text-sm outline-none transition focus:border-neutral-950"
            name="planid"
            onChange={updateField}
            value={form.planid}
          >
            {planOptions.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} - ₹{plan.price}/month
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-neutral-800">Months</span>
          <input
            className="h-11 w-full rounded-[8px] border border-neutral-300 bg-white px-3 text-sm outline-none transition focus:border-neutral-950"
            max={24}
            min={1}
            name="months"
            onChange={updateField}
            required
            type="number"
            value={form.months}
          />
        </label>

        <div className="rounded-[8px] border border-neutral-200 bg-neutral-50 p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-neutral-950">{selectedPlan.name}</p>
              <p className="mt-0.5 text-xs font-medium text-neutral-500">{selectedPlan.details}</p>
            </div>
            <p className="text-sm font-bold text-neutral-950">₹{totalPrice}</p>
          </div>
        </div>

        <button
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-neutral-950 px-5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-400"
          disabled={isSubmitting || isVerifying}
          type="submit"
        >
          <Plus size={17} />
          {isSubmitting ? "Creating order..." : isVerifying ? "Verifying..." : "Create channel"}
        </button>
      </form>

      {order && (
        <div className="mt-4 rounded-[8px] border border-neutral-200 bg-white p-3 text-sm">
          <p className="font-bold text-neutral-950">{order.verified ? "Channel active" : "Payment order ready"}</p>
          <div className="mt-2 space-y-1 text-neutral-600">
            <p>Order: {order.orderId || order.id}</p>
            <p>Amount: {formatAmount(order.amount)}</p>
            {order.channelId && <p>Channel: {order.channelId}</p>}
          </div>
        </div>
      )}
    </section>
  );
}

function CreatorStudio({ accessToken }) {
  return (
    <div className="px-4 py-5 sm:px-6">
      <div className="mb-5 flex flex-col gap-4 border-b border-neutral-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-normal text-neutral-600">
            <Gauge size={14} />
            Creator
          </div>
          <h1 className="text-2xl font-bold text-neutral-950 sm:text-3xl">Studio dashboard</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">
            Publishing, analytics, revenue, and channel setup live in one work surface.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-100" type="button">
            <CalendarClock size={17} />
            Schedule
          </button>
          <button className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-red-600 px-4 text-sm font-semibold text-white transition hover:bg-red-700" type="button">
            <UploadCloud size={17} />
            Upload
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {creatorStats.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="min-w-0 rounded-[8px] border border-neutral-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-neutral-950">Content desk</h2>
              <p className="mt-1 text-sm text-neutral-600">Current uploads, drafts, and published videos.</p>
            </div>
            <button className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-neutral-300 px-4 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-100" type="button">
              <Search size={17} />
              Search
            </button>
          </div>

          <div className="divide-y divide-neutral-200">
            {creatorVideos.map((video) => (
              <article className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_7rem_6rem_6rem] sm:items-center" key={video.title}>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-neutral-950">{video.title}</p>
                  <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-1 text-xs font-bold text-neutral-600">
                    <Clapperboard size={13} />
                    {video.status}
                  </p>
                </div>
                <p className="text-sm font-semibold text-neutral-700">{video.views}</p>
                <p className="text-sm font-semibold text-neutral-700">{video.comments} comments</p>
                <p className="text-sm font-bold text-neutral-950">{video.revenue}</p>
              </article>
            ))}
          </div>
        </section>

        <aside className="space-y-4">
          <ChannelSetupPanel accessToken={accessToken} />

          <section className="rounded-[8px] border border-neutral-200 bg-white p-4 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-neutral-950">Next actions</h2>
              <BarChart3 size={18} className="text-neutral-500" />
            </div>
            <div className="space-y-3">
              {creatorTasks.map((task) => (
                <button className="flex w-full items-center gap-3 rounded-[8px] p-2 text-left transition hover:bg-neutral-100" key={task.title} type="button">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-neutral-100 text-neutral-700">
                    <task.icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-neutral-950">{task.title}</span>
                    <span className="block truncate text-xs font-medium text-neutral-500">{task.meta}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { accessToken, isAuthenticated, isChecking, user } = useAuth();
  const [activeWorkspace, setActiveWorkspace] = useState("creator");

  if (isChecking && !isAuthenticated) {
    return (
      <div className="px-4 py-5 sm:px-6">
        <div className="mb-5 flex gap-2 overflow-hidden">
          {filters.slice(0, 7).map((filter) => (
            <span className="h-9 w-24 shrink-0 animate-pulse rounded-full bg-neutral-200" key={filter} />
          ))}
        </div>
        <LoadingGrid />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthGate />;
  }

  const isCreator = user?.role === "creator";
  const visibleWorkspace = isCreator ? activeWorkspace : "viewer";

  return (
    <div>
      {isCreator && (
        <div className="sticky top-16 z-20 border-b border-neutral-200 bg-neutral-50/95 px-4 py-3 backdrop-blur sm:px-6">
          <RoleSwitcher activeWorkspace={activeWorkspace} onChange={setActiveWorkspace} />
        </div>
      )}

      {isCreator && visibleWorkspace === "creator" ? (
        <CreatorStudio accessToken={accessToken} />
      ) : (
        <ViewerDashboard canSwitchToStudio={isCreator} onSwitchToStudio={() => setActiveWorkspace("creator")} />
      )}
    </div>
  );
}
