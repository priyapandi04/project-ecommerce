import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api, { getErrorMessage } from "../lib/api.js";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default function OrdersPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/orders")
      .then((response) => {
        if (active) setOrders(response.data.data);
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
  }, []);

  return (
    <main className="page-width commerce-page">
      <div className="page-heading">
        <div className="orders-heading-row">
          <div>
            <p className="eyebrow">Saved for later</p>
            <h1>Your orders.</h1>
          </div>
          <button
            className="text-button"
            type="button"
            onClick={async () => {
              setLogoutError("");
              try {
                await logout();
                navigate("/", { replace: true });
              } catch (requestError) {
                setLogoutError(getErrorMessage(requestError));
              }
            }}
          >
            Sign out
          </button>
        </div>
      </div>
      {logoutError && <p className="form-error" role="alert">{logoutError}</p>}
      {loading ? (
        <p className="page-message" role="status">Finding your orders…</p>
      ) : error ? (
        <p className="form-error" role="alert">{error}</p>
      ) : orders.length === 0 ? (
        <div className="empty-commerce">
          <p>No orders to look back on yet.</p>
          <Link className="button button-dark" to="/#shop">Explore the collection</Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article className="order-row" key={order._id}>
              <div>
                <span className="eyebrow">Order</span>
                <strong>{order.orderNumber}</strong>
                <span>{new Date(order.createdAt).toLocaleDateString()}</span>
              </div>
              <div>
                <span className="eyebrow">Status</span>
                <strong className="status-pill">{order.status}</strong>
              </div>
              <div>
                <span className="eyebrow">Total</span>
                <strong>{currency.format(order.total)}</strong>
              </div>
              <Link className="text-link" to={`/orders/${order.orderNumber}`}>Track order</Link>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
