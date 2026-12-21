import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { getErrorMessage } from "../lib/api.js";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default function OrderDetailPage() {
  const { orderNumber } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get(`/orders/${encodeURIComponent(orderNumber)}`)
      .then((response) => {
        if (active) setOrder(response.data.data);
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
  }, [orderNumber]);

  if (loading) return <p className="page-message" role="status">Loading your order…</p>;
  if (error) return <main className="page-width commerce-page"><p className="form-error" role="alert">{error}</p></main>;
  if (!order) return null;

  return (
    <main className="page-width commerce-page">
      <div className="page-heading">
        <p className="eyebrow">Thank you for choosing us</p>
        <h1>Order placed.</h1>
        <p className="order-reference">Order {order.orderNumber}</p>
      </div>
      <section className="order-detail-card">
        <div className="order-status-heading">
          <div>
            <span className="eyebrow">Current status</span>
            <strong className="status-pill">{order.status}</strong>
          </div>
          {order.trackingNumber && (
            <div>
              <span className="eyebrow">Tracking number</span>
              <strong>{order.trackingNumber}</strong>
            </div>
          )}
        </div>
        <h2>A little more about your order</h2>
        <div className="order-detail-items">
          {order.items.map((item) => (
            <div key={`${item.slug}-${item.quantity}`}>
              <span>{item.name} × {item.quantity}</span>
              <strong>{currency.format(item.unitPrice * item.quantity)}</strong>
            </div>
          ))}
        </div>
        <div className="summary-total"><span>Total paid (mock)</span><strong>{currency.format(order.total)}</strong></div>
        <div className="shipping-address">
          <span className="eyebrow">Sending to</span>
          <p>
            {order.shippingAddress.fullName}<br />
            {order.shippingAddress.addressLine1}<br />
            {order.shippingAddress.addressLine2 && <>{order.shippingAddress.addressLine2}<br /></>}
            {order.shippingAddress.city}, {order.shippingAddress.region} {order.shippingAddress.postalCode}<br />
            {order.shippingAddress.country}
          </p>
        </div>
      </section>
      <Link className="text-link back-orders-link" to="/orders">Back to your orders</Link>
    </main>
  );
}
