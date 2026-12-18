import { Link, NavLink, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { Brand } from "./Brand";
import { dashboard } from "@/lib/dashboard";
import { CATEGORIES } from "@/lib/channels";

const links = [
  { to: "/students", label: "For students" },
  { to: "/teachers", label: "For teachers" },
  { to: "/pricing", label: "Pricing" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [exploring, setExploring] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const explore = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
    setExploring(false);
  }, [location]);

  useEffect(() => {
    if (!open && !exploring) return;
    function closeOutside(event: Event) {
      if (!header.current?.contains(event.target as Node)) {
        setOpen(false);
        setExploring(false);
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        (open ? menu : explore).current?.focus();
        setOpen(false);
        setExploring(false);
      }
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [open, exploring]);

  return (
    <header ref={header} className="sticky top-0 z-50 border-b bg-white">
      <div className="wrap flex h-17 items-center justify-between gap-3 lg:h-20">
        <Brand />
        <nav aria-label="Main" className="main-nav hidden lg:flex">
          <NavLink to="/">Home</NavLink>
          <div className="relative flex" onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setExploring(false);
          }}>
            <button ref={explore} aria-expanded={exploring} aria-controls="subjects"
              className={location.pathname === "/browse" ? "active" : ""}
              onClick={() => setExploring(!exploring)}>
              Explore <ChevronDown size={15} className={exploring ? "rotate-180" : ""} />
            </button>
            <div id="subjects" hidden={!exploring} className="absolute top-[90%] -left-6 w-76 rounded-2xl border bg-white p-4 shadow-xl">
              <Link to="/browse" className="flex items-center justify-between rounded-lg bg-secondary p-3 font-bold text-primary">
                All channels <ArrowRight size={17} />
              </Link>
              <div className="mt-2 grid grid-cols-2">
                {CATEGORIES.slice(1).map((category) => (
                  <Link className="rounded-lg p-3 hover:bg-secondary" key={category} to={"/browse?category=" + encodeURIComponent(category)}>
                    {category}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          {links.map((link) => <NavLink key={link.to} to={link.to}>{link.label}</NavLink>)}
        </nav>
        <div className="flex items-center gap-2 sm:gap-6">
          <a href={dashboard.login} className="mr-1 hidden text-sm font-bold hover:text-primary min-[390px]:block sm:mr-0 sm:text-[15px]">Log in</a>
          <a href={dashboard.signup} className="btn btn-primary nav-signup">Sign up <ArrowRight size={17} /></a>
          <button ref={menu} className="grid size-10 place-items-center lg:hidden" onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"} aria-controls="mobile-menu" aria-expanded={open}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <nav id="mobile-menu" hidden={!open} aria-label="Mobile" className="absolute top-full max-h-[80dvh] w-full overflow-auto border-y bg-white shadow-lg lg:hidden">
        <div className="wrap flex flex-col gap-1 py-4 font-semibold [&>a]:rounded-lg [&>a]:p-3 [&>a.active]:bg-secondary">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/browse">Explore channels</NavLink>
          {links.map((link) => <NavLink key={link.to} to={link.to}>{link.label}</NavLink>)}
          <NavLink to="/features">How it works</NavLink>
          <a href={dashboard.home}>Dashboard</a>
          <a href={dashboard.login} className="btn btn-outline min-[390px]:hidden">Log in</a>
        </div>
      </nav>
    </header>
  );
}
