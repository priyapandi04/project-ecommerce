import { useEffect, useState } from "react";
import { BrowserRouter, Link, Route, Routes, useNavigate } from "react-router-dom";
import Icon from "./components/Icon.jsx";
import SiteFooter from "./components/SiteFooter.jsx";
import SiteHeader from "./components/SiteHeader.jsx";
import RouteGuard from "./components/RouteGuard.jsx";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { CartProvider, useCart } from "./context/CartContext.jsx";
import api, { getErrorMessage } from "./lib/api.js";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import CartPage from "./pages/CartPage.jsx";
import CheckoutPage from "./pages/CheckoutPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import OrderDetailPage from "./pages/OrderDetailPage.jsx";
import OrdersPage from "./pages/OrdersPage.jsx";
import ProductDetailPage from "./pages/ProductDetailPage.jsx";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function ProductCard({ product, onAddToCart }) {
  const [favorite, setFavorite] = useState(false);

  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <Link to={`/products/${product.slug}`} aria-label={`View ${product.name}`}>
          <img className="product-image" src={product.image} alt={product.imageAlt} loading="lazy" />
        </Link>
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <button
          className={`favorite-button${favorite ? " is-favorite" : ""}`}
          type="button"
          aria-label={favorite ? `Remove ${product.name} from favorites` : `Add ${product.name} to favorites`}
          aria-pressed={favorite}
          onClick={() => setFavorite(!favorite)}
        >
          <Icon name="heart" size={19} />
        </button>
        <button className="quick-add" type="button" onClick={() => onAddToCart(product)}>
          Add to bag <span aria-hidden="true">+</span>
        </button>
      </div>
      <div className="product-meta">
        <div>
          <h3>{product.name}</h3>
          <p>{product.description}</p>
        </div>
        <strong>{currency.format(product.price)}</strong>
      </div>
      <div className="product-rating" aria-label={`${product.rating} out of 5 stars`}>
        <Icon name="star" size={13} />
        <span>{product.rating}</span>
      </div>
    </article>
  );
}

function StorefrontPage({ search, onSearchChange }) {
  const [categoryItems, setCategoryItems] = useState([]);
  const [productItems, setProductItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [productCount, setProductCount] = useState(0);
  const [notice, setNotice] = useState("");
  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api.get("/categories")
      .then((response) => {
        if (active) setCategoryItems(response.data.data);
      })
      .catch((error) => {
        if (active) setCatalogError(getErrorMessage(error));
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const sortMap = {
      featured: "featured",
      "price-low": "price_asc",
      "price-high": "price_desc",
      rating: "rating",
    };
    const params = {
      sort: sortMap[sortBy],
      limit: 50,
    };
    if (search.trim()) params.search = search.trim();
    if (activeCategory !== "all") params.category = activeCategory;

    setLoadingProducts(true);
    setCatalogError("");
    api.get("/products", { params })
      .then((response) => {
        if (!active) return;
        const products = response.data.data.map((product) => {
          const image = product.images?.[0];
          return {
            ...product,
            id: product._id,
            image: image?.url || "",
            imageAlt: image?.alt || product.name,
            category: product.category?.name || "",
            rating: product.ratingAverage || 0,
          };
        });
        setProductItems(products);
        setProductCount(response.data.pagination.totalItems);
      })
      .catch((error) => {
        if (active) setCatalogError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, [activeCategory, search, sortBy]);

  async function addToCart(product) {
    if (!user) {
      setNotice("Sign in to add items to your bag.");
      navigate("/login", { state: { from: { pathname: "/" } } });
      return;
    }

    try {
      await addItem(product._id, 1);
      setNotice(`${product.name} was added to your bag.`);
    } catch (error) {
      setNotice(getErrorMessage(error));
    }
  }

  return (
      <main>
        <section className="hero page-width" aria-labelledby="hero-heading">
          <img
            className="hero-image"
            src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=2400&q=90"
            alt=""
          />
          <div className="hero-shade" />
          <div className="hero-content">
            <p className="eyebrow hero-eyebrow">A slower kind of everyday</p>
            <h1 id="hero-heading">Good things<br />for every day.</h1>
            <p className="hero-copy">
              Thoughtful pieces for the spaces you make, the moments you keep, and everything in between.
            </p>
            <a className="button button-light" href="#shop">
              Find your everyday <Icon name="arrow" size={17} />
            </a>
          </div>
          <span className="hero-note">Made with intention. Kept for a while.</span>
        </section>

        <section className="category-section page-width" id="categories">
          <div className="section-heading">
            <div>
              <p className="eyebrow">A few good places to start</p>
              <h2>Find your kind of good.</h2>
            </div>
            <a className="text-link" href="#shop">
              Explore everything <Icon name="arrow" size={16} />
            </a>
          </div>
          <div className="category-grid">
            {categoryItems.map((category, index) => (
              <button
                className="category-card"
                type="button"
                key={category.name}
                onClick={() => {
                  setActiveCategory(category.slug);
                  document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <img src={category.image} alt="" loading="lazy" />
                <span className="category-number">0{index + 1}</span>
                <span className="category-info">
                  <strong>{category.name}</strong>
                  <span>{category.description}</span>
                </span>
                <span className="category-arrow" aria-hidden="true"><Icon name="arrow" size={18} /></span>
              </button>
            ))}
          </div>
        </section>

        <section className="featured-section" id="shop">
          <div className="page-width">
            <div className="section-heading featured-heading">
              <div>
                <p className="eyebrow">Considered, not complicated</p>
                <h2>The things you’ll reach for.</h2>
              </div>
              <label className="sort-control">
                <span>Sort by</span>
                <select aria-label="Sort products" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                  <option value="featured">Featured</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                  <option value="rating">Top rated</option>
                </select>
              </label>
            </div>
            <div className="filter-row" aria-label="Filter products by category">
              {[
                { label: "All", slug: "all" },
                ...categoryItems.map((category) => ({ label: category.name, slug: category.slug })),
              ].map((category) => (
                <button
                  type="button"
                  className={`filter-chip${activeCategory === category.slug ? " is-active" : ""}`}
                  key={category.slug}
                  aria-pressed={activeCategory === category.slug}
                  onClick={() => setActiveCategory(category.slug)}
                >
                  {category.label}
                </button>
              ))}
              <span className="result-count">{productCount} thoughtfully picked things</span>
            </div>
            {notice && <p className="inline-notice" role="status">{notice}</p>}
            {catalogError ? (
              <div className="empty-results" role="alert">
                <p className="eyebrow">A small pause</p>
                <h3>We couldn’t load the shop.</h3>
                <p>{catalogError}</p>
                <button className="button button-dark" type="button" onClick={() => window.location.reload()}>
                  Try again
                </button>
              </div>
            ) : loadingProducts ? (
              <p className="page-message" role="status">Gathering a few good things…</p>
            ) : productItems.length > 0 ? (
              <div className="product-grid">
                {productItems.map((product) => (
                  <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
                ))}
              </div>
            ) : (
              <div className="empty-results">
                <p className="eyebrow">Nothing here just yet</p>
                <h3>We couldn’t find that one.</h3>
                <p>Try another search or take a look at everything we’ve gathered.</p>
                <button className="button button-dark" type="button" onClick={() => { navigate("/"); onSearchChange(""); setActiveCategory("all"); }}>
                  Show me everything <Icon name="arrow" size={17} />
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="story-section page-width" id="story">
          <div className="story-image-wrap">
            <img
              src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85"
              alt="Warm, thoughtfully furnished living space"
              loading="lazy"
            />
            <span className="story-image-caption">Good things, made to be lived with.</span>
          </div>
          <div className="story-copy">
            <p className="eyebrow">A little more meaning</p>
            <h2>Less, but a little more lovely.</h2>
            <p>
              We believe the everyday deserves a bit of thought. So we look for useful things, made with care, that feel right today and still feel right tomorrow.
            </p>
            <a className="text-link" href="#shop">
              A note from us <Icon name="arrow" size={16} />
            </a>
          </div>
        </section>

        <section className="newsletter">
          <div className="newsletter-inner page-width">
            <div>
              <p className="eyebrow">A good note, now and then</p>
              <h2>A little more good in your inbox.</h2>
              <p>New finds, thoughtful stories, and 10% off your first order.</p>
            </div>
            <form className="newsletter-form" onSubmit={(event) => { event.preventDefault(); setNotice("Newsletter sign-up will be available soon."); }}>
              <label className="sr-only" htmlFor="newsletter-email">Email address</label>
              <input id="newsletter-email" type="email" placeholder="Your email address" required />
              <button type="submit" aria-label="Subscribe to newsletter"><Icon name="arrow" size={19} /></button>
            </form>
          </div>
        </section>
      </main>
  );
}

function AppShell() {
  const [search, setSearch] = useState("");
  const { error: authError } = useAuth();
  const { error: cartError } = useCart();

  return (
    <div id="top">
      <SiteHeader search={search} onSearchChange={setSearch} />
      {(authError || cartError) && (
        <p className="api-warning" role="alert">{authError || cartError}</p>
      )}
      <Routes>
        <Route path="/" element={<StorefrontPage search={search} onSearchChange={setSearch} />} />
        <Route path="/products/:slug" element={<ProductDetailPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route
          path="/cart"
          element={<RouteGuard><CartPage /></RouteGuard>}
        />
        <Route
          path="/checkout"
          element={<RouteGuard><CheckoutPage /></RouteGuard>}
        />
        <Route
          path="/orders"
          element={<RouteGuard><OrdersPage /></RouteGuard>}
        />
        <Route
          path="/orders/:orderNumber"
          element={<RouteGuard><OrderDetailPage /></RouteGuard>}
        />
        <Route
          path="/admin"
          element={<RouteGuard adminOnly><AdminDashboard /></RouteGuard>}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <SiteFooter />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
