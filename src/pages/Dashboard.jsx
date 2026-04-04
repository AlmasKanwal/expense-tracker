import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  doc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase/config";

// ── Categories ────────────────────────────────────────────────
const EXPENSE_CATS = [
  "Food & Dining",
  "Transport",
  "Shopping",
  "Bills & Utilities",
  "Health",
  "Entertainment",
  "Education",
  "Rent",
  "Other",
];

const INCOME_SOURCES = [
  "Salary",
  "Freelance",
  "Business",
  "Gift",
  "Investment",
  "Part-time",
  "Other",
];

// Category icons map
const CAT_ICONS = {
  "Food & Dining":    "fa-utensils",
  "Transport":        "fa-car",
  "Shopping":         "fa-bag-shopping",
  "Bills & Utilities":"fa-file-invoice",
  "Health":           "fa-heart-pulse",
  "Entertainment":    "fa-gamepad",
  "Education":        "fa-graduation-cap",
  "Rent":             "fa-house",
  "Salary":           "fa-briefcase",
  "Freelance":        "fa-laptop",
  "Business":         "fa-store",
  "Gift":             "fa-gift",
  "Investment":       "fa-chart-pie",
  "Part-time":        "fa-clock",
  "Other":            "fa-circle-dot",
};

// ── Helper: format number ──────────────────────────────────────
function fmt(n) {
  return Number(n).toLocaleString("en-PK", { minimumFractionDigits: 0 });
}

// ── Helper: format date display ────────────────────────────────
function fmtDate(d) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-PK", {
    day: "numeric", month: "short", year: "numeric",
  });
}

// ── Empty form ─────────────────────────────────────────────────
const emptyForm = {
  title: "",
  amount: "",
  category: "",
  date: new Date().toISOString().split("T")[0],
  note: "",
};

// ══════════════════════════════════════════════════════════════
export default function Dashboard() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  // All entries from Firestore
  const [entries, setEntries] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  // Which page: "dashboard" or "entries"
  const [page, setPage] = useState("dashboard");

  // Sidebar open on mobile
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Modal: null = closed, "expense" or "income" = open
  const [modal, setModal] = useState(null);

  // If editing, store the entry id
  const [editId, setEditId] = useState(null);

  // Form data for modal
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Filters for entries page
  const [filterType, setFilterType] = useState("all");
  const [filterCat, setFilterCat] = useState("all");

  // ── Fetch entries from Firestore ────────────────────────────
  async function fetchEntries() {
    setLoadingData(true);
    try {
      const q = query(
        collection(db, "entries"),
        where("userId", "==", currentUser.uid),
        orderBy("createdAt", "desc")
      );
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setEntries(list);
    } catch (err) {
      console.error("Fetch error:", err);
      // If index not ready, still try without orderBy
      try {
        const q2 = query(
          collection(db, "entries"),
          where("userId", "==", currentUser.uid)
        );
        const snap2 = await getDocs(q2);
        const list2 = snap2.docs.map((d) => ({ id: d.id, ...d.data() }));
        // Sort manually by date
        list2.sort((a, b) => new Date(b.date) - new Date(a.date));
        setEntries(list2);
      } catch (err2) {
        console.error("Fallback fetch error:", err2);
      }
    }
    setLoadingData(false);
  }

  useEffect(() => {
    fetchEntries();
  }, []);

  // ── Open modal to ADD ────────────────────────────────────────
  function openAdd(type) {
    setModal(type);
    setEditId(null);
    setForm(emptyForm);
    setFormError("");
  }

  // ── Open modal to EDIT ───────────────────────────────────────
  function openEdit(entry) {
    setModal(entry.type);
    setEditId(entry.id);
    setForm({
      title:    entry.title,
      amount:   entry.amount,
      category: entry.category,
      date:     entry.date,
      note:     entry.note || "",
    });
    setFormError("");
  }

  // ── Close modal ──────────────────────────────────────────────
  function closeModal() {
    setModal(null);
    setEditId(null);
    setForm(emptyForm);
    setFormError("");
  }

  // ── Save (add or edit) ───────────────────────────────────────
  async function saveEntry() {
    // Validate
    if (!form.title.trim()) return setFormError("Please enter a title.");
    if (!form.amount || Number(form.amount) <= 0) return setFormError("Please enter a valid amount.");
    if (!form.category) return setFormError("Please select a category.");
    if (!form.date) return setFormError("Please select a date.");

    setFormError("");
    setSaving(true);

    const data = {
      userId:   currentUser.uid,
      type:     modal,            // "expense" or "income"
      title:    form.title.trim(),
      amount:   Number(form.amount),
      category: form.category,
      date:     form.date,
      note:     form.note.trim(),
      createdAt: serverTimestamp(),
    };

    try {
      if (editId) {
        // Update existing
        await updateDoc(doc(db, "entries", editId), data);
      } else {
        // Add new
        await addDoc(collection(db, "entries"), data);
      }
      closeModal();
      await fetchEntries();
    } catch (err) {
      console.error("Save error:", err);
      setFormError("Failed to save. Please try again.");
    }

    setSaving(false);
  }

  // ── Delete entry ─────────────────────────────────────────────
  async function deleteEntry(id) {
    if (!window.confirm("Delete this entry?")) return;
    try {
      await deleteDoc(doc(db, "entries", id));
      await fetchEntries();
    } catch (err) {
      console.error("Delete error:", err);
    }
  }

  // ── Logout ───────────────────────────────────────────────────
  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  // ── Computed totals ──────────────────────────────────────────
  const totalIncome  = entries.filter(e => e.type === "income") .reduce((s, e) => s + e.amount, 0);
  const totalExpense = entries.filter(e => e.type === "expense").reduce((s, e) => s + e.amount, 0);
  const balance      = totalIncome - totalExpense;

  // Spending % of income
  const spendPct = totalIncome > 0 ? Math.min(100, Math.round((totalExpense / totalIncome) * 100)) : 0;

  // Category totals for chart
  const catTotals = {};
  entries.filter(e => e.type === "expense").forEach(e => {
    catTotals[e.category] = (catTotals[e.category] || 0) + e.amount;
  });
  const catList = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

  // Filtered entries (for Entries tab)
  const filtered = entries.filter(e => {
    if (filterType !== "all" && e.type !== filterType) return false;
    if (filterCat  !== "all" && e.category !== filterCat)  return false;
    return true;
  });

  // Recent 6 for dashboard
  const recent = entries.slice(0, 6);

  const userName = currentUser.displayName || currentUser.email.split("@")[0];
  const userInitial = userName.charAt(0).toUpperCase();

  // ── Nav helper ───────────────────────────────────────────────
  function goTo(p) {
    setPage(p);
    setSidebarOpen(false);
  }

  // ════════════════════════════════════════════════════════════
  return (
    <div className="layout">

      {/* ── SIDEBAR ─────────────────────────────────────────── */}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        {/* Logo + close btn */}
        <div className="sidebar-logo">
          <i className="fa-solid fa-wallet logo-icon"></i>
          <span className="logo-text">FinanceNinja</span>
          <button className="sidebar-close-btn" onClick={() => setSidebarOpen(false)}>
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          <button
            className={`nav-btn ${page === "dashboard" ? "active" : ""}`}
            onClick={() => goTo("dashboard")}
          >
            <i className="fa-solid fa-gauge-high"></i>
            <span>Dashboard</span>
          </button>
          <button
            className={`nav-btn ${page === "entries" ? "active" : ""}`}
            onClick={() => goTo("entries")}
          >
            <i className="fa-solid fa-list-ul"></i>
            <span>All Entries</span>
          </button>
        </nav>

        {/* Quick Add Buttons */}
        <div className="sidebar-add">
          <p className="sidebar-add-label">Quick Add</p>
          <button className="qa-btn expense-btn" onClick={() => openAdd("expense")}>
            <i className="fa-solid fa-minus"></i> Add Expense
          </button>
          <button className="qa-btn income-btn" onClick={() => openAdd("income")}>
            <i className="fa-solid fa-plus"></i> Add Income
          </button>
        </div>

        {/* User Info */}
        <div className="sidebar-user">
          <div className="user-circle">{userInitial}</div>
          <div className="user-details">
            <span className="user-name">{userName}</span>
            <button className="logout-btn" onClick={handleLogout}>
              <i className="fa-solid fa-right-from-bracket"></i> Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay when sidebar open on mobile */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── MAIN CONTENT ─────────────────────────────────────── */}
      <div className="main-wrap">

        {/* ── TOP BAR (mobile) ──────────────────────────────── */}
        <header className="topbar">
          {/* Row 1: hamburger + logo + action buttons */}
          <div className="topbar-row1">
            <button className="hamburger" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <i className={`fa-solid ${sidebarOpen ? "fa-xmark" : "fa-bars"}`}></i>
            </button>
            <div className="topbar-logo">
              <i className="fa-solid fa-wallet"></i> FinanceNinja
            </div>
            <div className="topbar-right">
              <button className="topbar-add-btn exp" onClick={() => openAdd("expense")}>
                <i className="fa-solid fa-minus"></i>
                <span className="tb-label">Expense</span>
              </button>
              <button className="topbar-add-btn inc" onClick={() => openAdd("income")}>
                <i className="fa-solid fa-plus"></i>
                <span className="tb-label">Income</span>
              </button>
              <button className="topbar-logout" onClick={handleLogout}>
                <i className="fa-solid fa-right-from-bracket"></i>
                <span className="tb-label">Logout</span>
              </button>
            </div>
          </div>
          {/* Row 2: shown only on very small screens (≤338px) */}
          <div className="topbar-row2">
            <button className="topbar-add-btn exp" onClick={() => openAdd("expense")}>
              <i className="fa-solid fa-minus"></i> Expense
            </button>
            <button className="topbar-add-btn inc" onClick={() => openAdd("income")}>
              <i className="fa-solid fa-plus"></i> Income
            </button>
            <button className="topbar-logout" onClick={handleLogout}>
              <i className="fa-solid fa-right-from-bracket"></i> Logout
            </button>
          </div>
        </header>

        {/* ── MOBILE TABS ───────────────────────────────────── */}
        <div className="mobile-tabs">
          <button
            className={page === "dashboard" ? "active" : ""}
            onClick={() => setPage("dashboard")}
          >
            <i className="fa-solid fa-gauge-high"></i> Dashboard
          </button>
          <button
            className={page === "entries" ? "active" : ""}
            onClick={() => setPage("entries")}
          >
            <i className="fa-solid fa-list-ul"></i> Entries
          </button>
        </div>

        {/* ── PAGE CONTENT ──────────────────────────────────── */}
        <main className="content">

          {loadingData ? (
            <div className="loader-wrap">
              <i className="fa-solid fa-spinner fa-spin loader-spinner"></i>
              <p>Loading your data...</p>
            </div>
          ) : (

            <>
              {/* ════════ DASHBOARD PAGE ════════ */}
              {page === "dashboard" && (
                <div className="page fade-in">

                  <div className="page-title">
                    <h2>Hello, {userName.charAt(0).toUpperCase() + userName.slice(1)}! <i className="fa-solid fa-hand greeting-hand"></i></h2>
                    <p>Here's your financial overview</p>
                  </div>

                  {/* Summary Cards */}
                  <div className="cards-grid">
                    <div className="summary-card card-balance">
                      <div className="sc-top">
                        <span className="sc-label">Total Balance</span>
                        <div className="sc-icon balance-icon">
                          <i className="fa-solid fa-wallet"></i>
                        </div>
                      </div>
                      <div className={`sc-amount ${balance < 0 ? "red" : ""}`}>
                        PKR {fmt(balance)}
                      </div>
                      <div className="sc-sub">
                        {balance >= 0 ? "You're doing great! 🎉" : "Expenses exceed income"}
                      </div>
                    </div>

                    <div className="summary-card card-income">
                      <div className="sc-top">
                        <span className="sc-label">Total Income</span>
                        <div className="sc-icon income-icon">
                          <i className="fa-solid fa-arrow-trend-up"></i>
                        </div>
                      </div>
                      <div className="sc-amount green">PKR {fmt(totalIncome)}</div>
                      <div className="sc-sub">{entries.filter(e => e.type === "income").length} income entries</div>
                    </div>

                    <div className="summary-card card-expense">
                      <div className="sc-top">
                        <span className="sc-label">Total Expenses</span>
                        <div className="sc-icon expense-icon">
                          <i className="fa-solid fa-arrow-trend-down"></i>
                        </div>
                      </div>
                      <div className="sc-amount red">PKR {fmt(totalExpense)}</div>
                      <div className="sc-sub">{entries.filter(e => e.type === "expense").length} expense entries</div>
                    </div>
                  </div>

                  {/* Spending Progress */}
                  {totalIncome > 0 && (
                    <div className="progress-card">
                      <div className="progress-header">
                        <span>
                          <i className="fa-solid fa-percent"></i> Spending Rate
                        </span>
                        <span className={`progress-pct ${spendPct > 80 ? "red" : "green"}`}>
                          {spendPct}% of income spent
                        </span>
                      </div>
                      <div className="progress-bar-bg">
                        <div
                          className="progress-bar-fill"
                          style={{
                            width: `${spendPct}%`,
                            background: spendPct > 80 ? "var(--red)" : "var(--primary)",
                          }}
                        />
                      </div>
                      <div className="progress-labels">
                        <span>PKR 0</span>
                        <span>PKR {fmt(totalIncome)}</span>
                      </div>
                    </div>
                  )}

                  {/* Bottom grid */}
                  <div className="dash-bottom">

                    {/* Recent Transactions */}
                    <div className="box">
                      <div className="box-header">
                        <h3><i className="fa-solid fa-clock-rotate-left"></i> Recent Transactions</h3>
                        <button className="view-all-btn" onClick={() => setPage("entries")}>
                          View All <i className="fa-solid fa-arrow-right"></i>
                        </button>
                      </div>
                      {recent.length === 0 ? (
                        <EmptyState icon="fa-receipt" text="No transactions yet. Add your first entry!" />
                      ) : (
                        <div className="entry-list">
                          {recent.map(e => (
                            <EntryItem
                              key={e.id}
                              entry={e}
                              onEdit={openEdit}
                              onDelete={deleteEntry}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Category Breakdown */}
                    <div className="box">
                      <div className="box-header">
                        <h3><i className="fa-solid fa-chart-pie"></i> Expense Breakdown</h3>
                      </div>
                      {catList.length === 0 ? (
                        <EmptyState icon="fa-chart-pie" text="No expense data to show yet." />
                      ) : (
                        <div className="cat-list">
                          {catList.map(([cat, amt]) => (
                            <div className="cat-row" key={cat}>
                              <div className="cat-row-top">
                                <span className="cat-row-name">
                                  <i className={`fa-solid ${CAT_ICONS[cat] || "fa-circle-dot"}`}></i>
                                  {cat}
                                </span>
                                <span className="cat-row-amt">PKR {fmt(amt)}</span>
                              </div>
                              <div className="cat-bar-bg">
                                <div
                                  className="cat-bar-fill"
                                  style={{ width: `${(amt / totalExpense) * 100}%` }}
                                />
                              </div>
                              <span className="cat-pct">
                                {Math.round((amt / totalExpense) * 100)}%
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              )}

              {/* ════════ ENTRIES PAGE ════════ */}
              {page === "entries" && (
                <div className="page fade-in">

                  <div className="page-title">
                    <h2><i className="fa-solid fa-list-ul"></i> All Entries</h2>
                    <p>View, filter, edit or delete your transactions</p>
                  </div>

                  {/* Add Buttons */}
                  <div className="entry-add-row">
                    <button className="add-btn expense-add" onClick={() => openAdd("expense")}>
                      <i className="fa-solid fa-minus-circle"></i> Add Expense
                    </button>
                    <button className="add-btn income-add" onClick={() => openAdd("income")}>
                      <i className="fa-solid fa-plus-circle"></i> Add Income
                    </button>
                  </div>

                  {/* Filters */}
                  <div className="filter-bar">
                    <div className="filter-group">
                      <i className="fa-solid fa-filter"></i>
                      <select value={filterType} onChange={e => setFilterType(e.target.value)}>
                        <option value="all">All Types</option>
                        <option value="expense">Expenses Only</option>
                        <option value="income">Income Only</option>
                      </select>
                    </div>
                    <div className="filter-group">
                      <i className="fa-solid fa-tag"></i>
                      <select value={filterCat} onChange={e => setFilterCat(e.target.value)}>
                        <option value="all">All Categories</option>
                        {[...EXPENSE_CATS, ...INCOME_SOURCES].map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    {(filterType !== "all" || filterCat !== "all") && (
                      <button
                        className="clear-filter-btn"
                        onClick={() => { setFilterType("all"); setFilterCat("all"); }}
                      >
                        <i className="fa-solid fa-xmark"></i> Clear Filters
                      </button>
                    )}
                  </div>

                  {/* Count */}
                  <div className="entries-count">
                    <i className="fa-solid fa-circle-info"></i>
                    Showing <strong>{filtered.length}</strong> entries
                  </div>

                  {/* List */}
                  <div className="box">
                    {filtered.length === 0 ? (
                      <EmptyState icon="fa-folder-open" text="No entries found. Try changing filters or add a new entry." />
                    ) : (
                      <div className="entry-list">
                        {filtered.map(e => (
                          <EntryItem
                            key={e.id}
                            entry={e}
                            onEdit={openEdit}
                            onDelete={deleteEntry}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              )}
            </>
          )}

        </main>
      </div>

      {/* ── MODAL ─────────────────────────────────────────────── */}
      {modal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-box slide-up" onClick={e => e.stopPropagation()}>

            {/* Modal Header */}
            <div className={`modal-head ${modal}`}>
              <h3>
                {modal === "expense"
                  ? <><i className="fa-solid fa-minus-circle"></i> {editId ? "Edit Expense" : "Add Expense"}</>
                  : <><i className="fa-solid fa-plus-circle"></i> {editId ? "Edit Income" : "Add Income"}</>
                }
              </h3>
              <button className="modal-close-btn" onClick={closeModal}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            {/* Modal Body */}
            <div className="modal-body">

              {formError && (
                <div className="alert alert-error">
                  <i className="fa-solid fa-triangle-exclamation"></i> {formError}
                </div>
              )}

              {/* Title */}
              <div className="form-group">
                <label><i className="fa-solid fa-pen"></i> Title *</label>
                <input
                  type="text"
                  placeholder={modal === "expense" ? "e.g. Lunch at KFC" : "e.g. Monthly Salary"}
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                />
              </div>

              {/* Amount + Date */}
              <div className="form-row-2">
                <div className="form-group">
                  <label><i className="fa-solid fa-money-bill"></i> Amount (PKR) *</label>
                  <input
                    type="number"
                    placeholder="5000"
                    min="1"
                    value={form.amount}
                    onChange={e => setForm({ ...form, amount: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label><i className="fa-solid fa-calendar"></i> Date *</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={e => setForm({ ...form, date: e.target.value })}
                  />
                </div>
              </div>

              {/* Category */}
              <div className="form-group">
                <label>
                  <i className="fa-solid fa-tag"></i>
                  {modal === "expense" ? " Category *" : " Source *"}
                </label>
                <select
                  value={form.category}
                  onChange={e => setForm({ ...form, category: e.target.value })}
                >
                  <option value="">Select...</option>
                  {(modal === "expense" ? EXPENSE_CATS : INCOME_SOURCES).map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Note */}
              <div className="form-group">
                <label><i className="fa-solid fa-note-sticky"></i> Note (optional)</label>
                <input
                  type="text"
                  placeholder='e.g. "Gift from friend 😎"'
                  value={form.note}
                  onChange={e => setForm({ ...form, note: e.target.value })}
                />
              </div>

              {/* Footer buttons */}
              <div className="modal-footer">
                <button className="cancel-btn" onClick={closeModal} disabled={saving}>
                  Cancel
                </button>
                <button
                  className={`save-btn ${modal === "income" ? "save-income" : "save-expense"}`}
                  onClick={saveEntry}
                  disabled={saving}
                >
                  {saving
                    ? <><i className="fa-solid fa-spinner fa-spin"></i> Saving...</>
                    : <><i className="fa-solid fa-check"></i> {editId ? "Save Changes" : "Add Entry"}</>
                  }
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// ── Entry Row Component ────────────────────────────────────────
function EntryItem({ entry, onEdit, onDelete }) {
  const icon = CAT_ICONS[entry.category] || "fa-circle-dot";
  return (
    <div className={`entry-row ${entry.type}`}>
      <div className={`entry-icon-wrap ${entry.type}`}>
        <i className={`fa-solid ${icon}`}></i>
      </div>
      <div className="entry-info">
        <div className="entry-title">{entry.title}</div>
        <div className="entry-meta">
          <span className={`entry-badge ${entry.type}`}>{entry.category}</span>
          <span className="entry-date">
            <i className="fa-regular fa-calendar"></i> {fmtDate(entry.date)}
          </span>
          {entry.note && (
            <span className="entry-note">
              <i className="fa-solid fa-quote-left"></i> {entry.note}
            </span>
          )}
        </div>
      </div>
      <div className="entry-right">
        <div className={`entry-amount ${entry.type === "income" ? "green" : "red"}`}>
          {entry.type === "income" ? "+" : "−"} PKR {Number(entry.amount).toLocaleString()}
        </div>
        <div className="entry-btns">
          <button className="edit-btn" onClick={() => onEdit(entry)} title="Edit">
            <i className="fa-solid fa-pen-to-square"></i>
          </button>
          <button className="del-btn" onClick={() => onDelete(entry.id)} title="Delete">
            <i className="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Empty State Component ─────────────────────────────────────
function EmptyState({ icon, text }) {
  return (
    <div className="empty-state">
      <i className={`fa-solid ${icon} empty-icon`}></i>
      <p>{text}</p>
    </div>
  );
}
