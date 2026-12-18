import { Link } from "react-router-dom";
import logo from "@/assets/vaanitube.webp";

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="VaaniTube home">
      {/* Show the original stacked logo as a horizontal lockup in the navigation. */}
      <span><img src={logo} alt="" /></span>
      <span><img src={logo} alt="" /></span>
    </Link>
  );
}
