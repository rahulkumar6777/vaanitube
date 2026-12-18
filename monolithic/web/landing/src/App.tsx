import { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import Home from "@/pages/Home";
import TeachersPage from "@/pages/teachers";
import StudentsPage from "@/pages/students";
import BrowsePage from "@/pages/browse";
import FeaturesPage from "@/pages/features";
import PricingPage from "@/pages/pricing";
import TeamPage from "@/pages/team";
import NotFound from "@/pages/NotFound";

function App() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    const title = document.querySelector("h1")?.innerText.replace(/\s+/g, " ");
    document.title = title ? title + " | VaaniTube" : "VaaniTube";
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a className="skip-link" href="#main">Skip to content</a>
      <Navbar />
      <main id="main" className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/teachers" element={<TeachersPage />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/team" element={<TeamPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;
