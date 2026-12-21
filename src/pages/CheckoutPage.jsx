import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import api, { getErrorMessage } from "../lib/api.js";

const fields = [
  ["fullName", "Full name", "name"],
  ["addressLine1", "Address", "street-address"],
  ["addressLine2", "Apartment, suite, etc. (optional)", "address-line2", false],
  ["city", "City", "address-level2"],
  ["region", "State / region", "address-level1"],
  ["postalCode", "Postal code", "postal-code"],
  ["country", "Country", "country-name"],
];

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, loading, error: cartError, clearCart } = useCart();
  const navigate = useNavigate();
  const [address, setAddress] = useState({
    fullName: user?.name || "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    region: "",
    postalCode: "",
    country: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function updateField(event) {
    setAddress((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function placeOrder(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await api.post("/orders", { shippingAddress: address });
      clearCart();
      navigate(`/orders/${response.data.data.orderNumber}`, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="page-message" role="status">Preparing checkout…</p>;
  if (cartError) return <main className="page-width commerce-page"><p className="form-error" role="alert">{cartError}</p></main>;
  if (cart.items.length === 0) {
    return (
      <main className="page-width commerce-page">
        <div className="empty-commerce">
          <p>Your bag is empty.</p>
          <Link className="button button-dark" to="/#shop">Shop the collection</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page-width commerce-page">
      <div className="page-heading">
        <p className="eyebrow">Almost yours</p>
        <h1>Checkout.</h1>
      </div>
      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={placeOrder}>
          <h2>Where should we send it?</h2>
          <div className="checkout-fields">
            {fields.map(([name, label, autocomplete, required = true]) => (
              <label className={name === "addressLine2" ? "wide-field" : ""} key={name}>
                {label}
                <input
                  name={name}
                  autoComplete={autocomplete}
                  required={required}
                  maxLength={name === "addressLine2" ? 160 : 120}
                  value={address[name]}
                  onChange={updateField}
                />
              </label>
            ))}
          </div>
          <div className="mock-payment-note">
            <strong>Demo payment</strong>
            <span>No card details are collected. Placing this order completes a mock payment.</span>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-dark" type="submit" disabled={submitting}>
            {submitting ? "Placing your order…" : `Place order · ${currency.format(cart.subtotal)}`}
          </button>
        </form>
        <aside className="order-summary">
          <h2>Your order</h2>
          {cart.items.map(({ product, quantity, lineTotal }) => (
            <div className="checkout-item" key={product._id}>
              <span>{product.name} × {quantity}</span>
              <strong>{currency.format(lineTotal)}</strong>
            </div>
          ))}
          <div className="summary-total"><span>Total</span><strong>{currency.format(cart.subtotal)}</strong></div>
          <p>Signed in as {user?.email}</p>
        </aside>
      </div>
    </main>
  );
}
