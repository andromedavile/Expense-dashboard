import { useState, useEffect, useMemo, useRef } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Search,
  Trash2,
  Download,
  Upload,
  Undo2,
  Moon,
  Sun,
  LogIn,
  LogOut,
  Zap,
  Lock,
  Settings,
  X,
  Eye,
  EyeOff,
  Plus,
} from "lucide-react";
import ThreeBackground from "./ThreeBackground.jsx";

const categories = ["Food", "Housing", "Transport", "Entertainment", "Shopping", "Other"];
const frequencies = ["One-time", "Daily", "Weekly", "Biweekly", "Monthly", "Quarterly", "Yearly"];
const CURRENCIES = [
  { code: "CAD", symbol: "C$", label: "Canadian Dollar" },
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "GBP", symbol: "£", label: "British Pound" },
  { code: "JPY", symbol: "¥", label: "Japanese Yen" },
  { code: "AUD", symbol: "A$", label: "Australian Dollar" },
];

function parseCSVLine(text) {
  const result = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(0);
  const shownRef = useRef(0);
  useEffect(() => {
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = shownRef.current;
    if (reduceMotion || from === target) {
      shownRef.current = target;
      setValue(target);
      return;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = from + (target - from) * eased;
      shownRef.current = v;
      setValue(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

function ProgressRing({ pct, size = 96, stroke = 9, over = false, children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, pct));
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="ring-svg">
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          className={`ring-fill ${over ? "over" : ""}`}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [savingsGoal, setSavingsGoal] = useState(0);
  const [currency, setCurrency] = useState("CAD");
  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [frequency, setFrequency] = useState("One-time");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [error, setError] = useState("");
  const [importMsg, setImportMsg] = useState("");
  const [lastDeleted, setLastDeleted] = useState(null);

  const [darkMode, setDarkMode] = useState(true);
  const toggleTheme = () => setDarkMode((d) => !d);

  const [user, setUser] = useState(null);
  const [authToken, setAuthToken] = useState(() => localStorage.getItem("cf_jwt") || null);

  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [authMode, setAuthMode] = useState("signin");
  const [authMsg, setAuthMsg] = useState("");

  const [quickAmount, setQuickAmount] = useState("");
  const [quickTitle, setQuickTitle] = useState("");
  const [quickCategory, setQuickCategory] = useState("Food");
  const [quickFrequency, setQuickFrequency] = useState("One-time");

  const [activeTab, setActiveTab] = useState("overview");

  const API_URL = "https://expense-dashboard.andromedavile.workers.dev/api";

  const resetToBlank = () => {
    setExpenses([]);
    setMonthlyIncome(0);
    setSavingsGoal(0);
    setLastDeleted(null);
    setError("");
    setImportMsg("");
  };

  useEffect(() => {
    const token = localStorage.getItem("cf_jwt");
    const savedUser = localStorage.getItem("cf_user");
    if (token && savedUser) {
      setAuthToken(token);
      setUser(JSON.parse(savedUser));
    }
  }, []);

  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/data`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (!res.ok) throw new Error("Failed to fetch user data");
        const data = await res.json();
        if (cancelled) return;

        setExpenses(data.expenses || []);
        setMonthlyIncome(data.settings?.monthly_income || 0);
        setSavingsGoal(data.settings?.savings_goal || 0);
      } catch (err) {
        console.error("Fetch data error:", err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const updateSettings = async (newIncome, newGoal) => {
    setMonthlyIncome(newIncome);
    setSavingsGoal(newGoal);
    if (!authToken) return;
    try {
      await fetch(`${API_URL}/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ monthly_income: newIncome, savings_goal: newGoal, opening_balance: 0 }),
      });
    } catch (err) {
      console.error("Failed to sync settings:", err);
    }
  };

  const signInOrUp = async (e) => {
    e.preventDefault();
    setAuthMsg("");
    const endpoint = authMode === "signin" ? `${API_URL}/login` : `${API_URL}/signup`;

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authEmail, password: authPassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthMsg(data.error || "Authentication failed");
        return;
      }

      if (authMode === "signup") {
        setAuthMsg("Account created successfully! Please sign in.");
        setAuthMode("signin");
      } else {
        localStorage.setItem("cf_jwt", data.token);
        localStorage.setItem("cf_user", JSON.stringify(data.user));
        setAuthToken(data.token);
        setUser(data.user);
        resetToBlank();
      }
    } catch {
      setAuthMsg("Network error connecting to Cloudflare backend.");
    }
  };

  const signOut = () => {
    localStorage.removeItem("cf_jwt");
    localStorage.removeItem("cf_user");
    setAuthToken(null);
    setUser(null);
    resetToBlank();
    setActiveTab("overview");
  };

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysPassed = Math.min(now.getDate(), daysInMonth);
  const daysLeft = daysInMonth - daysPassed;

  const total = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const balance = monthlyIncome - total;
  const savings = Math.max(balance, 0);
  const dailyAvg = daysPassed > 0 ? total / daysPassed : total;
  const projected = Math.round(dailyAvg * daysInMonth);

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      const okSearch = (e.title || "").toLowerCase().includes(search.toLowerCase()) || (e.category || "").toLowerCase().includes(search.toLowerCase());
      const okFilter = filter === "All" || e.category === filter;
      return okSearch && okFilter;
    });
  }, [expenses, search, filter]);

  const isFixedExpense = (e) => e.frequency && e.frequency !== "One-time";
  const fixedList = filtered.filter(isFixedExpense);
  const flexList = filtered.filter((e) => !isFixedExpense(e));
  const fixedTotal = fixedList.reduce((s, e) => s + Number(e.amount || 0), 0);
  const flexTotal = flexList.reduce((s, e) => s + Number(e.amount || 0), 0);

  const animatedIncome = useCountUp(monthlyIncome);
  const animatedTotal = useCountUp(total);
  const animatedBalance = useCountUp(balance);
  const animatedSavings = useCountUp(savings);
  const spentPct = monthlyIncome > 0 ? Math.min(total / monthlyIncome, 1) : 0;
  const animatedSpentPct = useCountUp(spentPct);

  const doAddExpense = async (cleanTitle, num, cat, d, freq) => {
    const tempId = Date.now() + Math.random();
    const newExp = { id: tempId, title: cleanTitle, amount: num, category: cat, date: d, frequency: freq || "One-time" };
    setExpenses((prev) => [newExp, ...prev]);

    if (!authToken) return;
    try {
      const res = await fetch(`${API_URL}/expenses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          amount: num,
          category: cat,
          date: d,
          frequency: freq || "One-time",
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.id) {
          setExpenses((prev) => prev.map((e) => (e.id === tempId ? { ...e, id: data.id } : e)));
        }
      }
    } catch (err) {
      console.error("Failed to save expense:", err);
    }
  };

  const addExpense = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const num = Number(amount);
    if (!cleanTitle) {
      setError("Add a title first.");
      return;
    }
    if (!num || num <= 0) {
      setError("Amount must be more than $0.");
      return;
    }
    setError("");
    doAddExpense(cleanTitle, num, category, date, frequency);
    setTitle("");
    setAmount("");
    setFrequency("One-time");
  };

  const quickAdd = (e) => {
    e.preventDefault();
    const num = Number(quickAmount);
    const t = quickTitle.trim() || "Quick expense";
    if (!num || num <= 0) {
      setError("Quick add needs an amount over $0.");
      return;
    }
    setError("");
    const d = new Date().toISOString().slice(0, 10);
    doAddExpense(t, num, quickCategory, d, quickFrequency);
    setQuickAmount("");
    setQuickTitle("");
  };

  const deleteExpense = async (id) => {
    const found = expenses.find((e) => e.id === id);
    if (!found) return;
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    setLastDeleted(found);

    if (!authToken) return;
    try {
      await fetch(`${API_URL}/expenses/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
    } catch (err) {
      console.error("Failed to delete expense:", err);
    }
  };

  const undoDelete = () => {
    if (!lastDeleted) return;
    doAddExpense(lastDeleted.title, lastDeleted.amount, lastDeleted.category, lastDeleted.date, lastDeleted.frequency);
    setLastDeleted(null);
  };

  // Robust CSV Parser ignoring account numbers and tagging account sources
  const importCSV = async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) {
      setImportMsg("CSV file is empty.");
      return;
    }

    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const parts = parseCSVLine(lines[i]);
      if (parts.length < 7) continue;

      const rawAccountType = parts[0]?.trim() || ""; // e.g. "MasterCard", "Chequing", "Savings"
      const dateStr = parts[2]?.trim();
      const description = parts[4]?.trim() || "Transaction";
      const amountStr = parts[6]?.trim();

      const amt = Number(amountStr);
      if (isNaN(amt) || amt === 0) continue;

      // Filter out credit card payment credits
      if (rawAccountType.toLowerCase().includes("mastercard") && amt > 0 && description.toLowerCase().includes("payment")) {
        continue;
      }

      // Filter out savings transfers if desired, or handle them
      if (rawAccountType.toLowerCase().includes("savings") && description.toLowerCase().includes("transfer")) {
        continue;
      }

      const expenseAmount = Math.abs(amt);

      // Determine account tag label
      let accountTag = "Debit";
      if (rawAccountType.toLowerCase().includes("mastercard") || rawAccountType.toLowerCase().includes("credit")) {
        accountTag = "Credit (MasterCard)";
      } else if (rawAccountType.toLowerCase().includes("saving")) {
        accountTag = "Savings";
      } else if (rawAccountType.toLowerCase().includes("chequing") || rawAccountType.toLowerCase().includes("checking")) {
        accountTag = "Chequing";
      }

      // Prepend account tag to title or store cleanly
      const taggedTitle = `[${accountTag}] ${description}`;

      // Auto-categorize
      let assignedCategory = "Other";
      const dLower = description.toLowerCase();
      if (dLower.includes("uber") || dLower.includes("presto") || dLower.includes("transit") || dLower.includes("lyft") || dLower.includes("airline")) {
        assignedCategory = "Transport";
      } else if (
        dLower.includes("mcdonald") ||
        dLower.includes("fox") ||
        dLower.includes("food") ||
        dLower.includes("grocery") ||
        dLower.includes("wal-mart") ||
        dLower.includes("dollarama") ||
        dLower.includes("cafe") ||
        dLower.includes("restaurant")
      ) {
        assignedCategory = "Food";
      } else if (dLower.includes("netflix") || dLower.includes("spotify") || dLower.includes("prime")) {
        assignedCategory = "Entertainment";
      } else if (dLower.includes("amazon") || dLower.includes("shopping") || dLower.includes("store")) {
        assignedCategory = "Shopping";
      }

      let formattedDate = new Date().toISOString().slice(0, 10);
      if (dateStr) {
        const parsed = new Date(dateStr);
        if (!isNaN(parsed.getTime())) {
          formattedDate = parsed.toISOString().slice(0, 10);
        }
      }

      rows.push({
        title: taggedTitle,
        amount: expenseAmount,
        category: assignedCategory,
        date: formattedDate,
        frequency: "One-time",
      });
    }

    if (rows.length > 0) {
      for (const r of rows) {
        await doAddExpense(r.title, r.amount, r.category, r.date, r.frequency);
      }
      setImportMsg(`Successfully imported and filtered ${rows.length} transactions (account numbers excluded).`);
    } else {
      setImportMsg("No valid transactions found in CSV.");
    }
    ev.target.value = "";
  };

  const exportCSV = () => {
    const header = "Title,Amount,Category,Date,Frequency\n";
    const rows = expenses
      .map((e) => `"${(e.title || "").replace(/"/g, '""')}",${e.amount},${e.category},${e.date},${e.frequency || "One-time"}`)
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "expenses.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const currencySymbol = CURRENCIES.find((c) => c.code === currency)?.symbol || "$";

  if (!user) {
    return (
      <div className={`app login-page ${darkMode ? "dark" : ""}`}>
        <ThreeBackground dark={darkMode} />
        <div className="login-top">
          <div className="brand-lockup">
            <span className="brand-mark">
              <span className="brand-primary">Money</span> <span className="brand-accent">Dashboard</span>
            </span>
          </div>
          <button type="button" className="ghost-btn" onClick={toggleTheme}>
            {darkMode ? <Sun size={15} /> : <Moon size={15} />} {darkMode ? "Light mode" : "Dark mode"}
          </button>
        </div>

        <div className="login-wrap">
          <div className="login-card">
            <h2>{authMode === "signup" ? "Create your account" : "Welcome back"}</h2>
            <p>{authMode === "signup" ? "Sign up to store your data securely on Cloudflare." : "Sign in to access your expenses."}</p>

            <form onSubmit={signInOrUp} className="login-form">
              <div className="field">
                <label htmlFor="login-email">Email</label>
                <input
                  id="login-email"
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="login-password">Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    id="login-password"
                    type={showAuthPassword ? "text" : "password"}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Your password"
                    style={{ width: "100%", paddingRight: 40 }}
                    required
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setShowAuthPassword(!showAuthPassword)}
                    style={{ position: "absolute", right: 2, top: 0, border: "none", background: "transparent" }}
                  >
                    {showAuthPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {authMsg && <div className="form-error">{authMsg}</div>}

              <button type="submit">
                <LogIn size={16} /> {authMode === "signup" ? "Sign up" : "Sign in"}
              </button>
            </form>

            <button
              type="button"
              className="login-toggle"
              onClick={() => {
                setAuthMsg("");
                setAuthMode(authMode === "signup" ? "signin" : "signup");
              }}
            >
              {authMode === "signup" ? "Have an account? Sign in" : "No account? Sign up"}
            </button>

            <p className="login-note">
              <Lock size={13} /> Powered by Cloudflare Workers &amp; D1 Database.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const renderLedgerRow = (e) => (
    <div key={e.id} className="ledger-row">
      <div className="ledger-main">
        <span className="ledger-title">{e.title}</span>
        <div className="ledger-meta">
          <span>{e.category}</span>
          {e.frequency && e.frequency !== "One-time" && <span>• {e.frequency}</span>}
          <span>• {e.date}</span>
        </div>
      </div>
      <div className="ledger-right">
        <span className="row-amount">
          {currencySymbol}
          {Number(e.amount || 0).toFixed(2)}
        </span>
        <div className="row-actions">
          <button type="button" className="row-icon-btn del" onClick={() => deleteExpense(e.id)} title="Delete">
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`app ${darkMode ? "dark" : ""}`}>
      <ThreeBackground dark={darkMode} />
      <div className="app-content">
        <nav className="topbar">
          <div className="brand-lockup">
            <span className="brand-mark">
              <span className="brand-primary">Money</span> <span className="brand-accent">Dashboard</span>
            </span>
          </div>

          <div className="nav-links">
            <button
              type="button"
              className={`nav-link ${activeTab === "overview" ? "active" : ""}`}
              onClick={() => setActiveTab("overview")}
            >
              Overview
            </button>
            <button
              type="button"
              className={`nav-link ${activeTab === "ledger" ? "active" : ""}`}
              onClick={() => setActiveTab("ledger")}
            >
              Ledger
            </button>
            <button
              type="button"
              className={`nav-link ${activeTab === "settings" ? "active" : ""}`}
              onClick={() => setActiveTab("settings")}
            >
              Settings
            </button>
          </div>

          <div className="topbar-actions">
            <button type="button" className="icon-btn" onClick={toggleTheme} title="Toggle Theme">
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button type="button" className="ghost-btn" onClick={signOut}>
              <LogOut size={15} /> Sign out
            </button>
          </div>
        </nav>

        <div className="workspace-bar">
          <div className="workspace-greeting">
            <h1>Cashflow &amp; Expenses</h1>
            <div className="workspace-meta">
              <span>{user.email}</span>
              <span>•</span>
              <span>{daysLeft} days left in period</span>
              <span>•</span>
              <span className="mono">
                Projected: {currencySymbol}
                {projected}
              </span>
            </div>
          </div>

          <div className="workspace-controls">
            <label className="inline-field">
              Income ({currencySymbol})
              <input
                type="number"
                value={monthlyIncome}
                onChange={(e) => updateSettings(Number(e.target.value) || 0, savingsGoal)}
              />
            </label>
            <label className="inline-field">
              Goal ({currencySymbol})
              <input
                type="number"
                value={savingsGoal}
                onChange={(e) => updateSettings(monthlyIncome, Number(e.target.value) || 0)}
              />
            </label>
            <label className="ghost-btn" style={{ cursor: "pointer", margin: 0 }}>
              <Upload size={15} /> Import CSV
              <input type="file" accept=".csv" onChange={importCSV} style={{ display: "none" }} />
            </label>
            <button type="button" className="ghost-btn" onClick={exportCSV}>
              <Download size={15} /> Export
            </button>
          </div>
        </div>

        {importMsg && (
          <div className="alert-banner" style={{ borderColor: "var(--good)", background: "var(--good-tint)", color: "var(--good)" }}>
            <span>{importMsg}</span>
            <button type="button" className="icon-btn" onClick={() => setImportMsg("")} style={{ width: 28, height: 28 }}>
              <X size={14} />
            </button>
          </div>
        )}

        {error && <div className="form-error">{error}</div>}

        {activeTab === "settings" ? (
          <div className="tab-stage settings-grid">
            <div className="card">
              <div className="card-head">
                <h3>
                  <Settings size={16} style={{ verticalAlign: "-2px", marginRight: 6 }} />
                  Currency &amp; Display Preferences
                </h3>
              </div>
              <div className="field">
                <label>Currency Display</label>
                <div style={{ position: "relative" }}>
                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={() => setShowCurrencyDropdown(!showCurrencyDropdown)}
                    style={{ width: "100%", justifyContent: "space-between" }}
                  >
                    <span>
                      {currencySymbol} {currency}
                    </span>
                    <span>▼</span>
                  </button>
                  {showCurrencyDropdown && (
                    <div className="currency-dropdown">
                      {CURRENCIES.map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          className="currency-option"
                          onClick={() => {
                            setCurrency(c.code);
                            setShowCurrencyDropdown(false);
                          }}
                        >
                          <span>
                            {c.symbol} {c.code}
                          </span>
                          <small className="card-sub">{c.label}</small>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="tab-stage">
            <div className="stats-grid">
              <div className="card stat">
                <div className="stat-icon income">
                  <Wallet size={20} />
                </div>
                <div>
                  <span className="stat-label">Monthly Income</span>
                  <strong>
                    {currencySymbol}
                    {animatedIncome.toFixed(2)}
                  </strong>
                  <span className="stat-note">Target budget base</span>
                </div>
              </div>

              <div className="card stat">
                <div className="stat-icon spent">
                  <TrendingDown size={20} />
                </div>
                <div>
                  <span className="stat-label">Total Spent</span>
                  <strong>
                    {currencySymbol}
                    {animatedTotal.toFixed(2)}
                  </strong>
                  <span className="stat-note">{expenses.length} entries</span>
                </div>
              </div>

              <div className="card stat">
                <div className="stat-icon balance">
                  <TrendingUp size={20} />
                </div>
                <div>
                  <span className="stat-label">Balance Left</span>
                  <strong className={balance < 0 ? "danger" : "good"}>
                    {currencySymbol}
                    {animatedBalance.toFixed(2)}
                  </strong>
                  <span className="stat-note">{balance < 0 ? "Deficit" : "Available"}</span>
                </div>
              </div>

              <div className="card stat">
                <div className="stat-icon savings">
                  <PiggyBank size={20} />
                </div>
                <div>
                  <span className="stat-label">Savings</span>
                  <strong>
                    {currencySymbol}
                    {animatedSavings.toFixed(2)}
                  </strong>
                  <span className="stat-note">
                    Goal: {currencySymbol}
                    {savingsGoal.toFixed(0)}
                  </span>
                </div>
              </div>

              <div className="card stat ring-card">
                <ProgressRing pct={animatedSpentPct} size={86} stroke={8} over={total > monthlyIncome && monthlyIncome > 0}>
                  <strong>{Math.round(animatedSpentPct * 100)}%</strong>
                  <span>used</span>
                </ProgressRing>
                <div>
                  <span className="stat-label">Income Used</span>
                  <strong className={total > monthlyIncome && monthlyIncome > 0 ? "danger" : "good"}>
                    {total > monthlyIncome && monthlyIncome > 0 ? "Over" : "Healthy"}
                  </strong>
                  <span className="stat-note">Of monthly income</span>
                </div>
              </div>
            </div>

            <div className="card quick-add-card">
              <div className="card-head">
                <h3>
                  <Zap size={16} style={{ verticalAlign: "-2px", marginRight: 6 }} />
                  Quick Add Expense
                </h3>
                <span className="card-sub">Logs immediately for {new Date().toISOString().slice(0, 10)}</span>
              </div>
              <form onSubmit={quickAdd} className="quick-form">
                <input
                  type="number"
                  step="0.01"
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(e.target.value)}
                  placeholder={`Amount (${currencySymbol})`}
                  required
                />
                <input
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder="Description (e.g. Groceries, Presto)"
                />
                <select value={quickCategory} onChange={(e) => setQuickCategory(e.target.value)}>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <select value={quickFrequency} onChange={(e) => setQuickFrequency(e.target.value)}>
                  {frequencies.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
                <button type="submit">
                  <Plus size={15} /> Add Entry
                </button>
              </form>
            </div>

            <div className="overview-lower" style={{ marginBottom: 18 }}>
              <div className="card">
                <div className="card-head">
                  <h3>Transaction Ledger</h3>
                  <span className="card-sub">{filtered.length} shown</span>
                </div>
                <div className="ledger-toolbar">
                  <div className="search-box">
                    <Search size={15} />
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search expenses or account (e.g. Credit, Chequing)..." />
                  </div>
                  <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                    <option>All</option>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                {filtered.length === 0 ? (
                  <div className="empty-state">
                    <p>No expenses match your filter. Add an entry above or import your bank CSV.</p>
                  </div>
                ) : (
                  <div className="ledger-list">{filtered.map(renderLedgerRow)}</div>
                )}
              </div>

              <form onSubmit={addExpense} className="card modal-form" style={{ marginTop: 0 }}>
                <div className="card-head" style={{ marginBottom: 4 }}>
                  <h3>Detailed Entry</h3>
                  <span className="card-sub">Custom date &amp; recurrence</span>
                </div>
                <div className="field">
                  <label>Description</label>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What did you spend on?" />
                </div>
                <div className="field">
                  <label>Amount ({currencySymbol})</label>
                  <input
                    type="number"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="field">
                  <label>Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)}>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Frequency</label>
                  <select value={frequency} onChange={(e) => setFrequency(e.target.value)}>
                    {frequencies.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Date</label>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </div>
                <button type="submit">Add Expense</button>
              </form>
            </div>

            <div className="two-col-grid">
              <div className="card">
                <div className="card-head">
                  <h3>Fixed Expenses</h3>
                  <span className="mono card-sub">
                    {currencySymbol}
                    {fixedTotal.toFixed(2)}
                  </span>
                </div>
                {fixedList.length === 0 ? (
                  <p className="card-sub">No recurring fixed expenses logged.</p>
                ) : (
                  <div className="ledger-list">{fixedList.map(renderLedgerRow)}</div>
                )}
              </div>

              <div className="card">
                <div className="card-head">
                  <h3>Flexible Spending</h3>
                  <span className="mono card-sub">
                    {currencySymbol}
                    {flexTotal.toFixed(2)}
                  </span>
                </div>
                {flexList.length === 0 ? (
                  <p className="card-sub">No one-time flexible expenses logged.</p>
                ) : (
                  <div className="ledger-list">{flexList.map(renderLedgerRow)}</div>
                )}
              </div>
            </div>
          </div>
        )}

        {lastDeleted && (
          <div className="toast">
            <span>
              Deleted {lastDeleted.title} ({currencySymbol}
              {Number(lastDeleted.amount || 0).toFixed(2)})
            </span>
            <button type="button" className="ghost-btn" onClick={undoDelete}>
              <Undo2 size={14} /> Undo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}