import { useCallback, useEffect, useState } from "react";
import api, { getErrorMessage } from "../lib/api.js";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const emptyProduct = {
  name: "",
  slug: "",
  description: "",
  price: "",
  categoryId: "",
  imageUrl: "",
  imageAlt: "",
  inventory: "",
  badge: "",
  isFeatured: false,
};

const emptyCategory = {
  name: "",
  slug: "",
  description: "",
  image: "",
  sortOrder: 0,
};

const nextOrderStatuses = {
  pending: ["paid", "cancelled"],
  paid: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);
  const [editingProductId, setEditingProductId] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState("");
  const [orderEdits, setOrderEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [overviewResponse, productResponse, categoryResponse, orderResponse] =
        await Promise.all([
          api.get("/admin/overview"),
          api.get("/admin/products", { params: { includeInactive: "true", limit: 50 } }),
          api.get("/admin/categories"),
          api.get("/admin/orders", { params: { limit: 20 } }),
        ]);
      setOverview(overviewResponse.data.data);
      setProducts(productResponse.data.data);
      setCategories(categoryResponse.data.data);
      setOrders(orderResponse.data.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function submitProduct(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const body = {
      name: productForm.name,
      slug: productForm.slug,
      description: productForm.description,
      price: Number(productForm.price),
      categoryId: productForm.categoryId,
      images: [{ url: productForm.imageUrl, alt: productForm.imageAlt }],
      inventory: Number(productForm.inventory),
      badge: productForm.badge,
      isFeatured: productForm.isFeatured,
    };

    try {
      if (editingProductId) {
        await api.patch(`/admin/products/${editingProductId}`, body);
      } else {
        await api.post("/admin/products", body);
      }
      setProductForm(emptyProduct);
      setEditingProductId("");
      setNotice(editingProductId ? "Product updated." : "Product created.");
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  function editProduct(product) {
    setEditingProductId(product._id);
    setProductForm({
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price,
      categoryId: product.category?._id || "",
      imageUrl: product.images?.[0]?.url || "",
      imageAlt: product.images?.[0]?.alt || "",
      inventory: product.inventory,
      badge: product.badge || "",
      isFeatured: product.isFeatured,
    });
    document.getElementById("admin-product-form")?.scrollIntoView({ behavior: "smooth" });
  }

  async function submitCategory(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      if (editingCategoryId) {
        await api.patch(`/admin/categories/${editingCategoryId}`, categoryForm);
      } else {
        await api.post("/admin/categories", categoryForm);
      }
      setCategoryForm(emptyCategory);
      setEditingCategoryId("");
      setNotice(editingCategoryId ? "Category updated." : "Category created.");
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function archiveCategory(category) {
    if (!window.confirm(`Archive ${category.name} and its products?`)) return;
    setError("");
    try {
      await api.delete(`/admin/categories/${category._id}`);
      setNotice("Category and its products were archived.");
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function restoreCategory(category) {
    setError("");
    try {
      await api.patch(`/admin/categories/${category._id}`, { isActive: true });
      setNotice("Category restored. Restore its products separately if needed.");
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function saveInventory(product, inventory) {
    setError("");
    try {
      await api.patch(`/admin/products/${product._id}/inventory`, {
        inventory: Number(inventory),
      });
      setNotice(`Inventory updated for ${product.name}.`);
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function toggleProduct(product) {
    setError("");
    try {
      await api.patch(`/admin/products/${product._id}`, { isActive: !product.isActive });
      setNotice(product.isActive ? "Product archived." : "Product restored.");
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function updateOrder(order) {
    const edit = orderEdits[order.orderNumber] || {};
    if (!edit.status) return;
    setError("");
    try {
      await api.patch(`/admin/orders/${order.orderNumber}`, {
        status: edit.status,
        ...(edit.trackingNumber ? { trackingNumber: edit.trackingNumber } : {}),
      });
      setNotice(`Order ${order.orderNumber} updated.`);
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  if (loading) {
    return <p className="page-message" role="status">Opening the dashboard…</p>;
  }

  return (
    <main className="page-width commerce-page admin-page">
      <div className="page-heading">
        <p className="eyebrow">Morrow shop management</p>
        <h1>Good morning, admin.</h1>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="inline-notice" role="status">{notice}</p>}
      {overview && (
        <section className="admin-stats" aria-label="Store overview">
          {[
            ["Paid sales", currency.format(overview.paidSales)],
            ["Orders", overview.orderCount],
            ["Products", overview.productCount],
            ["Categories", overview.categoryCount],
            ["Customers", overview.customerCount],
            ["Low stock", overview.lowInventoryCount],
          ].map(([label, value]) => (
            <article className="admin-stat" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </article>
          ))}
        </section>
      )}

      <section className="admin-section" id="admin-product-form">
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">{editingProductId ? "Make a thoughtful change" : "Add to the collection"}</p>
            <h2>{editingProductId ? "Edit product." : "New product."}</h2>
          </div>
          {editingProductId && (
            <button type="button" className="text-button" onClick={() => { setEditingProductId(""); setProductForm(emptyProduct); }}>
              Cancel edit
            </button>
          )}
        </div>
        <form className="admin-form" onSubmit={submitProduct}>
          <label>
            Product name
            <input required maxLength={160} value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} />
          </label>
          <label>
            Slug
            <input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={productForm.slug} onChange={(event) => setProductForm({ ...productForm, slug: event.target.value })} />
          </label>
          <label className="wide-field">
            Description
            <textarea required maxLength={4000} rows={3} value={productForm.description} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} />
          </label>
          <label>
            Price
            <input required type="number" min="0" step="0.01" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} />
          </label>
          <label>
            Category
            <select required value={productForm.categoryId} onChange={(event) => setProductForm({ ...productForm, categoryId: event.target.value })}>
              <option value="">Choose one</option>
              {categories.filter((category) => category.isActive).map((category) => (
                <option key={category._id} value={category._id}>{category.name}</option>
              ))}
            </select>
          </label>
          <label>
            Image URL
            <input required type="url" value={productForm.imageUrl} onChange={(event) => setProductForm({ ...productForm, imageUrl: event.target.value })} />
          </label>
          <label>
            Image description
            <input maxLength={200} value={productForm.imageAlt} onChange={(event) => setProductForm({ ...productForm, imageAlt: event.target.value })} />
          </label>
          <label>
            Inventory
            <input required type="number" min="0" step="1" value={productForm.inventory} onChange={(event) => setProductForm({ ...productForm, inventory: event.target.value })} />
          </label>
          <label>
            Badge
            <input maxLength={40} value={productForm.badge} onChange={(event) => setProductForm({ ...productForm, badge: event.target.value })} />
          </label>
          <label className="check-field">
            <input type="checkbox" checked={productForm.isFeatured} onChange={(event) => setProductForm({ ...productForm, isFeatured: event.target.checked })} />
            Feature on the homepage
          </label>
          <button className="button button-dark admin-submit" type="submit" disabled={saving}>
            {saving ? "Saving…" : editingProductId ? "Save product" : "Add product"}
          </button>
        </form>
      </section>

      <section className="admin-section">
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">Keep the shelves in order</p>
            <h2>Products & inventory.</h2>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Product</th><th>Price</th><th>Stock</th><th>Visibility</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product._id}>
                  <td><strong>{product.name}</strong><span>{product.category?.name}</span></td>
                  <td>{currency.format(product.price)}</td>
                  <td>
                    <input
                      key={`${product._id}-${product.inventory}`}
                      className="inventory-input"
                      aria-label={`${product.name} inventory`}
                      type="number"
                      min="0"
                      defaultValue={product.inventory}
                      onBlur={(event) => {
                        if (Number(event.target.value) !== product.inventory) {
                          saveInventory(product, event.target.value);
                        }
                      }}
                    />
                  </td>
                  <td><span className={`status-pill${product.isActive ? "" : " is-muted"}`}>{product.isActive ? "Active" : "Archived"}</span></td>
                  <td className="table-actions">
                    <button className="text-button" type="button" onClick={() => editProduct(product)}>Edit</button>
                    <button className="text-button" type="button" onClick={() => toggleProduct(product)}>
                      {product.isActive ? "Archive" : "Restore"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-section">
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">{editingCategoryId ? "Update collection details" : "Organize the good things"}</p>
            <h2>{editingCategoryId ? "Edit category." : "Categories."}</h2>
          </div>
        </div>
        <form className="admin-form category-admin-form" onSubmit={submitCategory}>
          <label>Category name<input required value={categoryForm.name} onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })} /></label>
          <label>Slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={categoryForm.slug} onChange={(event) => setCategoryForm({ ...categoryForm, slug: event.target.value })} /></label>
          <label>Description<input value={categoryForm.description} onChange={(event) => setCategoryForm({ ...categoryForm, description: event.target.value })} /></label>
          <label>Image URL<input type="url" value={categoryForm.image} onChange={(event) => setCategoryForm({ ...categoryForm, image: event.target.value })} /></label>
          <button className="button button-dark admin-submit" type="submit" disabled={saving}>{editingCategoryId ? "Save category" : "Add category"}</button>
        </form>
        <div className="admin-category-list">
          {categories.map((category) => (
            <div className="admin-category-row" key={category._id}>
              <span><strong>{category.name}</strong><small>/{category.slug} · {category.isActive ? "Active" : "Archived"}</small></span>
              <div className="table-actions">
                <button className="text-button" type="button" onClick={() => {
                  setEditingCategoryId(category._id);
                  setCategoryForm({
                    name: category.name,
                    slug: category.slug,
                    description: category.description || "",
                    image: category.image || "",
                    sortOrder: category.sortOrder || 0,
                  });
                }}>Edit</button>
                {category.isActive ? (
                  <button className="text-button" type="button" onClick={() => archiveCategory(category)}>Archive</button>
                ) : (
                  <button className="text-button" type="button" onClick={() => restoreCategory(category)}>Restore</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-section">
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">Packaged with care</p>
            <h2>Recent orders.</h2>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table admin-orders-table">
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Total</th><th>Update status</th></tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const edit = orderEdits[order.orderNumber] || {};
                const statuses = nextOrderStatuses[order.status] || [];
                return (
                  <tr key={order._id}>
                    <td><strong>{order.orderNumber}</strong><span>{new Date(order.createdAt).toLocaleDateString()}</span></td>
                    <td><strong>{order.user?.name || "Customer"}</strong><span>{order.user?.email}</span></td>
                    <td>{currency.format(order.total)}</td>
                    <td>
                      {statuses.length === 0 ? (
                        <span className="status-pill">{order.status}</span>
                      ) : (
                        <div className="order-admin-controls">
                          <select
                            aria-label={`Next status for ${order.orderNumber}`}
                            value={edit.status || ""}
                            onChange={(event) => setOrderEdits({
                              ...orderEdits,
                              [order.orderNumber]: { ...edit, status: event.target.value },
                            })}
                          >
                            <option value="">Choose status</option>
                            {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                          </select>
                          {(edit.status === "shipped" || order.status === "shipped") && (
                            <input
                              aria-label={`Tracking number for ${order.orderNumber}`}
                              placeholder="Tracking number"
                              value={edit.trackingNumber ?? order.trackingNumber ?? ""}
                              onChange={(event) => setOrderEdits({
                                ...orderEdits,
                                [order.orderNumber]: { ...edit, trackingNumber: event.target.value },
                              })}
                            />
                          )}
                          <button
                            className="text-button"
                            type="button"
                            disabled={!edit.status}
                            onClick={() => updateOrder(order)}
                          >
                            Update
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
