import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main className="page-width empty-commerce not-found-page">
      <p className="eyebrow">A wrong turn</p>
      <h1>We can’t find that page.</h1>
      <Link className="button button-dark" to="/">Back to Morrow</Link>
    </main>
  );
}
