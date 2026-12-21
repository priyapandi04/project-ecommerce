import { Link } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import { useCart } from "../context/CartContext.jsx";
import { getErrorMessage } from "../lib/api.js";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default function CartPage() {
  const { cart, loading, error, updateItem, removeItem } = useCart();

  return (
    <main className="page-width commerce-page">
      <div className="page-heading">
        <p className="eyebrow">Your considered collection</p>
        <h1>Your bag.</h1>
      </div>
      {loading ? (
        <p className="page-message" role="status">Opening your bag…</p>
      ) : error ? (
        <p className="form-error" role="alert">{error}</p>
      ) : cart.items.length === 0 ? (
        <div className="empty-commerce">
          <p>Nothing in your bag just yet.</p>
          <Link className="button button-dark" to="/#shop">Find something good <Icon name="arrow" size={17} /></Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-lines">
            {cart.items.map(({ product, quantity, lineTotal }) => (
              <article className="cart-line" key={product._id}>
                <Link to={`/products/${product.slug}`} className="cart-line-image">
                  <img src={product.images?.[0]?.url} alt={product.images?.[0]?.alt || product.name} />
                </Link>
                <div className="cart-line-info">
                  <Link to={`/products/${product.slug}`} className="cart-line-name">{product.name}</Link>
                  <p>{product.category?.name}</p>
                  <p>{currency.format(product.price)} each</p>
                  <div className="quantity-control">
                    <button
                      type="button"
                      aria-label={`Decrease ${product.name} quantity`}
                      disabled={quantity <= 1}
                      onClick={() => updateItem(product._id, quantity - 1).catch(() => {})}
                    >−</button>
                    <span aria-label={`Quantity ${quantity}`}>{quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${product.name} quantity`}
                      disabled={quantity >= product.inventory}
                      onClick={() => updateItem(product._id, quantity + 1).catch(() => {})}
                    >+</button>
                  </div>
                  <button
                    className="remove-link"
                    type="button"
                    onClick={() => removeItem(product._id).catch(() => {})}
                  >
                    Remove
                  </button>
                </div>
                <strong className="cart-line-total">{currency.format(lineTotal)}</strong>
              </article>
            ))}
          </div>
          <aside className="order-summary">
            <h2>In a nutshell</h2>
            <div><span>Subtotal</span><strong>{currency.format(cart.subtotal)}</strong></div>
            <div><span>Shipping</span><span>At checkout</span></div>
            <p>Shipping is on us over $75.</p>
            <Link className="button button-dark" to="/checkout">Continue to checkout <Icon name="arrow" size={17} /></Link>
          </aside>
        </div>
      )}
    </main>
  );
}
