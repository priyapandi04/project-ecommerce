import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import api, { getErrorMessage } from "../lib/api.js";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(`/products/${encodeURIComponent(slug)}`)
      .then((response) => {
        if (active) setProduct(response.data.data);
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  async function addToCart() {
    if (!user) {
      navigate("/login", { state: { from: { pathname: `/products/${slug}` } } });
      return;
    }
    try {
      await addItem(product._id, 1);
      setNotice("Added to your bag.");
    } catch (requestError) {
      setNotice(getErrorMessage(requestError));
    }
  }

  if (loading) return <p className="page-message" role="status">Finding that good thing…</p>;
  if (error) return <main className="page-width commerce-page"><p className="form-error" role="alert">{error}</p></main>;
  if (!product) return null;

  const image = product.images?.[0];
  return (
    <main className="page-width product-detail-page">
      <Link className="text-link product-back-link" to="/#shop">Back to the collection</Link>
      <div className="product-detail-layout">
        <div className="product-detail-image">
          {image && <img src={image.url} alt={image.alt || product.name} />}
        </div>
        <section className="product-detail-copy">
          <p className="eyebrow">{product.category?.name}</p>
          <h1>{product.name}</h1>
          <p className="detail-price">{currency.format(product.price)}</p>
          <p className="detail-description">{product.description}</p>
          <p className="inventory-note">
            {product.inventory > 0 ? "Thoughtfully stocked and ready to ship." : "Currently out of stock."}
          </p>
          {notice && <p className="inline-notice" role="status">{notice}</p>}
          <button
            className="button button-dark detail-add-button"
            type="button"
            disabled={product.inventory < 1}
            onClick={addToCart}
          >
            Add to bag <Icon name="bag" size={17} />
          </button>
          <p className="detail-shipping">Complimentary shipping on orders over $75.</p>
        </section>
      </div>
    </main>
  );
}
