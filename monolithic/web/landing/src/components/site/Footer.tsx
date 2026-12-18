import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Brand } from "./Brand";
import { dashboard } from "@/lib/dashboard";

export function Footer() {
  return (
    <footer className="border-t bg-[#f6f9f9]">
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-9 py-12 sm:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:py-16">
        <div className="col-span-full lg:col-span-1">
          <Brand />
          <p className="mt-4 max-w-72 text-sm leading-6 text-muted-foreground">
            A place to find your teacher, follow a subject and learn at your own pace.
          </p>
        </div>
        <div>
          <h3>Learn</h3>
          <Link to="/browse">Browse channels</Link>
          <Link to="/students">For students</Link>
          <Link to="/features">How it works</Link>
        </div>
        <div>
          <h3>Teach</h3>
          <Link to="/teachers">For teachers</Link>
          <Link to="/pricing">Creator plans</Link>
          <a href={dashboard.creatorSignup}>Start teaching <ArrowUpRight size={14} /></a>
        </div>
        <div>
          <h3>Account</h3>
          <a href={dashboard.login}>Log in</a>
          <a href={dashboard.signup}>Sign up</a>
          <a href={dashboard.home}>Dashboard <ArrowUpRight size={14} /></a>
        </div>
      </div>
      <div className="wrap flex items-center justify-between gap-3 border-t py-6 text-xs text-muted-foreground sm:text-sm">
        <p>© {new Date().getFullYear()} VaaniTube</p>
        <Link to="/team" className="hover:text-primary">Meet the team</Link>
      </div>
    </footer>
  );
}
