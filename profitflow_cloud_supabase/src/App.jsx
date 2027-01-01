import { Link as LinkIcon } from "lucide-react";
import { figures } from "./figures.mjs";
import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { supabase } from "./supabaseClient";
import {
  BarChart3,
  Boxes,
  Clipboard,
  Download,
  Plus,
  PlusCircle,
  Receipt,
  Search,
  Trash2,
  Barcode,
  FileSignature,
  Mail,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Banknote,
  ArrowRight,
  RefreshCcw,
  Eye,
  EyeOff,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import "./styles.css";

const BRAND = "ProfitsPilot";
const Owner = React.lazy(() => import("./Owner"));

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            background: "#08111f",
            color: "white",
            padding: "32px",
          }}
        >
          <div
            style={{
              maxWidth: "720px",
              background: "rgba(255,255,255,.08)",
              border: "1px solid rgba(255,255,255,.16)",
              borderRadius: "24px",
              padding: "28px",
            }}
          >
            <h1>ProfitsPilot could not load</h1>
            <p style={{ color: "#cbd5e1" }}>
              {String(this.state.error?.message || this.state.error)}
            </p>
            <button
              onClick={() => location.reload()}
              style={{
                padding: "12px 18px",
                borderRadius: "12px",
                border: 0,
                background: "#2563eb",
                color: "white",
              }}
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const GLOBAL_PAYMENT_SETTINGS = {
  paypal_email: "",
  paypal_link: "",
  account_name: "",
  bank_name: "",
  sort_code: "",
  account_number: "",
};
function publicPaymentSettings(paymentSettings) {
  const p = paymentSettings || {};
  return {
    paypal_email: p.paypal_email || GLOBAL_PAYMENT_SETTINGS.paypal_email,
    paypal_link: p.paypal_link || GLOBAL_PAYMENT_SETTINGS.paypal_link,
    account_name: p.account_name || GLOBAL_PAYMENT_SETTINGS.account_name,
    bank_name: p.bank_name || GLOBAL_PAYMENT_SETTINGS.bank_name,
    sort_code: p.sort_code || GLOBAL_PAYMENT_SETTINGS.sort_code,
    account_number: p.account_number || GLOBAL_PAYMENT_SETTINGS.account_number,
  };
}

function today(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function copyText(text) {
  navigator.clipboard?.writeText(String(text || ""));
}
function smoothScrollTop() {
  try {
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch {
    window.scrollTo(0, 0);
  }
}

function money(n, currency = "GBP") {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: ["USD", "EUR", "GBP"].includes(currency) ? currency : "GBP",
  }).format(Number(n || 0));
}
function initials(name = "ProfitsPilot") {
  return (
    String(name)
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "PP"
  );
}
function titleCase(v = "") {
  return String(v).charAt(0).toUpperCase() + String(v).slice(1).toLowerCase();
}
function makeToastId() {
  return window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : String(Date.now()) + Math.random();
}
const canAddRole = (role) => ["owner", "admin", "staff"].includes(role);
const canDeleteRole = (role) => ["owner", "admin"].includes(role);
const canManageTeamRole = (role) => ["owner", "admin"].includes(role);

const PLAN_LIMITS = {
  free: {
    label: "Free",
    maxProducts: 25,
    maxMembers: 3,
    analytics: false,
    pdf: false,
    customers: false,
    store: false,
    integrations: false,
    ai: false,
  },
  pro: {
    label: "Pro",
    maxProducts: 500,
    maxMembers: 10,
    analytics: true,
    pdf: true,
    customers: true,
    store: true,
    integrations: true,
    ai: false,
  },
  business: {
    label: "Business",
    maxProducts: 99999,
    maxMembers: 99999,
    analytics: true,
    pdf: true,
    customers: true,
    store: true,
    integrations: true,
    ai: true,
  },
};

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initialMode, modeForLogin] = useState("login");
  const [showLanding, setShowLanding] = useState(true);
  const [storeSlug, setStoreSlug] = useState("");
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    document.title = BRAND;
    const parts = window.location.pathname.split("/").filter(Boolean);
    if (parts[0] === "store" && parts[1]) setStoreSlug(parts[1]);

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) setAuthError("Unable to check your session. Please retry.");
        setSession(data?.session || null);
        setLoading(false);
      })
      .catch(() => {
        setAuthError("Unable to connect. Please retry.");
        setLoading(false);
      });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) =>
      setSession(session),
    );
    return () => subscription.unsubscribe();
  }, []);

  if (storeSlug) return <PublicStore slug={storeSlug} />;
  if (loading)
    return (
      <main className="loading-screen">
        <p>Loading {BRAND}...</p>
      </main>
    );
  if (authError && !session)
    return (
      <main className="loading-screen">
        <section className="card">
          <h2>Connection issue</h2>
          <p>{authError}</p>
          <button onClick={() => location.reload()}>Try again</button>
        </section>
      </main>
    );
  if (!session)
    return showLanding ? (
      <LandingPage
        onLogin={(m) => {
          modeForLogin(m);
          setShowLanding(false);
          smoothScrollTop();
        }}
      />
    ) : (
      <Auth initialMode={initialMode} onBack={() => setShowLanding(true)} />
    );
  return <DashboardApp key={session.user.id} user={session.user} />;
}

function Mark() {
  return (
    <span className="mark">
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <path d="M4 12 26 4 18 27 14 17 4 12Z" fill="currentColor" />
        <path d="M14 17 26 4" stroke="var(--primary)" strokeWidth="2" />
      </svg>
    </span>
  );
}

function Brand() {
  return (
    <span className="brand">
      <Mark />
      ProfitsPilot
    </span>
  );
}
function Calculator() {
  const [f, set] = useState({
    sale_price: 85,
    pp_unit_cost: 32,
    fees: 6.5,
    shipping: 4,
  });
  const n = figures([{ ...f, quantity: 1 }], []);
  return (
    <div className="receipt">
      <div className="row">
        <b>Sale calculator</b>
        <span>01 / GBP</span>
      </div>
      {Object.entries({
        sale_price: "Selling price",
        pp_unit_cost: "Item cost",
        fees: "Selling fees",
        shipping: "Postage",
      }).map(([k, v]) => (
        <label key={k}>
          {v}
          <span>
            £{" "}
            <input
              type="number"
              min="0"
              step="0.01"
              value={f[k]}
              onChange={(e) => set({ ...f, [k]: e.target.value })}
            />
          </span>
        </label>
      ))}
      <div aria-live="polite">
        {Object.values(f).some(
          (v) => v === "" || v < 0 || !Number.isFinite(+v),
        ) ? (
          "Enter a non-negative amount in each field."
        ) : (
          <>
            <div className="row">
              Profit per sale{" "}
              <b>{n.revenue > 0 ? n.margin.toFixed(1) + "% margin" : "—"}</b>
            </div>
            <strong>{money(n.profit)}</strong>
          </>
        )}
      </div>
    </div>
  );
}
function LandingPage({ onLogin }) {
  const start = () => onLogin("signup");
  return (
    <div className="site">
      <nav className="row">
        <Brand />
        <div className="tools">
          <a href="#pricing">Pricing</a>
          <button className="secondary" onClick={() => onLogin("login")}>
            Sign in <ArrowRight size={16} />
          </button>
        </div>
      </nav>
      <section className="lead">
        <div>
          <small>INVENTORY & PROFIT TRACKING</small>
          <h1>
            Sold it.
            <br />
            What did
            <br />
            you <i>keep?</i>
          </h1>
          <p>
            Track stock, record sales and see your profit after costs, fees and
            postage.
          </p>
          <button onClick={start}>
            Start free <ArrowRight size={19} />
          </button>
        </div>
        <div className="desk">
          <Calculator />
          <small>Try your own numbers · Nothing is saved</small>
        </div>
      </section>
      <div className="steps">
        {[
          [
            Boxes,
            "Track your stock",
            "Find items by name or barcode and spot low stock before you sell out.",
          ],
          [
            Receipt,
            "Log a sale",
            "Choose an item, enter the sale price and check your profit. Stock updates when you save.",
          ],
          [
            BarChart3,
            "Close the month",
            "Check expenses against sales and download the figures as a CSV.",
          ],
        ].map(([Icon, t, d]) => (
          <div key={t}>
            <Icon />
            <h2>{t}</h2>
            <p>{d}</p>
          </div>
        ))}
      </div>
      <section id="pricing">
        <h2>Plans for your shop</h2>
        <PricingCards
          publicMode
          onFree={start}
          onPro={start}
          onBusiness={start}
        />
      </section>
      <footer className="row">
        <Brand />
        <button className="plain" onClick={() => onLogin("login")}>
          Sign in →
        </button>
      </footer>
    </div>
  );
}
function Auth({ onBack, initialMode }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function signUp() {
    setErr("");
    setMsg("");
    if (!email.trim() || password.length < 6) {
      setErr("Enter an email and a password with at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      if (error) setErr(error.message);
      else
        setMsg(
          "Account created. Check your email if confirmation is required.",
        );
    } catch {
      setErr("Could not connect. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signIn() {
    setErr("");
    setMsg("");
    if (!email.trim() || !password) {
      setErr("Enter your email and password.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) setErr(error.message);
    } catch {
      setErr("Could not connect. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <button className="auth-back" onClick={onBack}>
          ← Back
        </button>
        <div className="auth-copy">
          <Brand />
          <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        </div>
        {err && <p className="error">{err}</p>}
        {msg && <p className="success">{msg}</p>}

        <form
          className="auth-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) mode === "login" ? signIn() : signUp();
          }}
        >
          <label htmlFor="auth-email">Email address</label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label htmlFor="auth-password">Password</label>
          <div className="password-field">
            <input
              id="auth-password"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              required
              placeholder="Your password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="icon-button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {mode === "login" ? (
            <button type="submit" className="wide-button" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          ) : (
            <button type="submit" className="wide-button" disabled={busy}>
              {busy ? "Creating account…" : "Create account"}
            </button>
          )}
        </form>

        <p className="auth-small">
          {mode === "login"
            ? "New to ProfitsPilot?"
            : "Already have an account?"}{" "}
          <button
            onClick={() => {
              setErr("");
              setMsg("");
              setMode(mode === "login" ? "signup" : "login");
            }}
          >
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </section>
    </main>
  );
}

function encodeInvoiceData(invoice) {
  try {
    return btoa(unescape(encodeURIComponent(JSON.stringify(invoice))));
  } catch {
    return "";
  }
}

function decodeInvoiceData(raw) {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(raw))));
  } catch {
    return null;
  }
}

function monthKey(date) {
  return String(date || "").slice(0, 7);
}

async function allRecords(table, id) {
  let data = [];
  for (let start = 0; ; start += 500) {
    const r = await supabase
      .from(table)
      .select("*")
      .eq("business_id", id)
      .order("created_at", { ascending: false })
      .order("id")
      .range(start, start + 499);
    if (r.error) return r;
    data.push(...r.data);
    if (r.data.length < 500) return { data };
  }
}
const Notice = React.createContext([]);
function DashboardApp({ user }) {
  const [focusId, focusRecord] = useState("");
  const [page, setPageState] = useState("dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [needsBusiness, setNeedsBusiness] = useState(false);
  const [loadWarning, setLoadWarning] = useState("");
  function setPage(next, record = "") {
    if (next === "owner" && location.hash !== "#owner")
      history.pushState(null, "", "#owner");
    if (next !== "owner" && location.hash === "#owner")
      history.replaceState(null, "", location.pathname + location.search);
    focusRecord(record);
    setPageState(next);
    setMobileMenu(false);
    smoothScrollTop();
  }
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [costs, setCosts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [paymentSettings, setPaymentSettings] = useState(null);

  const [recurringExpenses, setRecurringExpenses] = useState([]);
  const [stockMovements, setStockMovements] = useState([]);

  const [activity, setActivity] = useState([]);
  const [business, setBusiness] = useState(null);
  const [myRole, setMyRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState(
    localStorage.getItem("profitspilot-theme") || "light",
  );
  const [toasts, setToasts] = useState([]);

  const [isFounder, allowOwner] = useState(false);
  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const { data, error } = await supabase.rpc("pp_is_site_owner");
        if (active) allowOwner(!error && data === true);
      } catch {
        if (active) allowOwner(false);
      }
    }
    check();
    window.addEventListener("focus", check);
    return () => {
      active = false;
      window.removeEventListener("focus", check);
    };
  }, [user.id]);
  useEffect(() => {
    if (!isFounder) return;
    const route = () => {
      if (location.hash === "#owner") setPage("owner");
      else if (location.hash === "") setPage("dashboard");
    };
    if (location.hash === "#owner") route();
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, [isFounder]);
  const planKey = isFounder ? "business" : business?.plan || "free";
  const plan = PLAN_LIMITS[planKey] || PLAN_LIMITS.free;

  useEffect(() => {
    document.body.dataset.theme = theme;
    localStorage.setItem("profitspilot-theme", theme);
  }, [theme]);
  function notify(message, type = "success") {
    const id = makeToastId();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }

  async function writeActivity(action, details) {
    if (!business?.id) return;
    await supabase.rpc("log_activity", {
      target_business_id: business.id,
      action_text: action,
      details_text: details,
    });
  }

  async function acceptInviteFromUrl() {
    const url = new URL(window.location.href);
    const inviteToken = url.searchParams.get("invite");
    if (!inviteToken) return;
    const result = await supabase.rpc("accept_business_invite", {
      invite_token: inviteToken,
    });
    if (result.error) notify(result.error.message, "error");
    else notify(result.data || "Invite accepted.");
    url.searchParams.delete("invite");
    window.history.replaceState({}, "", url.toString());
  }

  async function loadData() {
    setLoading(true);
    setError("");
    setNeedsBusiness(false);
    setLoadWarning("");
    await acceptInviteFromUrl();

    const membership = await supabase
      .from("business_members")
      .select("business_id,role")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();
    if (membership.error) {
      setError("Could not load your business membership.");
      setLoading(false);
      return;
    }
    if (!membership.data?.business_id) {
      setNeedsBusiness(true);
      setBusiness(null);
      setProducts([]);
      setOrders([]);
      setCosts([]);
      setCustomers([]);
      setActivity([]);
      setError(
        "You are not part of a business yet. Create your own business to start using ProfitsPilot.",
      );
      setLoading(false);
      return;
    }

    setMyRole(membership.data.role);

    const b = await supabase
      .from("businesses")
      .select("id,name,currency,logo_url,description,plan,slug")
      .eq("id", membership.data.business_id)
      .maybeSingle();
    if (b.error) {
      setError("Could not load your business.");
      setLoading(false);
      return;
    }
    if (!b.data) {
      setBusiness(null);
      setError(
        "Your business could not be found. Please retry or contact support.",
      );
      setLoading(false);
      return;
    }

    setBusiness(b.data);
    const [p, o, c, cu, sup, inv, pr, payset, recur, move, a] =
      await Promise.all([
        allRecords("products", b.data.id),
        allRecords("orders", b.data.id),
        allRecords("costs", b.data.id),
        allRecords("customers", b.data.id),
        allRecords("suppliers", b.data.id),
        allRecords("invoices", b.data.id),
        supabase
          .from("payment_requests")
          .select("*")
          .eq("business_id", b.data.id)
          .order("created_at", { ascending: false }),
        membership.data.role === "owner"
          ? supabase
              .from("payment_settings")
              .select("*")
              .eq("business_id", b.data.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        supabase
          .from("recurring_expenses")
          .select("*")
          .eq("business_id", b.data.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("stock_movements")
          .select("*")
          .eq("business_id", b.data.id)
          .order("created_at", { ascending: false })
          .limit(40),
        supabase
          .from("activity_log")
          .select("*")
          .eq("business_id", b.data.id)
          .order("created_at", { ascending: false })
          .limit(12),
      ]);

    if (p.error) console.error(p.error);
    if (o.error) console.error(o.error);
    if (c.error) console.error(c.error);
    if (cu.error) console.error(cu.error);
    if (sup.error) console.error(sup.error);
    if (inv.error) console.error(inv.error);
    if (pr.error) console.error(pr.error);
    if (payset.error) console.error(payset.error);
    if (recur.error) console.error(recur.error);
    if (move.error) console.error(move.error);
    if (a.error) console.error(a.error);
    if (p.error || o.error || c.error) {
      setError(
        "Could not load your business records. Your saved data has not been changed. Please retry.",
      );
      setLoading(false);
      return;
    }
    if (
      [cu, sup, inv, pr, payset, recur, move, a].some((result) => result.error)
    )
      setLoadWarning(
        "Some additional records could not be loaded. Retry before editing affected sections.",
      );
    setProducts(p.data || []);
    setOrders(o.data || []);
    setCosts(c.data || []);
    setCustomers(cu.data || []);
    setSuppliers(sup.data || []);
    setInvoices(inv.data || []);
    setPaymentRequests(pr.data || []);
    setPaymentSettings(payset.data || null);
    setRecurringExpenses(recur.data || []);
    setStockMovements(move.data || []);
    setActivity(a.data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadData().catch(() => {
      setError(
        "Connection interrupted. Your saved records have not been changed.",
      );
      setLoading(false);
    });
  }, [user.id]);

  const stats = useMemo(
    () => ({
      ...figures(orders, costs),
      inventoryValue: products.reduce((s, p) => s + p.stock * p.buy_price, 0),
      lowStock: products.filter((p) => p.stock > 0 && p.stock <= 3),
      outOfStock: products.filter((p) => !p.stock || p.stock < 0),
    }),
    [orders, costs, products],
  );

  const groups = [
    ["dashboard"],
    ["products", "suppliers", "catalogue"],
    ["orders", "customers", "invoices"],
    ["costs", "recurring"],
    ["reports"],
    [
      "settings",
      "team",
      "billing",
      "activity",
      ...(isFounder ? ["owner", "adminPayments"] : []),
    ],
  ];
  const group = groups.find((g) => g.includes(page)) || groups[0];
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) notify(error.message, "error");
  }

  return (
    <Notice.Provider value={toasts}>
      <div className="pp-app">
        <ToastStack toasts={toasts} />
        <div className="mast">
          <div className="row">
            <button className="plain" onClick={() => setPage("dashboard")}>
              <Brand />
            </button>
            <nav>
              {groups.slice(0, 5).map((g) => (
                <button
                  className={group === g ? "current" : ""}
                  key={g[0]}
                  onClick={() => setPage(g[0])}
                >
                  {titles[g[0]]}
                </button>
              ))}
            </nav>
            <div className="tools">
              {isFounder && (
                <button
                  className="ownerShortcut secondary"
                  onClick={() => setPage("owner")}
                  aria-label="Open owner dashboard"
                >
                  <ShieldCheck size={16} />
                  Owner
                </button>
              )}
              <Finder
                {...{ products, orders, customers, isFounder, setPage }}
              />
              <button
                className="secondary"
                aria-label="Account and settings"
                onClick={() => setMobileMenu(true)}
              >
                {initials(business?.name || user.email)}
                <Menu size={16} />
              </button>
            </div>
          </div>
        </div>
        {mobileMenu && (
          <Modal
            title={business?.name || "Account"}
            close={() => setMobileMenu(false)}
          >
            <p>
              {user.email} · {myRole} · {plan.label}
            </p>
            {groups[5].map((id) => (
              <button
                key={id}
                className="secondary row"
                onClick={() => setPage(id)}
              >
                {titles[id]}
                <ChevronRight size={16} />
              </button>
            ))}
            <button
              className="secondary"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? "Light" : "Dark"} mode
            </button>
            <button onClick={signOut}>Sign out</button>
          </Modal>
        )}
        <main>
          {group.length > 1 && !["owner", "adminPayments"].includes(page) && (
            <div className="sub">
              {group.map((id) => (
                <button
                  key={id}
                  className={page === id ? "current" : ""}
                  onClick={() => setPage(id)}
                >
                  {titles[id]}
                </button>
              ))}
            </div>
          )}
          {loadWarning && (
            <p role="alert" className="pp-load-warning">
              {loadWarning}{" "}
              <button className="secondary" onClick={loadData}>
                Retry
              </button>
            </p>
          )}
          {loading ? (
            <div className="skeleton" role="status">
              Loading workspace…
            </div>
          ) : error ? (
            needsBusiness ? (
              <CreateBusiness user={user} reload={loadData} message={error} />
            ) : (
              <section className="card" role="alert">
                <h2>Unable to load workspace</h2>
                <p>{error}</p>
                <button onClick={loadData}>
                  <RefreshCcw size={16} /> Retry
                </button>
              </section>
            )
          ) : (
            <>
              {focusId && !["new", "missing"].includes(focusId) && (
                <div className="row card">
                  Showing search result
                  <button onClick={() => focusRecord("")}>Show all</button>
                </div>
              )}
              {page === "dashboard" && (
                <HomePage
                  user={user}
                  stats={stats}
                  products={products}
                  activity={activity}
                  business={business}
                  plan={plan}
                  orders={orders}
                  costs={costs}
                  setPage={setPage}
                  myRole={myRole}
                />
              )}
              {page === "orders" && (
                <Orders
                  key={focusId}
                  clear={() => focusRecord("")}
                  focusId={focusId}
                  user={user}
                  business={business}
                  myRole={myRole}
                  orders={orders}
                  products={products}
                  customers={customers}
                  reload={loadData}
                  writeActivity={writeActivity}
                  notify={notify}
                  plan={plan}
                />
              )}
              {page === "costs" && (
                <Costs
                  user={user}
                  business={business}
                  myRole={myRole}
                  costs={costs}
                  reload={loadData}
                  writeActivity={writeActivity}
                  notify={notify}
                />
              )}
              {page === "recurring" && (
                <RecurringExpenses
                  user={user}
                  business={business}
                  myRole={myRole}
                  recurringExpenses={recurringExpenses}
                  reload={loadData}
                  writeActivity={writeActivity}
                  notify={notify}
                />
              )}
              {page === "products" && (
                <Products
                  orders={orders}
                  user={user}
                  business={business}
                  myRole={myRole}
                  products={products}
                  focusId={focusId}
                  stockMovements={stockMovements}
                  reload={loadData}
                  writeActivity={writeActivity}
                  notify={notify}
                  plan={plan}
                />
              )}
              {page === "customers" && (
                <Customers
                  setPage={setPage}
                  user={user}
                  business={business}
                  myRole={myRole}
                  customers={customers.filter(
                    (c) => !focusId || c.id === focusId,
                  )}
                  orders={orders}
                  reload={loadData}
                  writeActivity={writeActivity}
                  notify={notify}
                  plan={plan}
                />
              )}
              {page === "suppliers" && (
                <Suppliers
                  user={user}
                  business={business}
                  myRole={myRole}
                  suppliers={suppliers}
                  reload={loadData}
                  writeActivity={writeActivity}
                  notify={notify}
                />
              )}
              {page === "invoices" && (
                <Invoices
                  user={user}
                  business={business}
                  myRole={myRole}
                  invoices={invoices}
                  orders={orders}
                  customers={customers}
                  products={products}
                  reload={loadData}
                  writeActivity={writeActivity}
                  notify={notify}
                  plan={plan}
                  setPage={setPage}
                />
              )}
              {page === "reports" && (
                <Reports
                  orders={orders}
                  costs={costs}
                  products={products}
                  stats={stats}
                  business={business}
                  notify={notify}
                  plan={plan}
                  setPage={setPage}
                />
              )}
              {page === "catalogue" && (
                <Catalogue
                  business={business}
                  products={products}
                  plan={plan}
                  setPage={setPage}
                  notify={notify}
                />
              )}
              {page === "activity" && <ActivityFeed activity={activity} />}
              {page === "billing" && (
                <Billing
                  business={business}
                  myRole={myRole}
                  notify={notify}
                  isFounder={isFounder}
                  paymentRequests={paymentRequests}
                  paymentSettings={paymentSettings}
                  reload={loadData}
                />
              )}
              {isFounder && ["owner", "adminPayments"].includes(page) && (
                <React.Suspense fallback={<p>Loading dashboard…</p>}>
                  <Owner
                    key={page}
                    initial={page === "adminPayments" ? "payments" : "overview"}
                    renderPayments={(rows) => (
                      <AdminPayments
                        business={business}
                        paymentRequests={rows}
                        paymentSettings={paymentSettings}
                        reload={loadData}
                        notify={notify}
                      />
                    )}
                  />
                </React.Suspense>
              )}
              {!isFounder && ["owner", "adminPayments"].includes(page) && (
                <p>Private dashboard unavailable.</p>
              )}
              {page === "team" && (
                <Team business={business} myRole={myRole} notify={notify} />
              )}
              {page === "settings" && (
                <BusinessSettings
                  business={business}
                  myRole={myRole}
                  reload={loadData}
                  writeActivity={writeActivity}
                  notify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>
    </Notice.Provider>
  );
}

const titles = {
  dashboard: "Overview",
  products: "Inventory",
  orders: "Sales",
  costs: "Expenses",
  reports: "Reports",
  customers: "Customers",
  invoices: "Invoices",
  suppliers: "Suppliers",
  catalogue: "Catalogue",
  recurring: "Recurring",
  settings: "Settings",
  billing: "Billing",
  team: "Team",
  activity: "Activity",
  owner: "Owner dashboard",
  adminPayments: "Payments",
};
function ToastStack({ toasts }) {
  return (
    <div className="toast-stack" role="status">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>
          {t.message}
        </div>
      ))}
    </div>
  );
}
function Header({ title, note }) {
  return (
    <header>
      <h1>{title}</h1>
      <p>{note}</p>
    </header>
  );
}
function CreateBusiness({ user, reload, message }) {
  const [name, setName] = useState(""),
    [err, setErr] = useState("");
  async function createBusiness() {
    setErr("");
    if (!name.trim()) {
      setErr("Enter a business name.");
      return;
    }
    const result = await supabase.rpc("create_business_for_current_user", {
      business_name: name.trim(),
    });
    if (result.error) {
      setErr(result.error.message);
      return;
    }
    setName("");
    reload();
  }
  return (
    <section className="card">
      <h2>Create your own business</h2>
      <p>{message || "You are not currently part of a business."}</p>
      {err && <p className="error">{err}</p>}
      <div className="form">
        <input
          placeholder="Business name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button onClick={createBusiness}>Create business</button>
      </div>
    </section>
  );
}

const Plot = React.lazy(() => import("./Plot"));
function HomePage({
  stats,
  products,
  activity,
  business,
  plan,
  orders,
  costs,
  setPage,
  myRole,
  user,
}) {
  const [range, setRange] = useState("30"),
    [from, setFrom] = useState(today(-29)),
    [to, setTo] = useState(today());
  const end = range === "custom" ? to : today(),
    start =
      range === "custom"
        ? from
        : range === "all"
          ? ""
          : today(1 - Number(range));
  const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
  const shift = (d, n) =>
    new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
  const valid = range !== "custom" || (days >= 1 && days <= 3660);
  const filter = (a, k, prior = false) =>
    a.filter(
      (r) =>
        range === "all" ||
        (valid &&
          r[k] >= (prior ? shift(start, -days) : start) &&
          r[k] <= (prior ? shift(start, -1) : end)),
    );
  const sales = filter(orders, "order_date"),
    spend = filter(costs, "cost_date"),
    now = figures(sales, spend),
    prev = figures(
      filter(orders, "order_date", true),
      filter(costs, "cost_date", true),
    );
  const cash = (v) => money(v, business.currency);
  const groups = new Map();
  function bucket(d) {
    if (!groups.has(d)) groups.set(d, [[], []]);
    return groups.get(d);
  }
  sales.forEach((o) => bucket(o.order_date)[0].push(o));
  spend.forEach((c) => bucket(c.cost_date)[1].push(c));
  if (valid && days <= 366)
    for (let i = 0; i < days; i++) bucket(shift(start, i));
  const points = [...groups.keys()]
    .sort()
    .map((date) => ({ date, ...figures(...groups.get(date)) }));
  return (
    <>
      <div className="row heading">
        <h1>Overview</h1>
        <div className="tools">
          {" "}
          <select
            aria-label="Reporting period"
            value={range}
            onChange={(e) => setRange(e.target.value)}
          >
            {[7, 30, 90].map((n) => (
              <option key={n} value={n}>
                Last {n} days
              </option>
            ))}
            <option value="all">All time</option>
            <option value="custom">Custom dates</option>
          </select>
          {canAddRole(myRole) && (
            <button onClick={() => setPage("orders", "new")}>
              <Plus size={16} />
              Record sale
            </button>
          )}
        </div>
      </div>
      {range === "custom" && (
        <div className="tools">
          From{" "}
          <input
            aria-label="From"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />{" "}
          To{" "}
          <input
            aria-label="To"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
      )}
      {!valid ? (
        <p role="alert">Select a valid period of up to 3,660 days.</p>
      ) : (
        <>
          {(now.missing > 0 || (range !== "all" && prev.missing > 0)) && (
            <p className="pp-load-warning">
              <span>
                Missing unit costs · {now.missing} this period
                {range !== "all" && " · " + prev.missing + " previous"}. Profit
                and margin are estimates.
              </span>
              <button onClick={() => setPage("orders", "missing")}>
                Review
              </button>
            </p>
          )}
          <div className="grid">
            {[
              ["Revenue", "revenue"],
              [now.missing ? "Estimated profit" : "Net profit", "profit"],
              ["Expenses", "costTotal"],
              [now.missing ? "Estimated margin" : "Margin", "margin"],
            ].map(([label, k]) => (
              <section key={k} className="stat">
                <span>{label}</span>
                <strong>
                  {k === "margin"
                    ? now.revenue > 0
                      ? now.margin.toFixed(1) + "%"
                      : "—"
                    : cash(now[k])}
                </strong>
                <small>
                  {range === "all"
                    ? "All time"
                    : k === "margin" && (!prev.revenue || !now.revenue)
                      ? "No comparison"
                      : (now[k] > prev[k] ? "+" : "") +
                        (k === "margin"
                          ? (now[k] - prev[k]).toFixed(1) + " pp"
                          : cash(now[k] - prev[k])) +
                        " vs prior period"}
                </small>
              </section>
            ))}
          </div>
          <div className="dashboard-split">
            {
              <section className="card">
                <h2>Performance</h2>
                {sales.length + spend.length ? (
                  <React.Suspense
                    fallback={<div className="pp-empty">Loading chart…</div>}
                  >
                    <Plot
                      data={points}
                      currency={business.currency}
                      money={money}
                    />
                  </React.Suspense>
                ) : (
                  <div className="pp-empty">
                    No transactions in this period.
                  </div>
                )}
                <small>
                  Goods {cash(now.goods)} · Fees & shipping {cash(now.fees)} ·
                  Refunds {cash(now.refunds)}
                </small>
              </section>
            }
            {
              <section className="card">
                <div className="row">
                  <h2>Stock alerts</h2>
                  <button
                    className="secondary"
                    onClick={() => setPage("products")}
                  >
                    View inventory
                  </button>
                </div>
                <p>Current value {cash(stats.inventoryValue)}</p>
                {[...stats.outOfStock, ...stats.lowStock]
                  .slice(0, 5)
                  .map((p) => (
                    <div className="line row" key={p.id}>
                      <b>{p.name}</b>
                      <span className="stock low">{p.stock || 0} left</span>
                    </div>
                  ))}
                {!stats.lowStock.length && !stats.outOfStock.length && (
                  <p>No low stock alerts.</p>
                )}
              </section>
            }
          </div>
          {
            <section className="card">
              <div className="row">
                <h2>Recent sales</h2>
                <button className="plain" onClick={() => setPage("orders")}>
                  All sales →
                </button>
              </div>
              {sales
                .slice()
                .sort((a, b) => b.order_date.localeCompare(a.order_date))
                .slice(0, 5)
                .map((o) => (
                  <button
                    key={o.id}
                    className="line row plain"
                    onClick={() => setPage("orders", o.id)}
                  >
                    <span>
                      {o.product} · {o.quantity}
                    </span>
                    <small>{o.order_date}</small>
                    <b>{cash(o.sale_price - (o.pp_refund || 0))}</b>
                  </button>
                ))}
              {!sales.length && <p>No sales in this period.</p>}
            </section>
          }
        </>
      )}
    </>
  );
}
function Finder({ setPage, products, orders, customers, isFounder }) {
  const [open, toggle] = useState(false),
    [q, query] = useState("");
  useEffect(() => {
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggle(true);
      }
      if (e.key === "Escape") toggle(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const pages = { ...titles };
  if (!isFounder) {
    delete pages.adminPayments;
    delete pages.owner;
  }
  const results = [
    ...Object.entries(pages),
    ...products.map((p) => ["products", p.name + " · " + (p.sku || ""), p.id]),
    ...orders.map((o) => ["orders", o.product + " · " + o.order_date, o.id]),
    ...customers.map((c) => ["customers", c.name + " · " + (c.email || "")]),
  ]
    .filter(([id, t]) => t.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 10);
  const go = (id, record) => {
    setPage(id, record);
    toggle(false);
    query("");
  };
  return (
    <>
      <button
        className="secondary find"
        aria-label="Search workspace"
        onClick={() => toggle(true)}
      >
        <Search size={17} />
        <span>Search · Ctrl K</span>
      </button>
      {open && (
        <Modal title="Search workspace" close={() => toggle(false)}>
          <input
            autoFocus
            placeholder="Search pages, products, sales or customers"
            value={q}
            onChange={(e) => query(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results.length)
                go(results[0][0], results[0][2]);
            }}
          />
          {results.map(([id, t, record], i) => (
            <button
              key={i}
              className="secondary row"
              onClick={() => go(id, record)}
            >
              {t}
              <small>{pages[id]}</small>
            </button>
          ))}
          {!results.length && <p>No matches</p>}
        </Modal>
      )}
    </>
  );
}
function Modal({ title, close, children }) {
  const ref = React.useRef(null);
  useEffect(() => {
    ref.current.showModal();
    ref.current.querySelector("input")?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className="drawer"
      aria-label={title}
    >
      <ToastStack toasts={React.useContext(Notice)} />
      <div className="row">
        <h2>{title}</h2>
        <button aria-label="Close" className="secondary" onClick={close}>
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

function ActivityFeed({ activity }) {
  return (
    <section className="card">
      <h2>Recent Activity</h2>
      {activity.length === 0 ? (
        <p>No recent activity yet.</p>
      ) : (
        <div className="activity-feed">
          {activity.map((a) => (
            <div className="activity-item" key={a.id}>
              <div className="activity-dot" />
              <div>
                <strong>{a.action}</strong>
                <p>{a.details}</p>
                <small>{new Date(a.created_at).toLocaleString()}</small>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Orders({
  clear,
  focusId,
  user,
  business,
  myRole,
  orders,
  products,
  customers,
  reload,
  writeActivity,
  notify,
  plan,
}) {
  const fresh = () => ({
    id: crypto.randomUUID(),
    order_date: today(),
    quantity: 1,
    sale_price: "",
    fees: 0,
    shipping: 0,
    pp_unit_cost: "",
    pp_refund: 0,
    pp_returned: 0,
    platform: "",
    customer_name: "",
    customer_email: "",
  });
  const [f, set] = useState(fresh),
    [editing, edit] = useState(false),
    [busy, lock] = useState(false),
    [missing, review] = useState(focusId === "missing"),
    [adding, add] = useState(focusId === "new");
  const legacy = editing && !f.pp_product_id;
  const reset = () => {
    set(fresh());
    edit(false);
    add(false);
    if (focusId === "new") clear();
  };
  const field = (name, label, type = "number") => (
    <label>
      {label}
      <input
        type={type}
        required={
          (type === "number" && !(legacy && name === "pp_unit_cost")) ||
          type === "date"
        }
        min={type === "number" ? (name === "quantity" ? 1 : 0) : undefined}
        step={
          type === "number"
            ? ["quantity", "pp_returned"].includes(name)
              ? 1
              : 0.01
            : undefined
        }
        disabled={legacy && ["quantity", "pp_returned"].includes(name)}
        value={f[name] ?? ""}
        onChange={(e) => {
          const value = e.target.value,
            p = products.find((p) => p.id === f.pp_product_id);
          set({
            ...f,
            [name]: value,
            ...(!editing &&
            name === "quantity" &&
            p &&
            +f.sale_price === +(p.sell_price * f.quantity).toFixed(2)
              ? { sale_price: (p.sell_price * value).toFixed(2) }
              : {}),
          });
        }}
      />
    </label>
  );
  async function save(operation, data) {
    if (busy) return;
    if (
      operation === "delete" &&
      !confirm(
        data.pp_product_id
          ? "Delete this sale and restore its outstanding units to stock?"
          : "Delete this older sale? No stock adjustment will be made.",
      )
    )
      return;
    if (
      operation !== "delete" &&
      (+data.pp_returned > +data.quantity || +data.pp_refund > +data.sale_price)
    )
      return notify("Returns or refunds exceed the original sale.", "error");
    lock(true);
    try {
      const payload = {
        ...data,
        pp_unit_cost: data.pp_unit_cost === "" ? null : data.pp_unit_cost,
      };
      const result = await supabase.rpc("pp_record_sale", {
        b: business.id,
        operation,
        payload,
      });
      if (result.error) throw result.error;
      reset();
      notify(operation === "delete" ? "Sale deleted." : "Sale saved.");
      if (
        operation === "add" &&
        plan.customers &&
        data.customer_email &&
        !customers.some(
          (c) => c.email?.toLowerCase() === data.customer_email.toLowerCase(),
        )
      ) {
        const { error } = await supabase.from("customers").insert({
          business_id: business.id,
          user_id: user.id,
          name: data.customer_name,
          email: data.customer_email,
        });
        if (error) notify("Sale saved. Customer could not be added.", "error");
      }
      await writeActivity("Sale " + operation, String(data.order_date));
      reload();
    } catch (e) {
      notify(
        e.message || "Unable to confirm. Refresh before retrying.",
        "error",
      );
    } finally {
      lock(false);
    }
  }
  const preview = figures([f], []);
  return (
    <>
      <div className="row">
        <h1>Sales</h1>
        {canAddRole(myRole) && (
          <button onClick={() => add(true)}>
            <Plus size={16} />
            Record sale
          </button>
        )}
      </div>
      {canAddRole(myRole) && (adding || editing) && (
        <Modal
          title={editing ? "Edit sale" : "Record sale"}
          close={() => !busy && reset()}
        >
          <form
            className="card fields"
            onSubmit={(e) => {
              e.preventDefault();
              save(editing ? "edit" : "add", f);
            }}
          >
            {field("order_date", "Sale date", "date")}
            <label>
              Product
              <select
                required
                disabled={legacy}
                value={f.pp_product_id || ""}
                onChange={(e) => {
                  const p = products.find((p) => p.id === e.target.value);
                  set({
                    ...f,
                    pp_product_id: p?.id,
                    pp_unit_cost: p?.buy_price ?? "",
                    sale_price: p
                      ? (Number(p.sell_price) * Number(f.quantity)).toFixed(2)
                      : "",
                  });
                }}
              >
                <option value="">
                  {legacy ? f.product : "Select product"}
                </option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.sku || p.id.slice(0, 6)} · {p.stock} left
                  </option>
                ))}
              </select>
            </label>
            {field("platform", "Channel", "text")}
            {field("quantity", "Units")}
            {field("sale_price", "Order total")}
            {field("pp_unit_cost", "Cost per unit")}
            {field("fees", "Fees")}
            {field("shipping", "Shipping")}
            <details
              open={
                Number(f.pp_refund) > 0 ||
                Number(f.pp_returned) > 0 ||
                undefined
              }
            >
              <summary>Refunds and returns</summary>
              <p>
                Refunds adjust the original sale date. Only returned units go
                back into stock.
              </p>
              {field("pp_refund", "Refund total")}
              {field("pp_returned", "Units restocked")}
            </details>
            {plan.customers && (
              <>
                {field("customer_name", "Customer", "text")}
                {field("customer_email", "Customer email", "email")}
              </>
            )}
            {legacy && (
              <small>
                Unlinked historical sale. Stock remains unchanged. Enter a
                verified cost only once.
              </small>
            )}
            <div className="estimate" aria-live="polite">
              Profit before overheads{" "}
              <strong>
                {f.sale_price === "" ||
                f.pp_unit_cost == null ||
                f.pp_unit_cost === ""
                  ? "—"
                  : money(preview.profit, business.currency)}
              </strong>
            </div>
            <button disabled={busy}>
              {editing ? "Save changes" : "Save sale"}
            </button>
          </form>
        </Modal>
      )}
      <label className="tools">
        <input
          type="checkbox"
          checked={missing}
          onChange={(e) => review(e.target.checked)}
        />{" "}
        Missing unit costs only
      </label>
      <Ledger
        currency={business.currency}
        rows={orders.filter(
          (o) =>
            (!focusId ||
              ["new", "missing"].includes(focusId) ||
              o.id === focusId) &&
            (!missing || o.pp_unit_cost == null),
        )}
        cols={[
          "order_date",
          "product",
          "platform",
          "quantity",
          "sale_price",
          "pp_unit_cost",
          "fees",
          "shipping",
          "pp_refund",
          "pp_returned",
          "customer_name",
        ]}
        onEdit={
          canAddRole(myRole) && !busy
            ? (o) => {
                set({
                  ...o,
                  pp_refund: o.pp_refund ?? 0,
                  pp_returned: o.pp_returned ?? 0,
                  fees: o.fees ?? 0,
                  shipping: o.shipping ?? 0,
                });
                edit(true);
                smoothScrollTop();
              }
            : null
        }
        onDelete={
          canDeleteRole(myRole) && !busy
            ? (id) =>
                save(
                  "delete",
                  orders.find((o) => o.id === id),
                )
            : null
        }
      />
    </>
  );
}

function Costs({
  user,
  business,
  myRole,
  costs,
  reload,
  writeActivity,
  notify,
}) {
  const [editing, setEditing] = useState(null),
    [f, setF] = useState({
      cost_date: today(),
      website: "",
      category: "",
      description: "",
      amount: "",
    });
  const canAdd = canAddRole(myRole),
    canDelete = canDeleteRole(myRole),
    canEdit = canAddRole(myRole);
  function startEdit(row) {
    setEditing(row.id);
    setF({
      pp_stock_purchase: !!row.pp_stock_purchase,
      cost_date: row.cost_date || today(),
      website: row.website || "",
      category: row.category || "",
      description: row.description || "",
      amount: row.amount ?? "",
    });
  }
  const [adding, add] = useState(false);
  function resetForm() {
    add(false);
    setEditing(null);
    setF({
      cost_date: today(),
      website: "",
      category: "",
      description: "",
      amount: "",
    });
  }
  const [saving, savingNow] = useState(false);
  async function save() {
    if (saving) return;
    savingNow(true);
    try {
      await saveOnce();
    } catch {
      notify("Could not confirm save. Refresh before retrying.", "error");
    } finally {
      savingNow(false);
    }
  }
  async function saveOnce() {
    if (!business || !canAdd) return;
    if (
      !f.cost_date ||
      (!f.description.trim() && !f.category.trim()) ||
      f.amount === "" ||
      !Number.isFinite(Number(f.amount)) ||
      Number(f.amount) < 0
    ) {
      notify(
        "Enter a description, date and valid non-negative amount.",
        "error",
      );
      return;
    }
    const costData = { ...f, amount: Number(f.amount) };
    if (editing) {
      const result = await supabase
        .from("costs")
        .update(costData)
        .eq("id", editing);
      if (result.error) {
        notify(result.error.message, "error");
        return;
      }
      await writeActivity(
        "Updated cost",
        `${f.description || f.category || "Cost"} was edited`,
      );
      notify("Cost updated.");
    } else {
      const result = await supabase
        .from("costs")
        .insert({ ...costData, user_id: user.id, business_id: business.id });
      if (result.error) {
        notify(result.error.message, "error");
        return;
      }
      await writeActivity(
        "Added cost",
        `${f.description || f.category || "Cost"}: ${money(f.amount, business.currency)}`,
      );
      notify("Cost added.");
    }
    resetForm();
    reload();
  }
  async function del(id) {
    if (!canDelete) return;
    if (!window.confirm("Delete this record? This cannot be undone.")) return;
    const result = await supabase
      .from("costs")
      .delete()
      .eq("id", id)
      .eq("business_id", business.id);
    if (result.error) {
      notify(result.error.message, "error");
      return;
    }
    await writeActivity("Deleted cost", `Cost ${id} was deleted`);
    notify("Cost deleted.");
    reload();
  }
  return (
    <>
      <div className="row">
        <h1>Expenses</h1>
        {canAdd && (
          <button onClick={() => add(true)}>
            <Plus size={16} />
            Add expense
          </button>
        )}
      </div>
      {canAdd && (adding || editing) && (
        <Modal
          title={(editing ? "Edit " : "Add ") + "expense"}
          close={() => {
            if (!saving) {
              resetForm();
            }
          }}
        >
          <section className="card form">
            <label>
              Date
              <input
                type="date"
                value={f.cost_date}
                onChange={(e) => setF({ ...f, cost_date: e.target.value })}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={!!f.pp_stock_purchase}
                onChange={(e) =>
                  setF({ ...f, pp_stock_purchase: e.target.checked })
                }
              />{" "}
              Stock purchase already covered by unit costs (exclude from profit)
            </label>
            <label>
              Website
              <input
                placeholder="Website"
                value={f.website}
                onChange={(e) => setF({ ...f, website: e.target.value })}
              />
            </label>
            <label>
              Category
              <input
                placeholder="Category"
                value={f.category}
                onChange={(e) => setF({ ...f, category: e.target.value })}
              />
            </label>
            <label>
              Description
              <input
                placeholder="Description"
                value={f.description}
                onChange={(e) => setF({ ...f, description: e.target.value })}
              />
            </label>
            <label>
              Amount
              <input
                type="number"
                placeholder="Amount"
                value={f.amount}
                onChange={(e) => setF({ ...f, amount: e.target.value })}
              />
            </label>
            <button disabled={saving} onClick={save}>
              <PlusCircle size={16} />
              {editing ? "Save cost" : "Add cost"}
            </button>
          </section>
        </Modal>
      )}
      <Ledger
        expense
        currency={business.currency}
        rows={costs}
        cols={[
          "cost_date",
          "website",
          "category",
          "description",
          "amount",
          "pp_stock_purchase",
        ]}
        onEdit={canEdit ? startEdit : null}
        onDelete={canDelete ? del : null}
      />
    </>
  );
}

function Products({
  focusId,
  orders,
  user,
  business,
  myRole,
  products,
  stockMovements,
  reload,
  writeActivity,
  notify,
  plan,
}) {
  const [editing, setEditing] = useState(null),
    [imageFile, setImageFile] = useState(null),
    [search, setSearch] = useState(""),
    [quickSku, setQuickSku] = useState("");
  const [f, setF] = useState({
    name: "",
    sku: "",
    stock: "",
    buy_price: "",
    sell_price: "",
    supplier: "",
    image_url: "",
  });
  const [cameraOpen, setCameraOpen] = useState(false);
  const [videoStream, setVideoStream] = useState(null);
  useEffect(
    () => () => videoStream?.getTracks().forEach((t) => t.stop()),
    [videoStream],
  );
  const canAdd = canAddRole(myRole),
    canDelete = canDeleteRole(myRole),
    canEdit = canAddRole(myRole);
  const filteredProducts = useMemo(() => {
    const q = (quickSku || search).toLowerCase();
    return products.filter(
      (p) =>
        String(p.name || "")
          .toLowerCase()
          .includes(q) ||
        String(p.sku || "")
          .toLowerCase()
          .includes(q) ||
        String(p.supplier || "")
          .toLowerCase()
          .includes(q),
    );
  }, [products, search, quickSku]);

  async function scanWithCamera() {
    if (!("BarcodeDetector" in window)) {
      notify(
        "Camera barcode detection is not supported on this browser. Use typed barcode instead.",
        "error",
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      setVideoStream(stream);
      setCameraOpen(true);
      setTimeout(async () => {
        const video = document.getElementById("barcode-video");
        if (!video) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        video.srcObject = stream;
        await video.play().catch(() => {});
        if (video.paused) {
          stream.getTracks().forEach((t) => t.stop());
          setCameraOpen(false);
          return;
        }
        const detector = new BarcodeDetector();
        const loop = async () => {
          if (!video.isConnected || video.paused || video.ended) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          const codes = await detector.detect(video).catch(() => []);
          if (codes.length) {
            setF((prev) => ({ ...prev, sku: codes[0].rawValue }));
            stream.getTracks().forEach((t) => t.stop());
            notify("Barcode scanned.");
            stopCamera();
            return;
          }
          requestAnimationFrame(loop);
        };
        loop();
      }, 200);
    } catch {
      notify("Could not open camera.", "error");
    }
  }
  function stopCamera() {
    if (videoStream) videoStream.getTracks().forEach((t) => t.stop());
    setVideoStream(null);
    setCameraOpen(false);
  }

  function startEdit(row) {
    setEditing(row.id);
    setImageFile(null);
    setF({
      pp_category: row.pp_category || "",
      name: row.name || "",
      sku: row.sku || "",
      stock: row.stock ?? "",
      buy_price: row.buy_price ?? "",
      sell_price: row.sell_price ?? "",
      supplier: row.supplier || "",
      image_url: row.image_url || "",
    });
  }
  const [adding, add] = useState(false);
  function resetForm() {
    add(false);
    setEditing(null);
    setImageFile(null);
    setF({
      name: "",
      sku: "",
      stock: "",
      buy_price: "",
      sell_price: "",
      supplier: "",
      image_url: "",
    });
  }
  async function uploadImage() {
    if (!imageFile) return f.image_url;
    const safeName = imageFile.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const filePath = `${business.id}/${Date.now()}-${safeName}`;
    const up = await supabase.storage
      .from("product-images")
      .upload(filePath, imageFile);
    if (up.error) {
      notify(up.error.message, "error");
      return f.image_url;
    }
    return supabase.storage.from("product-images").getPublicUrl(filePath).data
      .publicUrl;
  }
  const [saving, savingNow] = useState(false);
  async function save() {
    if (saving) return;
    savingNow(true);
    try {
      await saveOnce();
    } catch {
      notify("Could not confirm save. Refresh before retrying.", "error");
    } finally {
      savingNow(false);
    }
  }
  async function saveOnce() {
    if (!business || !canAdd) return;
    if (!editing && products.length >= plan.maxProducts) {
      notify(
        `Your ${plan.label} plan product limit has been reached.`,
        "error",
      );
      return;
    }
    if (
      f.buy_price === "" ||
      f.sell_price === "" ||
      !f.name.trim() ||
      ![f.stock, f.buy_price, f.sell_price].every(
        (v) => Number.isFinite(Number(v)) && Number(v) >= 0,
      ) ||
      !Number.isInteger(Number(f.stock))
    ) {
      notify(
        "Enter a product name, whole stock quantity and valid prices.",
        "error",
      );
      return;
    }
    const finalImageUrl = await uploadImage();
    const productData = {
      ...f,
      stock: f.stock === "" ? 0 : Number(f.stock),
      buy_price: f.buy_price === "" ? 0 : Number(f.buy_price),
      sell_price: f.sell_price === "" ? 0 : Number(f.sell_price),
      image_url: finalImageUrl,
    };
    if (editing) {
      delete productData.stock;
      const result = await supabase
        .from("products")
        .update(productData)
        .eq("business_id", business.id)
        .eq("id", editing);
      if (result.error) {
        notify(result.error.message, "error");
        return;
      }
      await writeActivity(
        "Updated product",
        `${f.name || "Product"} was edited`,
      );
      notify("Product updated.");
    } else {
      const result = await supabase
        .from("products")
        .insert({ ...productData, user_id: user.id, business_id: business.id });
      if (result.error) {
        notify(result.error.message, "error");
        return;
      }
      await writeActivity(
        "Added product",
        `${f.name || "Product"} added to inventory`,
      );
      notify("Product added.");
    }
    resetForm();
    reload();
  }
  async function del(id) {
    if (!canDelete) return;
    if (orders.some((o) => o.pp_product_id === id))
      return notify(
        "This product is linked to sales. Keep it for stock history.",
        "error",
      );
    if (!window.confirm("Delete this record? This cannot be undone.")) return;
    const result = await supabase
      .from("products")
      .delete()
      .eq("id", id)
      .eq("business_id", business.id);
    if (result.error) {
      notify(result.error.message, "error");
      return;
    }
    await writeActivity("Deleted product", `Product ${id} was deleted`);
    notify("Product deleted.");
    reload();
  }
  async function adjustStock(p, delta) {
    if (!canEdit) return;
    const { error } = await supabase.rpc("pp_inventory_batch", {
      b: business.id,
      changes: [{ id: p.id, stock: p.stock || 0, delta }],
    });
    if (error) return notify(error.message, "error");
    reload();
  }
  return (
    <>
      <div className="row">
        <h1>Inventory</h1>
        {canAdd && (
          <button onClick={() => add(true)}>
            <Plus size={16} />
            Add product
          </button>
        )}
      </div>
      {canAdd && (adding || editing) && (
        <Modal
          title={(editing ? "Edit " : "Add ") + "product"}
          close={() => {
            if (!saving) {
              stopCamera();
              resetForm();
            }
          }}
        >
          <section className="card form">
            <label>
              Product name
              <input
                placeholder="Product name"
                value={f.name}
                onChange={(e) => setF({ ...f, name: e.target.value })}
              />
            </label>
            <label>
              Category
              <input
                placeholder="Category"
                value={f.pp_category || ""}
                onChange={(e) => setF({ ...f, pp_category: e.target.value })}
              />
            </label>
            <button className="secondary" onClick={scanWithCamera}>
              <Barcode size={16} />
              Scan barcode
            </button>
            <label>
              SKU / Barcode
              <input
                placeholder="SKU / Barcode"
                value={f.sku}
                onChange={(e) => setF({ ...f, sku: e.target.value })}
              />
            </label>
            <label>
              Quantity
              <input
                type="number"
                disabled={!!editing}
                title="Use product details to adjust stock"
                placeholder="Quantity"
                value={f.stock}
                onChange={(e) => setF({ ...f, stock: e.target.value })}
              />
            </label>
            <label>
              Buy price
              <input
                type="number"
                placeholder="Buy price"
                value={f.buy_price}
                onChange={(e) => setF({ ...f, buy_price: e.target.value })}
              />
            </label>
            <label>
              Sell price
              <input
                type="number"
                placeholder="Sell price"
                value={f.sell_price}
                onChange={(e) => setF({ ...f, sell_price: e.target.value })}
              />
            </label>
            <label>
              Supplier
              <input
                placeholder="Supplier"
                value={f.supplier}
                onChange={(e) => setF({ ...f, supplier: e.target.value })}
              />
            </label>
            <label>
              Photo
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />
            </label>
            {imageFile && <p>Selected image: {imageFile.name}</p>}
            <button disabled={saving} onClick={save}>
              <PlusCircle size={16} />
              {editing ? "Save product" : "Add product"}
            </button>
            {cameraOpen && (
              <section className="card camera-card">
                <h2>Scan Barcode</h2>
                <video id="barcode-video" playsInline muted></video>
                <button className="danger" onClick={stopCamera}>
                  Stop Camera
                </button>
              </section>
            )}
          </section>
        </Modal>
      )}
      <section className="table-toolbar">
        <div className="searchbox">
          <Search size={16} />
          <input
            placeholder="Search products, SKU, supplier..."
            value={search}
            onChange={(e) => {
              setQuickSku("");
              setSearch(e.target.value);
            }}
          />
        </div>
      </section>

      <InventoryView
        notify={notify}
        reload={reload}
        business={business}
        stockMovements={stockMovements}
        products={filteredProducts.filter((p) => !focusId || p.id === focusId)}
        currency={business.currency}
        onEdit={canEdit ? startEdit : null}
        onDelete={canDelete ? del : null}
        onInventory={canEdit ? adjustStock : null}
      />
      <details className="card table-card">
        <summary>Recent stock movements</summary>
        {stockMovements?.length ? (
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Change</th>
                <th>New Quantity</th>
                <th>Reason</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {stockMovements.map((m) => (
                <tr key={m.id}>
                  <td>{m.product_name}</td>
                  <td>{m.change_amount}</td>
                  <td>{m.new_stock}</td>
                  <td>{m.reason}</td>
                  <td>{new Date(m.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No inventory movements yet.</p>
        )}
      </details>
    </>
  );
}

function InventoryView({
  products,
  stockMovements = [],
  currency,
  onEdit,
  onDelete,
  onInventory,
  business,
  notify,
  reload,
}) {
  const [grid, view] = useState(false),
    [filter, stock] = useState("All stock"),
    [cat, category] = useState(""),
    [sort, order] = useState("name"),
    [selected, pick] = useState([]),
    [detail, open] = useState(null),
    [bulk, batch] = useState(false),
    [busy, lock] = useState(false);
  const rows = products
    .filter(
      (p) =>
        (!cat || p.pp_category === cat) &&
        (filter === "All stock" ||
          (filter === "Low"
            ? p.stock > 0 && p.stock <= 3
            : filter === "Out"
              ? p.stock <= 0
              : p.stock > 0)),
    )
    .sort((a, b) =>
      String(a[sort] ?? "").localeCompare(String(b[sort] ?? ""), undefined, {
        numeric: true,
      }),
    );
  const chosen = rows.filter((p) => selected.includes(p.id));
  async function apply(e) {
    e.preventDefault();
    const { price, delta, category } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    if (!price && !delta && !category.trim()) return;
    if (
      !confirm("Apply these changes to " + chosen.length + " visible products?")
    )
      return;
    lock(true);
    try {
      const { error } = await supabase.rpc("pp_inventory_batch", {
        b: business.id,
        changes: chosen.map((p) => ({
          id: p.id,
          stock: p.stock || 0,
          delta: +delta,
          price: price || null,
          category: category.trim() || null,
        })),
      });
      if (error) throw error;
      batch(false);
      pick([]);
      reload();
    } catch (e) {
      notify(e.message, "error");
    } finally {
      lock(false);
    }
  }
  const photo = (p) =>
    p.image_url ? (
      <img className="thumb" src={p.image_url} alt="" />
    ) : (
      <Boxes size={25} />
    );
  const choose = (p) =>
    onEdit && (
      <input
        aria-label={"Select " + p.name}
        type="checkbox"
        checked={selected.includes(p.id)}
        onChange={(e) =>
          pick(
            e.target.checked
              ? [...selected, p.id]
              : selected.filter((id) => id !== p.id),
          )
        }
      />
    );
  return (
    <>
      <div className="tools">
        <select
          aria-label="Stock level"
          value={filter}
          onChange={(e) => stock(e.target.value)}
        >
          {["All stock", "Low", "Out", "In stock"].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <select
          aria-label="Category"
          value={cat}
          onChange={(e) => category(e.target.value)}
        >
          <option value="">All categories</option>
          {[...new Set(products.map((p) => p.pp_category).filter(Boolean))].map(
            (k) => (
              <option key={k}>{k}</option>
            ),
          )}
        </select>
        <select
          aria-label="Sort inventory"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          {["name", "sku", "stock", "buy_price", "sell_price", "supplier"].map(
            (k) => (
              <option key={k} value={k}>
                Sort by {k.replace("_", " ")}
              </option>
            ),
          )}
        </select>
        <button className="secondary" onClick={() => view(!grid)}>
          {grid ? "List view" : "Grid view"}
        </button>
        {onEdit && rows.length > 0 && (
          <>
            <button
              className="secondary"
              onClick={() =>
                pick(chosen.length === rows.length ? [] : rows.map((p) => p.id))
              }
            >
              {chosen.length === rows.length
                ? "Clear selection"
                : "Select visible"}
            </button>
            <button disabled={!chosen.length} onClick={() => batch(true)}>
              Bulk edit ({chosen.length})
            </button>
          </>
        )}
      </div>
      {bulk && (
        <Modal title="Bulk edit" close={() => batch(false)}>
          <form className="fields" onSubmit={apply}>
            <p>Leave fields blank to keep their values.</p>
            <label>
              Set category
              <input name="category" />
            </label>
            <label>
              Set price
              <input type="number" min="0" step=".01" name="price" />
            </label>
            <label>
              Add or remove units
              <input type="number" step="1" name="delta" />
            </label>
            <button disabled={busy}>Review changes</button>
          </form>
        </Modal>
      )}
      {!rows.length ? (
        <section className="card pp-empty">No matching products.</section>
      ) : grid ? (
        <div className="catalogue-grid">
          {rows.map((p) => (
            <section className="catalogue-card" key={p.id}>
              {choose(p)}
              {photo(p)}
              <h3>{p.name}</h3>
              <p>{money(p.sell_price, currency)}</p>
              <button className="secondary" onClick={() => open(p)}>
                {p.stock} left · Details
              </button>
            </section>
          ))}
        </div>
      ) : (
        <section className="card table-card inventory">
          <table>
            <thead>
              <tr>
                {[
                  "Product",
                  "SKU",
                  "Stock",
                  "Buy",
                  "Sell",
                  "Unit profit",
                  "Margin",
                  "Supplier",
                  "",
                ].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="tools">
                      {choose(p)}
                      {photo(p)}
                      <button className="plain" onClick={() => open(p)}>
                        {p.name}
                      </button>
                    </div>
                  </td>
                  <td>{p.sku}</td>
                  <td>
                    <span
                      className={
                        "stock " +
                        (p.stock <= 0 ? "out" : p.stock <= 3 ? "low" : "ok")
                      }
                    >
                      {p.stock || 0}
                    </span>
                  </td>
                  <td>{money(p.buy_price, currency)}</td>
                  <td>{money(p.sell_price, currency)}</td>
                  <td>{money(p.sell_price - p.buy_price, currency)}</td>
                  <td>
                    {p.sell_price > 0
                      ? ((1 - p.buy_price / p.sell_price) * 100).toFixed(1) +
                        "%"
                      : "—"}
                  </td>
                  <td>{p.supplier}</td>
                  <td>
                    <button className="secondary" onClick={() => open(p)}>
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {detail && (
        <Modal title={detail.name} close={() => open(null)}>
          {photo(detail)}
          <p>
            {detail.sku} · {detail.pp_category || "Uncategorised"} ·{" "}
            {detail.supplier}
          </p>
          <div className="estimate">
            {detail.stock} left<b>{money(detail.sell_price, currency)}</b>
          </div>
          <p>
            Unit cost {money(detail.buy_price, currency)} · Profit before fees{" "}
            {money(detail.sell_price - detail.buy_price, currency)}
          </p>
          <div className="tools">
            {onInventory &&
              [-1, 1].map((n) => (
                <button
                  key={n}
                  disabled={busy || detail.stock + n < 0}
                  onClick={() => {
                    open(null);
                    onInventory(detail, n);
                  }}
                >
                  {n > 0 ? "+1" : "−1"}
                </button>
              ))}
            {onEdit && (
              <button
                onClick={() => {
                  open(null);
                  onEdit(detail);
                  smoothScrollTop();
                }}
              >
                Edit
              </button>
            )}
            {onDelete && (
              <button
                className="danger"
                onClick={() => {
                  open(null);
                  onDelete(detail.id);
                }}
              >
                Delete
              </button>
            )}
          </div>
          <h3>Recent movements</h3>
          {stockMovements
            .filter((m) => m.product_id === detail.id)
            .map((m) => (
              <div className="row" key={m.id}>
                {m.reason}
                <b>
                  {m.change_amount} → {m.new_stock}
                </b>
              </div>
            ))}
        </Modal>
      )}
    </>
  );
}

function Ledger({ rows, currency, expense, onEdit, onDelete }) {
  const [q, query] = useState(""),
    [month, pick] = useState(""),
    [reverse, flip] = useState(false);
  const date = (r) => (expense ? r.cost_date : r.order_date);
  const list = rows
    .filter(
      (r) =>
        (date(r) || "").startsWith(month) &&
        [
          r.product,
          r.platform,
          r.customer_name,
          r.category,
          r.description,
          r.website,
          date(r),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        (date(b) || "").localeCompare(date(a) || "") * (reverse ? -1 : 1),
    );
  const totals = expense ? figures([], list) : figures(list, []);
  const cash = (v) => money(v, currency);
  return (
    <section className="card">
      <div className="tools">
        <div className="searchbox">
          <Search size={16} />
          <input
            aria-label="Search records"
            placeholder={
              expense ? "Search expenses" : "Product, buyer or channel"
            }
            value={q}
            onChange={(e) => query(e.target.value)}
          />
        </div>
        <input
          type="month"
          aria-label="Filter month"
          value={month}
          onChange={(e) => pick(e.target.value)}
        />
        {month && (
          <button className="plain" onClick={() => pick("")}>
            Clear month
          </button>
        )}
        <button className="secondary" onClick={() => flip(!reverse)}>
          {reverse ? "Oldest first" : "Latest first"}
        </button>
      </div>
      <p>
        {list.length} records ·{" "}
        {expense
          ? "Operating expenses " + cash(totals.costTotal)
          : "Revenue " +
            cash(totals.revenue) +
            " · " +
            (totals.missing ? "Estimated profit" : "Profit") +
            " before overheads " +
            cash(totals.profit)}
      </p>
      {!list.length && (
        <div className="pp-empty">
          {q || month ? "No matching records." : "No records to show."}
        </div>
      )}
      {list.map((r) => {
        const n = expense ? null : figures([r], []);
        return (
          <details className="entry" key={r.id}>
            <summary>
              <span>
                <b>{expense ? r.description || r.category : r.product}</b>
                <small>
                  {date(r)} ·{" "}
                  {expense ? r.website || r.category : r.platform || "Direct"}
                  {!expense && " · ×" + r.quantity}
                </small>
              </span>
              <span>
                {cash(expense ? r.amount : n.revenue)}
                <small>
                  {expense
                    ? r.pp_stock_purchase
                      ? "Stock purchase"
                      : "Operating cost"
                    : n.missing
                      ? "Cost missing"
                      : cash(n.profit) + " profit"}
                </small>
              </span>
              <ChevronRight size={16} />
            </summary>
            <p>
              {expense
                ? [r.category, r.website, r.description]
                    .filter(Boolean)
                    .join(" · ")
                : [
                    r.customer_name,
                    r.customer_email,
                    "Sale " + cash(r.sale_price),
                    "Goods " + cash(n.goods),
                    "Fees " + cash(r.fees),
                    "Shipping " + cash(r.shipping),
                    "Refund " + cash(n.refunds),
                    "Returned " + (r.pp_returned || 0),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
            </p>
            <div className="tools">
              {onEdit && (
                <button onClick={() => onEdit(r)}>
                  Edit {expense ? "expense" : "sale"}
                </button>
              )}
              {onDelete && (
                <button className="danger" onClick={() => onDelete(r.id)}>
                  Delete
                </button>
              )}
            </div>
          </details>
        );
      })}
    </section>
  );
}
function EditableTable({ rows, cols, onEdit, onDelete }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ column: "", descending: false });
  const filtered = useMemo(() => {
    const result = rows.filter((r) =>
      cols.some((c) =>
        String(r[c] ?? "")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
    );
    if (sort.column)
      result.sort(
        (a, b) =>
          String(a[sort.column] ?? "").localeCompare(
            String(b[sort.column] ?? ""),
            undefined,
            { numeric: true },
          ) * (sort.descending ? -1 : 1),
      );
    return result;
  }, [rows, cols, query, sort]);
  return (
    <section className="card table-card">
      <div className="pp-table-head">
        <div>
          <h2>Records</h2>
          <small>
            {filtered.length} of {rows.length}
          </small>
        </div>
        <div className="searchbox">
          <Search size={16} />
          <input
            aria-label="Search records"
            placeholder="Search records…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      {!filtered.length ? (
        <div className="pp-empty">
          <Clipboard size={26} />
          <b>{rows.length ? "No matching records" : "No records yet"}</b>
          <span>
            {rows.length
              ? "Try a different search."
              : "New records will appear here."}
          </span>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c}>
                  <button
                    className="pp-sort"
                    onClick={() =>
                      setSort((s) => ({
                        column: c,
                        descending: s.column === c ? !s.descending : false,
                      }))
                    }
                  >
                    {c.replace(/^pp_/, "").replaceAll("_", " ")}{" "}
                    {sort.column === c ? (sort.descending ? "↓" : "↑") : ""}
                  </button>
                </th>
              ))}
              {(onEdit || onDelete) && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                {cols.map((c) => (
                  <td key={c}>{String(r[c] ?? "—")}</td>
                ))}
                {(onEdit || onDelete) && (
                  <td className="actions">
                    {onEdit && (
                      <button className="secondary" onClick={() => onEdit(r)}>
                        Edit
                      </button>
                    )}
                    {onDelete && (
                      <button className="danger" onClick={() => onDelete(r.id)}>
                        <Trash2 size={14} />
                        Delete
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function Customers({
  setPage,
  user,
  business,
  myRole,
  customers,
  orders,
  reload,
  writeActivity,
  notify,
  plan,
}) {
  const [f, setF] = useState({ name: "", email: "", phone: "", notes: "" }),
    canAdd = canAddRole(myRole);
  async function addCustomer() {
    if (!plan.customers) {
      notify("Customer tracking is a Pro feature.", "error");
      return;
    }
    if (!canAdd) return;
    const result = await supabase
      .from("customers")
      .insert({ ...f, business_id: business.id, user_id: user.id });
    if (result.error) {
      notify(result.error.message, "error");
      return;
    }
    await writeActivity("Added customer", `${f.name || f.email} was added`);
    notify("Customer added.");
    setF({ name: "", email: "", phone: "", notes: "" });
    reload();
  }
  return (
    <>
      <Header
        title="Customers"
        note={
          plan.customers
            ? "Track buyers, repeat customers, and customer sales history."
            : "Upgrade to Pro to track customers."
        }
      />
      {!plan.customers && <UpgradeCard setPage={setPage} />}
      {plan.customers && canAdd && (
        <section className="card form">
          <input
            placeholder="Name"
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
          <input
            placeholder="Email"
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
          />
          <input
            placeholder="Phone"
            value={f.phone}
            onChange={(e) => setF({ ...f, phone: e.target.value })}
          />
          <input
            placeholder="Notes"
            value={f.notes}
            onChange={(e) => setF({ ...f, notes: e.target.value })}
          />
          <button onClick={addCustomer}>Add customer</button>
        </section>
      )}
      <section className="card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Orders</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => {
              const count = orders.filter(
                (o) =>
                  String(o.customer_email || "").toLowerCase() ===
                  String(c.email || "").toLowerCase(),
              ).length;
              return (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.email}</td>
                  <td>{c.phone}</td>
                  <td>{count}</td>
                  <td>{c.notes}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </>
  );
}

function UpgradeCard({ setPage }) {
  return (
    <section className="card plan-card">
      <h2>Upgrade to unlock this feature</h2>
      <p>
        Channel reports, customer tracking, PDF reports, higher limits, and more
        team capacity are included in paid plans.
      </p>
      <button onClick={() => setPage("billing")}>View plans</button>
    </section>
  );
}

function Team({ business, myRole, notify }) {
  const [email, setEmail] = useState(""),
    [members, setMembers] = useState([]),
    [msg, setMsg] = useState(""),
    [err, setErr] = useState(""),
    [inviteRole, setInviteRole] = useState("staff"),
    [inviteLink, setInviteLink] = useState("");
  const canManageTeam = canManageTeamRole(myRole);
  async function leaveBusiness() {
    const confirmed = confirm("Are you sure you want to leave this business?");
    if (!confirmed) return;
    const result = await supabase.rpc("leave_current_business", {
      target_business_id: business.id,
    });
    if (result.error) {
      setErr(result.error.message);
      return;
    }
    alert(result.data);
    window.location.reload();
  }
  async function loadMembers() {
    if (!business) return;
    setErr("");
    const result = await supabase.rpc("get_business_members", {
      target_business_id: business.id,
    });
    if (result.error) {
      setErr("Could not load team members.");
      return;
    }
    setMembers(result.data || []);
  }
  useEffect(() => {
    loadMembers();
  }, [business?.id]);
  async function addMember() {
    if (!canManageTeam) {
      setErr("Only owners and admins can add members.");
      return;
    }
    setMsg("");
    setErr("");
    if (!email.trim()) {
      setErr("Enter your friend's email address.");
      return;
    }
    const result = await supabase.rpc("add_business_member_by_email", {
      target_email: email.trim(),
      target_business_id: business.id,
    });
    if (result.error) {
      setErr(result.error.message);
      return;
    }
    if (
      typeof result.data === "string" &&
      result.data.toLowerCase().includes("not found")
    ) {
      setErr(result.data);
      return;
    }
    setMsg(result.data || "Member added successfully.");
    notify?.("Member added.");
    setEmail("");
    loadMembers();
  }
  async function createInvite() {
    if (!canManageTeam) {
      setErr("Only owners and admins can create invite links.");
      return;
    }
    const result = await supabase.rpc("create_business_invite", {
      target_business_id: business.id,
      invite_role: inviteRole,
    });
    if (result.error) {
      setErr(result.error.message);
      return;
    }
    const link = `${window.location.origin}/?invite=${result.data}`;
    setInviteLink(link);
    notify?.("Invite link created.");
  }
  async function copyInvite() {
    await navigator.clipboard.writeText(inviteLink);
    notify?.("Invite link copied.");
  }
  async function changeRole(memberId, newRole) {
    if (!canManageTeam) {
      setErr("Only owners and admins can change roles.");
      return;
    }
    const result = await supabase.rpc("update_business_member_role", {
      target_member_id: memberId,
      new_role: newRole,
    });
    if (result.error) {
      setErr(result.error.message);
      return;
    }
    notify?.("Role updated.");
    loadMembers();
  }
  async function removeMember(memberId) {
    if (!canManageTeam) return;
    const confirmed = confirm("Remove this member?");
    if (!confirmed) return;
    const result = await supabase.rpc("remove_business_member", {
      target_member_id: memberId,
    });
    if (result.error) {
      setErr(result.error.message);
      return;
    }
    notify?.("Member removed.");
    loadMembers();
  }
  return (
    <>
      <Header title="Team" note="Manage roles, members, and invite links." />
      {canManageTeam && (
        <>
          <section className="card form">
            <input
              placeholder="Team member email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button onClick={addMember}>Add member</button>
          </section>
          <section className="card">
            <h2>Invite Link</h2>
            <p>
              Create a link someone can use to join this business after logging
              in.
            </p>
            <div className="form">
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
              >
                <option value="admin">Admin</option>
                <option value="staff">Staff</option>
                <option value="viewer">Viewer</option>
              </select>
              <button onClick={createInvite}>Create invite link</button>
            </div>
            {inviteLink && (
              <div className="share-link">
                <LinkIcon size={16} />
                <input readOnly value={inviteLink} />
                <button onClick={copyInvite}>
                  <Clipboard size={16} />
                  Copy
                </button>
              </div>
            )}
          </section>
        </>
      )}
      {err && <p className="error">{err}</p>}
      {msg && <p className="success">{msg}</p>}
      <section className="card">
        <h2>Members</h2>
        <table>
          <thead>
            <tr>
              <th>Email</th>
              <th>User ID</th>
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.member_id}>
                <td>{m.email || "No email found"}</td>
                <td>{m.user_id}</td>
                <td>
                  <select
                    value={m.role}
                    onChange={(e) => changeRole(m.member_id, e.target.value)}
                    disabled={!canManageTeam || m.role === "owner"}
                  >
                    <option value="owner">Owner</option>
                    <option value="admin">Admin</option>
                    <option value="staff">Staff</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </td>
                <td>
                  {m.role !== "owner" && canManageTeam ? (
                    <button
                      className="danger"
                      onClick={() => removeMember(m.member_id)}
                    >
                      Remove
                    </button>
                  ) : (
                    "Protected"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card">
        <h2>Leave Business</h2>
        <p>Leave this business and remove your access.</p>
        <button className="danger" onClick={leaveBusiness}>
          Leave Business
        </button>
      </section>
    </>
  );
}

function BusinessSettings({ business, myRole, reload, writeActivity, notify }) {
  const [name, setName] = useState(business.name || ""),
    [currency, setCurrency] = useState(business.currency || "GBP"),
    [logoUrl, setLogoUrl] = useState(business.logo_url || ""),
    [logoFile, setLogoFile] = useState(null),
    [description, setDescription] = useState(business.description || ""),
    [msg, setMsg] = useState(""),
    [err, setErr] = useState(""),
    [shareLink, setShareLink] = useState("");
  const canEdit = myRole === "owner";
  useEffect(() => {
    setShareLink(window.location.origin);
  }, []);
  async function uploadLogo() {
    if (!logoFile) return logoUrl;
    const safeName = logoFile.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const filePath = `${business.id}/${Date.now()}-${safeName}`;
    const up = await supabase.storage
      .from("business-logos")
      .upload(filePath, logoFile);
    if (up.error) {
      setErr(up.error.message);
      notify?.(up.error.message, "error");
      return logoUrl;
    }
    return supabase.storage.from("business-logos").getPublicUrl(filePath).data
      .publicUrl;
  }
  async function saveSettings() {
    setMsg("");
    setErr("");
    if (!canEdit) {
      setErr("Only the owner can change settings.");
      return;
    }
    const finalLogoUrl = await uploadLogo();
    const result = await supabase.rpc("update_business_settings", {
      target_business_id: business.id,
      business_name: name,
      currency_text: currency,
      logo_url_text: finalLogoUrl,
      description_text: description,
    });
    if (result.error) {
      setErr(result.error.message);
      notify?.(result.error.message, "error");
      return;
    }
    await writeActivity("Updated settings", "Business settings were changed");
    setLogoUrl(finalLogoUrl);
    setLogoFile(null);
    setMsg("Settings saved.");
    notify?.("Settings saved.");
    reload();
  }
  async function copyShareLink() {
    await navigator.clipboard.writeText(shareLink);
    notify?.("App link copied.");
  }
  return (
    <>
      <Header
        title="Settings"
        note="Manage branding, currency, and your app link."
      />
      <section className="card form">
        <input
          disabled={!canEdit}
          placeholder="Business name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <select
          disabled={!canEdit}
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
        >
          <option value="GBP">GBP (£)</option>
          <option value="USD">USD ($)</option>
          <option value="EUR">EUR (€)</option>
        </select>
        <input
          disabled={!canEdit}
          type="file"
          accept="image/*"
          onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
        />
        <input
          disabled={!canEdit}
          placeholder="Business description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <button disabled={!canEdit} onClick={saveSettings}>
          Save settings
        </button>
      </section>
      {logoFile && <p className="success">Selected logo: {logoFile.name}</p>}
      {!canEdit && (
        <p className="error">Only the owner can edit business settings.</p>
      )}
      {err && <p className="error">{err}</p>}
      {msg && <p className="success">{msg}</p>}
      <section className="card">
        <h2>Accessible App Link</h2>
        <p>
          Use this link to open your app directly. For a proper searchable link,
          connect a custom domain in Vercel.
        </p>
        <div className="share-link">
          <LinkIcon size={16} />
          <input readOnly value={shareLink} />
          <button onClick={copyShareLink}>Copy link</button>
        </div>
      </section>
      {logoUrl && (
        <section className="card">
          <h2>Logo Preview</h2>
          <img className="logo-preview" src={logoUrl} alt="Business logo" />
        </section>
      )}
    </>
  );
}

function Catalogue({ business, products, plan, setPage, notify }) {
  const link = `${window.location.origin}/store/${business.slug || business.id}`;
  async function copyLink() {
    await navigator.clipboard.writeText(link);
    notify?.("Catalogue link copied.");
  }
  return (
    <>
      <Header
        title="Public Catalogue"
        note={
          plan.store
            ? "Share a public product catalogue with customers."
            : "Public catalogue is included in Pro and Business."
        }
      />
      {!plan.store && <UpgradeCard setPage={setPage} />}
      {plan.store && (
        <>
          <section className="card">
            <h2>Your Catalogue Link</h2>
            <div className="share-link">
              <LinkIcon size={16} />
              <input readOnly value={link} />
              <button onClick={copyLink}>
                <Clipboard size={16} />
                Copy
              </button>
            </div>
          </section>
          <section className="catalogue-grid">
            {products
              .filter((p) => p.is_public !== false)
              .map((p) => (
                <div className="catalogue-card" key={p.id}>
                  {p.image_url && <img src={p.image_url} alt={p.name} />}
                  <h3>{p.name}</h3>
                  <p>{money(p.sell_price, business.currency)}</p>
                  <small>
                    {Number(p.stock || 0) > 0 ? "Available" : "Unavailable"}
                  </small>
                </div>
              ))}
          </section>
        </>
      )}
    </>
  );
}

function PublicStore({ slug }) {
  const [business, setBusiness] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    async function load() {
      const b = await supabase
        .from("businesses")
        .select("id,name,currency,logo_url,description,slug")
        .eq("slug", slug)
        .maybeSingle();
      if (!b.data) {
        setLoading(false);
        return;
      }
      setBusiness(b.data);
      const p = await supabase
        .from("products")
        .select("*")
        .eq("business_id", b.data.id)
        .eq("is_public", true)
        .order("created_at", { ascending: false });
      setProducts(p.data || []);
      setLoading(false);
    }
    load();
  }, [slug]);
  if (loading)
    return <main className="loading-screen">Loading catalogue...</main>;
  if (!business)
    return <main className="loading-screen">Catalogue not found.</main>;
  return (
    <div className="public-store">
      <header className="store-header">
        {business.logo_url ? (
          <img src={business.logo_url} alt={business.name} />
        ) : (
          <div className="brand-mark">{initials(business.name)}</div>
        )}
        <h1>{business.name}</h1>
        <p>{business.description || "Powered by ProfitsPilot"}</p>
      </header>
      <section className="catalogue-grid">
        {products.map((p) => (
          <div className="catalogue-card" key={p.id}>
            {p.image_url && <img src={p.image_url} alt={p.name} />}
            <h3>{p.name}</h3>
            <p>{money(p.sell_price, business.currency)}</p>
            <small>
              {Number(p.stock || 0) > 0 ? "Available" : "Unavailable"}
            </small>
          </div>
        ))}
      </section>
    </div>
  );
}

function Suppliers({
  user,
  business,
  myRole,
  suppliers,
  reload,
  writeActivity,
  notify,
}) {
  const [f, setF] = useState({
    name: "",
    website: "",
    email: "",
    phone: "",
    notes: "",
  });
  const mayAdd = canAddRole(myRole);
  async function addSupplier() {
    if (!mayAdd) return;
    if (!f.name.trim()) {
      notify("Enter a supplier name.", "error");
      return;
    }
    const result = await supabase
      .from("suppliers")
      .insert({ ...f, business_id: business.id, user_id: user.id });
    if (result.error) {
      notify(result.error.message, "error");
      return;
    }
    await writeActivity("Added Supplier", `${f.name} was added`);
    notify("Supplier added.");
    setF({ name: "", website: "", email: "", phone: "", notes: "" });
    reload();
  }
  async function removeSupplier(row) {
    const confirmed = confirm("Delete this supplier?");
    if (!confirmed) return;
    const result = await supabase.from("suppliers").delete().eq("id", row.id);
    if (result.error) {
      notify(result.error.message, "error");
      return;
    }
    await writeActivity("Deleted Supplier", `${row.name} was deleted`);
    notify("Supplier deleted.");
    reload();
  }
  return (
    <>
      <Header
        title="Suppliers"
        note="Track suppliers, websites, contact details, and notes."
      />
      {mayAdd && (
        <section className="card form">
          <input
            placeholder="Supplier name"
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
          <input
            placeholder="Website"
            value={f.website}
            onChange={(e) => setF({ ...f, website: e.target.value })}
          />
          <input
            placeholder="Email"
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
          />
          <input
            placeholder="Phone"
            value={f.phone}
            onChange={(e) => setF({ ...f, phone: e.target.value })}
          />
          <input
            placeholder="Notes"
            value={f.notes}
            onChange={(e) => setF({ ...f, notes: e.target.value })}
          />
          <button onClick={addSupplier}>
            <PlusCircle size={16} />
            Add Supplier
          </button>
        </section>
      )}
      <EditableTable
        rows={suppliers}
        cols={["name", "website", "email", "phone", "notes"]}
        onDelete={canDeleteRole(myRole) ? removeSupplier : null}
      />
    </>
  );
}

function Invoices({
  user,
  business,
  myRole,
  invoices,
  orders,
  customers,
  products,
  reload,
  writeActivity,
  notify,
  plan,
  setPage,
}) {
  const [f, setF] = useState({
    customer_name: "",
    customer_email: "",
    items: "",
    amount: "",
    status: "draft",
  });
  const mayAdd = canAddRole(myRole);
  async function createInvoice() {
    if (!plan.pdf) {
      notify("Invoices and PDF reports are a Pro feature.", "error");
      setPage("billing");
      return;
    }
    if (!mayAdd) return;
    const invoiceNumber = `INV-${Date.now()}`;
    const payload = {
      ...f,
      business_id: business.id,
      user_id: user.id,
      invoice_number: invoiceNumber,
      amount: Number(f.amount || 0),
      invoice_date: today(),
    };
    const result = await supabase.from("invoices").insert(payload);
    if (result.error) {
      notify(result.error.message, "error");
      return;
    }
    await writeActivity(
      "Created Invoice",
      `${invoiceNumber} for ${f.customer_name || "Customer"}`,
    );
    notify("Invoice created.");
    setF({
      customer_name: "",
      customer_email: "",
      items: "",
      amount: "",
      status: "draft",
    });
    reload();
  }
  function printInvoice(row) {
    const data = encodeInvoiceData({ business, invoice: row });
    window.open(`/invoice.html?data=${encodeURIComponent(data)}`, "_blank");
  }
  function emailInvoice(row) {
    const subject = encodeURIComponent(
      `Invoice ${row.invoice_number} from ${business.name}`,
    );
    const body = encodeURIComponent(
      `Hi ${row.customer_name || ""},\n\nHere is your invoice ${row.invoice_number} for ${money(row.amount, business.currency)}.\n\nThanks,\n${business.name}`,
    );
    window.location.href = `mailto:${row.customer_email || ""}?subject=${subject}&body=${body}`;
  }
  return (
    <>
      <Header
        title="Invoices"
        note="Create invoices, print/save PDFs, and open email receipts."
      />
      {!plan.pdf && <UpgradeCard setPage={setPage} />}
      {plan.pdf && mayAdd && (
        <section className="card form">
          <input
            placeholder="Customer name"
            value={f.customer_name}
            onChange={(e) => setF({ ...f, customer_name: e.target.value })}
          />
          <input
            placeholder="Customer email"
            value={f.customer_email}
            onChange={(e) => setF({ ...f, customer_email: e.target.value })}
          />
          <input
            placeholder="Items / description"
            value={f.items}
            onChange={(e) => setF({ ...f, items: e.target.value })}
          />
          <input
            type="number"
            placeholder="Amount"
            value={f.amount}
            onChange={(e) => setF({ ...f, amount: e.target.value })}
          />
          <select
            value={f.status}
            onChange={(e) => setF({ ...f, status: e.target.value })}
          >
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="paid">Paid</option>
          </select>
          <button onClick={createInvoice}>
            <FileSignature size={16} />
            Create Invoice
          </button>
        </section>
      )}
      <section className="card table-card">
        <table>
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Date</th>
              <th>Customer</th>
              <th>Email</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((row) => (
              <tr key={row.id}>
                <td>{row.invoice_number}</td>
                <td>{row.invoice_date}</td>
                <td>{row.customer_name}</td>
                <td>{row.customer_email}</td>
                <td>{money(row.amount, business.currency)}</td>
                <td>{titleCase(row.status)}</td>
                <td className="actions">
                  <button
                    className="secondary"
                    onClick={() => printInvoice(row)}
                  >
                    Print / PDF
                  </button>
                  <button onClick={() => emailInvoice(row)}>
                    <Mail size={14} />
                    Email
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

function RecurringExpenses({
  user,
  business,
  myRole,
  recurringExpenses = [],
  reload,
  writeActivity,
  notify,
}) {
  const [f, setF] = useState({
    name: "",
    category: "",
    amount: "",
    frequency: "monthly",
    next_due: today(),
    notes: "",
  });
  const mayAdd = canAddRole(myRole);

  async function addRecurring() {
    if (!mayAdd) return;
    if (!f.name.trim()) {
      notify("Enter a name.", "error");
      return;
    }
    const result = await supabase.from("recurring_expenses").insert({
      ...f,
      business_id: business.id,
      user_id: user.id,
      amount: Number(f.amount || 0),
    });
    if (result.error) {
      notify(result.error.message, "error");
      return;
    }
    await writeActivity(
      "Added Recurring Expense",
      `${f.name}: ${money(f.amount, business.currency)}`,
    );
    notify("Recurring expense added.");
    setF({
      name: "",
      category: "",
      amount: "",
      frequency: "monthly",
      next_due: today(),
      notes: "",
    });
    reload();
  }

  async function removeRecurring(row) {
    const confirmed = confirm("Delete this recurring expense?");
    if (!confirmed) return;
    const result = await supabase
      .from("recurring_expenses")
      .delete()
      .eq("id", row.id);
    if (result.error) {
      notify(result.error.message, "error");
      return;
    }
    await writeActivity("Deleted Recurring Expense", row.name);
    notify("Recurring expense deleted.");
    reload();
  }

  return (
    <>
      <Header
        title="Recurring Expenses"
        note="Manage regular costs such as rent, subscriptions, utilities, and software."
      />
      {mayAdd && (
        <section className="card form">
          <input
            placeholder="Name"
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
          <input
            placeholder="Category"
            value={f.category}
            onChange={(e) => setF({ ...f, category: e.target.value })}
          />
          <input
            type="number"
            placeholder="Amount"
            value={f.amount}
            onChange={(e) => setF({ ...f, amount: e.target.value })}
          />
          <select
            value={f.frequency}
            onChange={(e) => setF({ ...f, frequency: e.target.value })}
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
          <input
            type="date"
            value={f.next_due}
            onChange={(e) => setF({ ...f, next_due: e.target.value })}
          />
          <input
            placeholder="Notes"
            value={f.notes}
            onChange={(e) => setF({ ...f, notes: e.target.value })}
          />
          <button onClick={addRecurring}>
            <PlusCircle size={16} />
            Add Expense
          </button>
        </section>
      )}
      <section className="card table-card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Frequency</th>
              <th>Next Due</th>
              <th>Notes</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {recurringExpenses.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td>
                <td>{r.category}</td>
                <td>{money(r.amount, business.currency)}</td>
                <td>{titleCase(r.frequency)}</td>
                <td>{r.next_due}</td>
                <td>{r.notes}</td>
                <td>
                  {canDeleteRole(myRole) && (
                    <button
                      className="danger"
                      onClick={() => removeRecurring(r)}
                    >
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!recurringExpenses.length && (
          <p className="muted">No recurring expenses yet.</p>
        )}
      </section>
    </>
  );
}

function Billing({
  business,
  myRole,
  notify,
  isFounder,
  paymentRequests,
  paymentSettings,
  reload,
}) {
  const pay = publicPaymentSettings(paymentSettings);
  const [selectedPlan, setSelectedPlan] = useState("pro");
  const [method, setMethod] = useState(
    pay.bank_name ? "Bank Transfer" : "PayPal",
  );
  const [reference, setReference] = useState("");
  const [proof, setProof] = useState("");
  const proLink = import.meta.env.VITE_STRIPE_PRO_LINK || "";
  const businessLink = import.meta.env.VITE_STRIPE_BUSINESS_LINK || "";
  function go(link) {
    if (!link) {
      notify?.(
        "Stripe link not added yet. Use manual payment request instead.",
        "error",
      );
      return;
    }
    window.open(link, "_blank");
  }
  async function submitManualRequest() {
    if (myRole !== "owner") {
      notify("Only the Owner can request a plan upgrade.", "error");
      return;
    }
    const result = await supabase.from("payment_requests").insert({
      business_id: business.id,
      requested_plan: selectedPlan,
      payment_method: method,
      payment_reference: reference,
      proof_text: proof,
      status: "pending",
    });
    if (result.error) {
      notify(result.error.message, "error");
      return;
    }
    notify("Payment request submitted for review.");
    setReference("");
    setProof("");
    reload?.();
  }
  return (
    <>
      <Header
        title="Plans"
        note={
          isFounder
            ? "You have Founder Access. All premium features are unlocked."
            : "Upgrade ProfitsPilot with paid or manual plans."
        }
      />
      {isFounder && (
        <section className="card plan-card active-plan">
          <h2>
            <ShieldCheck size={18} /> Founder Access
          </h2>
          <p>
            You have the Business plan unlocked for free because this account is
            the founder account.
          </p>
        </section>
      )}
      <PricingCards
        onPro={myRole === "owner" && proLink ? () => go(proLink) : null}
        onBusiness={
          myRole === "owner" && businessLink ? () => go(businessLink) : null
        }
        currentPlan={isFounder ? "business" : business.plan || "free"}
      />
      {myRole !== "owner" && (
        <p className="error">Only the Owner should manage billing.</p>
      )}
      <section className="card payment-details-card">
        <h2>
          <Banknote size={18} /> Payment options
        </h2>
        {!pay.bank_name && !pay.paypal_email && !pay.paypal_link && (
          <p>Manual payments are unavailable for this workspace.</p>
        )}
        {pay.paypal_email && (
          <div className="payment-box">
            <b>PayPal</b>
            <p>{pay.paypal_email}</p>
          </div>
        )}
        {pay.paypal_link && (
          <div className="payment-box">
            <b>PayPal Link</b>
            <p>{pay.paypal_link}</p>
          </div>
        )}
        {pay.bank_name && (
          <div className="payment-box">
            <b>Bank Transfer</b>
            <p>Account Name: {pay.account_name}</p>
            <p>Bank: {pay.bank_name}</p>
            <p>Sort Code: {pay.sort_code}</p>
            <p>Account Number: {pay.account_number}</p>
            <p>Use your business name as the reference.</p>
          </div>
        )}
        {false && <p className="error">Payment details are available below.</p>}
      </section>
      {myRole === "owner" &&
        (pay.paypal_email || pay.paypal_link || pay.bank_name) && (
          <section className="card">
            <h2>
              <CreditCard size={18} /> Manual Payment Request
            </h2>
            <p>Submit the reference after completing payment.</p>
            <div className="form">
              <select
                value={selectedPlan}
                onChange={(e) => setSelectedPlan(e.target.value)}
              >
                <option value="pro">Pro</option>
                <option value="business">Business</option>
              </select>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                <option>Bank Transfer</option>
                <option>PayPal</option>
                <option>Cash / Other</option>
              </select>
              <input
                placeholder="Payment reference"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
              <input
                placeholder="Proof / note"
                value={proof}
                onChange={(e) => setProof(e.target.value)}
              />
              <button onClick={submitManualRequest}>Submit Request</button>
            </div>
          </section>
        )}
      <section className="card table-card">
        <h2>Payment Requests</h2>
        {paymentRequests?.length ? (
          <table>
            <thead>
              <tr>
                <th>Plan</th>
                <th>Method</th>
                <th>Reference</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {paymentRequests.map((r) => (
                <tr key={r.id}>
                  <td>{titleCase(r.requested_plan)}</td>
                  <td>{r.payment_method}</td>
                  <td>{r.payment_reference}</td>
                  <td>{titleCase(r.status)}</td>
                  <td>{new Date(r.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No payment requests yet.</p>
        )}
      </section>
    </>
  );
}

function AdminPayments({
  business,
  paymentRequests,
  paymentSettings,
  reload,
  notify,
}) {
  const [settings, setSettings] = useState(() =>
    publicPaymentSettings(paymentSettings),
  );
  useEffect(() => {
    setSettings(publicPaymentSettings(paymentSettings));
  }, [paymentSettings?.id]);
  async function saveSettings() {
    const payload = { ...settings, business_id: business.id };
    const result = paymentSettings?.id
      ? await supabase
          .from("payment_settings")
          .update(payload)
          .eq("id", paymentSettings.id)
      : await supabase.from("payment_settings").insert(payload);
    if (result.error) {
      notify(result.error.message, "error");
      return;
    }
    notify("Payment details saved.");
    reload();
  }
  async function approve(row) {
    if (
      !confirm(
        "Confirm you received payment and upgrade " +
          row.shop +
          " to " +
          row.requested_plan +
          "?",
      )
    )
      return;
    const result = await supabase.rpc("approve_payment_request", {
      target_request_id: row.id,
    });
    if (result.error) {
      notify(result.error.message, "error");
      return;
    }
    notify(result.data || "Payment approved.");
    reload();
  }
  async function reject(row) {
    const reason = prompt(
      "Reason for rejecting the request from " + row.shop + "?",
    );
    if (reason === null) return;
    const result = await supabase.rpc("pp_reject_request", {
      request_id: row.id,
      reason: reason.trim() || "Rejected",
    });
    if (result.error) {
      notify(result.error.message, "error");
      return;
    }
    notify("Payment rejected.");
    reload();
  }
  return (
    <>
      <p>
        All pending requests plus decisions on requests submitted in the
        selected period. Verify payment before approving an upgrade.
      </p>
      <section className="card table-card">
        <h2>Manual Payment Requests</h2>
        {paymentRequests?.length ? (
          <table>
            <thead>
              <tr>
                <th>Workspace</th>
                <th>Plan</th>
                <th>Method</th>
                <th>Reference</th>
                <th>Proof</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paymentRequests.map((r) => (
                <tr key={r.id}>
                  <td>{r.shop}</td>
                  <td>{titleCase(r.requested_plan)}</td>
                  <td>{r.payment_method}</td>
                  <td>{r.payment_reference}</td>
                  <td>{r.proof_text}</td>
                  <td>{titleCase(r.status)}</td>
                  <td>{new Date(r.created_at).toLocaleString()}</td>
                  <td className="actions">
                    {r.status === "pending" && (
                      <button onClick={() => approve(r)}>
                        <CheckCircle2 size={14} />
                        Approve
                      </button>
                    )}
                    {r.status === "pending" && (
                      <button className="danger" onClick={() => reject(r)}>
                        <XCircle size={14} />
                        Reject
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No payment requests yet.</p>
        )}
      </section>
      <details className="card">
        <summary>Payment instructions for {business.name}</summary>
        <p>
          These details are visible to customers. Do not enter private
          credentials.
        </p>{" "}
        <div className="form">
          <input
            placeholder="PayPal email"
            value={settings.paypal_email}
            onChange={(e) =>
              setSettings({ ...settings, paypal_email: e.target.value })
            }
          />
          <input
            placeholder="PayPal.Me link"
            value={settings.paypal_link}
            onChange={(e) =>
              setSettings({ ...settings, paypal_link: e.target.value })
            }
          />
          <input
            placeholder="Account name"
            value={settings.account_name}
            onChange={(e) =>
              setSettings({ ...settings, account_name: e.target.value })
            }
          />
          <input
            placeholder="Bank name"
            value={settings.bank_name}
            onChange={(e) =>
              setSettings({ ...settings, bank_name: e.target.value })
            }
          />
          <input
            placeholder="Sort code"
            value={settings.sort_code}
            onChange={(e) =>
              setSettings({ ...settings, sort_code: e.target.value })
            }
          />
          <input
            placeholder="Account number"
            value={settings.account_number}
            onChange={(e) =>
              setSettings({ ...settings, account_number: e.target.value })
            }
          />
          <button onClick={saveSettings}>Save Payment Details</button>
        </div>
      </details>
    </>
  );
}

function PricingCards({
  onFree,
  onPro,
  onBusiness,
  currentPlan = "free",
  publicMode = false,
}) {
  return (
    <div className="pricing">
      <Plan
        name="Free"
        price="£0"
        active={!publicMode && currentPlan === "free"}
        onClick={publicMode ? onFree : undefined}
        actionLabel="Start free"
        features={[
          "25 Products",
          "3 Team Members",
          "Basic Dashboard",
          "CSV Export",
        ]}
      />
      <Plan
        name="Pro"
        price="£4.99/mo"
        active={!publicMode && currentPlan === "pro"}
        onClick={onPro}
        actionLabel={publicMode ? "Get started" : "Upgrade"}
        features={[
          "500 Products",
          "10 Team Members",
          "Customer Tracking",
          "Channel reports",
          "PDF Reports",
          "Public Catalogue",
        ]}
      />
      <Plan
        name="Business"
        price="£12.99/mo"
        active={!publicMode && currentPlan === "business"}
        onClick={onBusiness}
        actionLabel={publicMode ? "Get started" : "Upgrade"}
        features={[
          "99,999 products",
          "99,999 members",
          "Channel reports",
          "PDF reports",
          "Public catalogue",
        ]}
      />
    </div>
  );
}
function Plan({
  name,
  price,
  features,
  onClick,
  active,
  actionLabel = "Upgrade",
}) {
  return (
    <section className={`card plan-card ${active ? "active-plan" : ""}`}>
      <h2>{name}</h2>
      <h1>{price}</h1>
      {active && <p className="success">Current Plan</p>}
      <ul>
        {features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {onClick && <button onClick={onClick}>{actionLabel}</button>}
    </section>
  );
}

function Reports({
  orders: allOrders,
  costs: allCosts,
  products,
  business,
  notify,
  plan,
  setPage,
}) {
  const [month, pick] = useState("");
  const orders = allOrders.filter(
      (o) => !month || o.order_date.startsWith(month),
    ),
    costs = allCosts.filter((c) => !month || c.cost_date.startsWith(month)),
    stats = figures(orders, costs);
  const selectMonth = (
    <div className="tools no-print">
      <label>
        Report month{" "}
        <input
          type="month"
          value={month}
          onChange={(e) => pick(e.target.value)}
        />
      </label>
      <button className="secondary" onClick={() => pick("")}>
        All time
      </button>
    </div>
  );
  function exportCSV() {
    const lines = [
      "Type,Date,Name,Website/Platform,Qty/Category,Amount,Fees,Shipping,Unit cost,Refund,Returned,Stock purchase",
    ];
    const line = (values) =>
      lines.push(
        values
          .map((v) => {
            const t = String(v ?? "");
            return (
              '"' +
              (/^[=+@-]/.test(t) ? "'" : "") +
              t.replaceAll('"', '""') +
              '"'
            );
          })
          .join(","),
      );
    orders.forEach((o) =>
      line([
        "ORDER",
        o.order_date,
        o.product,
        o.platform,
        o.quantity,
        o.sale_price,
        o.fees,
        o.shipping,
        o.pp_unit_cost,
        o.pp_refund,
        o.pp_returned,
        "",
      ]),
    );
    costs.forEach((c) =>
      line([
        "COST",
        c.cost_date,
        c.description,
        c.website,
        c.category,
        c.amount,
        "",
        "",
        "",
        "",
        "",
        c.pp_stock_purchase,
      ]),
    );
    products.forEach((p) =>
      line([
        "PRODUCT",
        "",
        p.name,
        p.supplier,
        p.stock,
        p.sell_price,
        "",
        "",
        p.buy_price,
        "",
        "",
        "",
      ]),
    );
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "profitspilot-report.csv";
    a.click();
    notify?.("CSV exported.");
  }
  function printReport() {
    window.print();
    notify?.("Print dialog opened.");
  }
  const cash = (v) => money(v, business.currency);
  const groups = new Map();
  for (const o of orders) {
    const key = o.platform?.trim() || "Unspecified";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(o);
  }
  return (
    <>
      <div className="row">
        <h1>Reports</h1>
        <div className="tools no-print">
          <button onClick={exportCSV}>
            <Download size={16} />
            Export CSV
          </button>
          {plan.pdf && (
            <button className="secondary" onClick={printReport}>
              Print / Save PDF
            </button>
          )}
        </div>
      </div>
      {selectMonth}
      <section className="card">
        <h2>
          {business.name} · {month || "All time"}
        </h2>
        {[
          ["Gross sales", stats.revenue + stats.refunds],
          ["Refunds", -stats.refunds],
          ["Revenue", stats.revenue],
          ["Cost of goods", -stats.goods],
          ["Fees and postage", -stats.fees],
          ["Operating expenses", -stats.costTotal],
        ].map(([k, v]) => (
          <div key={k} className="line row">
            {k}
            <b>{cash(v)}</b>
          </div>
        ))}
        <div className="estimate">
          {stats.missing ? "Provisional profit" : "Net profit"}
          <strong>{cash(stats.profit)}</strong>
        </div>
        {stats.missing > 0 && (
          <p>
            Missing unit costs on {stats.missing}{" "}
            {stats.missing === 1 ? "sale" : "sales"}. Check stock purchases in
            Expenses to avoid counting them twice.{" "}
            <button
              className="plain no-print"
              onClick={() => setPage("orders", "missing")}
            >
              Review all →
            </button>
          </p>
        )}
      </section>
      {plan.analytics && groups.size > 0 && (
        <section className="card">
          <h2>Sales by channel</h2>
          <p>
            Profit before operating expenses
            {stats.missing ? " · Provisional" : ""}
          </p>
          {[...groups].map(([k, list]) => {
            const n = figures(list, []);
            return (
              <div className="row line" key={k}>
                <b>{k}</b>
                <span>
                  {list.length} sales · {cash(n.revenue)} revenue
                </span>
                <b>{cash(n.profit)} profit</b>
              </div>
            );
          })}
        </section>
      )}
      <p className="no-print">
        CSV includes transactions for the selected period and current inventory.
      </p>
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
