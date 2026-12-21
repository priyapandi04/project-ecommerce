import { Link } from "react-router-dom";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="page-width footer-inner">
        <Link className="wordmark footer-wordmark" to="/">morrow<span>.</span></Link>
        <p>Thoughtful things for the everyday.</p>
        <span>© {new Date().getFullYear()} Morrow Goods</span>
      </div>
    </footer>
  );
}
