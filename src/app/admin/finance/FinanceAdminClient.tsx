"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, Filter, MoreVertical, Edit, Trash2, DollarSign, CreditCard, FileText, Download, AlertTriangle, Calendar, ChevronDown, ArrowUpDown } from "lucide-react";
import { Invoice, Payment, Expense, Client, Project, Editor } from "@prisma/client";

interface FinanceAdminClientProps {
  initialInvoices: (Invoice & { client: { id: string; name: string } | null; project: { id: string; title: string } | null })[];
  initialPayments: (Payment & { client: { id: string; name: string } | null; invoice: { id: string; number: string } | null })[];
  initialExpenses: (Expense & { project: { id: string; title: string } | null; editor: { id: string; name: string } | null })[];
  clients: Client[];
  projects: Project[];
  editors: Editor[];
}

export default function FinanceAdminClient({ initialInvoices, initialPayments, initialExpenses, clients, projects, editors }: FinanceAdminClientProps) {
  const [activeTab, setActiveTab] = useState<"invoices" | "payments" | "expenses" | "reports">("invoices");
  const [invoices, setInvoices] = useState(initialInvoices);
  const [payments, setPayments] = useState(initialPayments);
  const [expenses, setExpenses] = useState(initialExpenses);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formData, setFormData] = useState<any>({});

  const invoiceStatuses = ["DRAFT", "SENT", "VIEWED", "PAID", "OVERDUE", "CANCELLED"];
  const paymentMethods = ["BANK_TRANSFER", "PAYPAL", "STRIPE", "CASH", "CHECK", "OTHER"];
  const expenseCategories = ["SOFTWARE", "HARDWARE", "TRAVEL", "MEALS", "CONTRACTOR", "MARKETING", "OTHER"];

  const formatCurrency = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);

  const getStatusColor = (status: string, type: "invoice" | "payment" | "expense") => {
    if (type === "invoice") {
      switch (status) {
        case "DRAFT": return "bg-gray-500/20 text-gray-400 border-gray-500/30";
        case "SENT": return "bg-blue-500/20 text-blue-400 border-blue-500/30";
        case "VIEWED": return "bg-cyan-500/20 text-cyan-400 border-cyan-500/30";
        case "PAID": return "bg-green-500/20 text-green-400 border-green-500/30";
        case "OVERDUE": return "bg-red-500/20 text-red-400 border-red-500/30";
        case "CANCELLED": return "bg-zinc-500/20 text-zinc-500 border-zinc-500/30";
        default: return "bg-white/10 text-white border-white/20";
      }
    }
    if (type === "payment") {
      return "bg-green-500/20 text-green-400 border-green-500/30";
    }
    return "bg-orange-500/20 text-orange-400 border-orange-500/30";
  };

  const handleOpenModal = (item?: any, type?: string) => {
    if (item) {
      setEditingItem({ ...item, __type: type });
      setFormData(item);
    } else {
      setEditingItem({ __type: type || activeTab.slice(0, -1) });
      setFormData({
        // Invoice defaults
        number: `INV-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(3, '0')}`,
        clientId: "",
        projectId: "",
        status: "DRAFT",
        currency: "USD",
        subtotal: 0,
        tax: 0,
        total: 0,
        issueDate: new Date().toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        paidDate: "",
        notes: "",
        items: JSON.stringify([{ description: "", quantity: 1, unitPrice: 0, total: 0 }]),
        // Payment defaults
        invoiceId: "",
        amount: 0,
        method: "BANK_TRANSFER",
        reference: "",
        date: new Date().toISOString().split('T')[0],
        // Expense defaults
        category: "SOFTWARE",
        vendor: "",
        receiptUrl: "",
        billable: false,
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingItem(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const type = editingItem.__type;
    const endpoint = `/api/admin/finance/${type}s`;
    const method = editingItem.id ? "PUT" : "POST";
    const url = editingItem.id ? `${endpoint}/${editingItem.id}` : endpoint;

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await response.json();

      if (type === "invoice") {
        if (editingItem.id) {
          setInvoices(invoices.map(i => i.id === editingItem.id ? result : i));
        } else {
          setInvoices([result, ...invoices]);
        }
      } else if (type === "payment") {
        if (editingItem.id) {
          setPayments(payments.map(p => p.id === editingItem.id ? result : p));
        } else {
          setPayments([result, ...payments]);
        }
      } else if (type === "expense") {
        if (editingItem.id) {
          setExpenses(expenses.map(e => e.id === editingItem.id ? result : e));
        } else {
          setExpenses([result, ...expenses]);
        }
      }
      handleCloseModal();
    } catch (err) {
      console.error(`Failed to save ${type}:`, err);
    }
  };

  const handleDelete = async (id: string, type: string) => {
    if (!confirm(`Delete this ${type}? This action cannot be undone.`)) return;
    try {
      await fetch(`/api/admin/finance/${type}s/${id}`, { method: "DELETE" });
      if (type === "invoice") setInvoices(invoices.filter(i => i.id !== id));
      else if (type === "payment") setPayments(payments.filter(p => p.id !== id));
      else if (type === "expense") setExpenses(expenses.filter(e => e.id !== id));
    } catch (err) {
      console.error(`Failed to delete ${type}:`, err);
    }
  };

  // Summary stats
  const totalRevenue = invoices.filter(i => i.status === "PAID").reduce((sum, i) => sum + (i.total || 0), 0);
  const outstandingAmount = invoices.filter(i => ["SENT", "VIEWED", "OVERDUE"].includes(i.status)).reduce((sum, i) => sum + (i.total || 0), 0);
  const overdueCount = invoices.filter(i => i.status === "OVERDUE").length;
  const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter">Finance Center</h1>
          <p className="text-zinc-400 font-light">Invoicing, payments, expenses & financial reports</p>
        </div>
        <button onClick={() => handleOpenModal()} className="flex items-center gap-2 bg-brand-accent/20 hover:bg-brand-accent/30 border border-brand-accent/30 text-brand-accent px-5 py-3 rounded-xl text-sm font-black uppercase tracking-widest transition-colors">
          <Plus size={18} /> New {activeTab.slice(0, -1).charAt(0).toUpperCase() + activeTab.slice(1, -1)}
        </button>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-black/50 border border-green-500/30 p-5 rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-green-500/20 rounded-full blur-[50px] -translate-y-1/2 translate-x-1/2 group-hover:bg-green-500/40 transition-colors"></div>
          <div className="relative z-10">
            <h3 className="text-green-500 text-xs uppercase tracking-widest font-bold mb-1">Revenue (Paid)</h3>
            <p className="text-3xl font-black text-white">{formatCurrency(totalRevenue)}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-black/50 border border-blue-500/30 p-5 rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/20 rounded-full blur-[50px] -translate-y-1/2 translate-x-1/2 group-hover:bg-blue-500/40 transition-colors"></div>
          <div className="relative z-10">
            <h3 className="text-blue-500 text-xs uppercase tracking-widest font-bold mb-1">Outstanding</h3>
            <p className="text-3xl font-black text-white">{formatCurrency(outstandingAmount)}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-black/50 border border-red-500/30 p-5 rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/20 rounded-full blur-[50px] -translate-y-1/2 translate-x-1/2 group-hover:bg-red-500/40 transition-colors"></div>
          <div className="relative z-10">
            <h3 className="text-red-500 text-xs uppercase tracking-widest font-bold mb-1">Overdue Invoices</h3>
            <p className="text-3xl font-black text-white">{overdueCount}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-black/50 border border-orange-500/30 p-5 rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-orange-500/20 rounded-full blur-[50px] -translate-y-1/2 translate-x-1/2 group-hover:bg-orange-500/40 transition-colors"></div>
          <div className="relative z-10">
            <h3 className="text-orange-500 text-xs uppercase tracking-widest font-bold mb-1">Expenses</h3>
            <p className="text-3xl font-black text-white">{formatCurrency(totalExpenses)}</p>
          </div>
        </motion.div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-black/50 border border-white/10 rounded-2xl p-2 flex gap-1 mb-6">
        {[
          { id: "invoices", label: "Invoices", icon: FileText },
          { id: "payments", label: "Payments", icon: CreditCard },
          { id: "expenses", label: "Expenses", icon: DollarSign },
          { id: "reports", label: "Reports", icon: DollarSign },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-bold uppercase tracking-widest transition-all ${
              activeTab === tab.id
                ? "bg-white/10 text-white shadow-[0_0_15px_rgba(255,255,255,0.05)]"
                : "text-zinc-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {activeTab === "invoices" && (
        <InvoicesTab
          invoices={invoices}
          setInvoices={setInvoices}
          clients={clients}
          projects={projects}
          search={search}
          setSearch={setSearch}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          showModal={showModal}
          setShowModal={setShowModal}
          editingItem={editingItem}
          setEditingItem={setEditingItem}
          formData={formData}
          setFormData={setFormData}
          handleOpenModal={handleOpenModal}
          handleCloseModal={handleCloseModal}
          handleSubmit={handleSubmit}
          handleDelete={handleDelete}
          formatCurrency={formatCurrency}
          getStatusColor={getStatusColor}
        />
      )}

      {activeTab === "payments" && (
        <PaymentsTab
          payments={payments}
          setPayments={setPayments}
          clients={clients}
          invoices={invoices}
          search={search}
          setSearch={setSearch}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          showModal={showModal}
          setShowModal={setShowModal}
          editingItem={editingItem}
          setEditingItem={setEditingItem}
          formData={formData}
          setFormData={setFormData}
          handleOpenModal={handleOpenModal}
          handleCloseModal={handleCloseModal}
          handleSubmit={handleSubmit}
          handleDelete={handleDelete}
          formatCurrency={formatCurrency}
          getStatusColor={getStatusColor}
        />
      )}

      {activeTab === "expenses" && (
        <ExpensesTab
          expenses={expenses}
          setExpenses={setExpenses}
          projects={projects}
          editors={editors}
          search={search}
          setSearch={setSearch}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          showModal={showModal}
          setShowModal={setShowModal}
          editingItem={editingItem}
          setEditingItem={setEditingItem}
          formData={formData}
          setFormData={setFormData}
          handleOpenModal={handleOpenModal}
          handleCloseModal={handleCloseModal}
          handleSubmit={handleSubmit}
          handleDelete={handleDelete}
          formatCurrency={formatCurrency}
          getStatusColor={getStatusColor}
        />
      )}

      {activeTab === "reports" && (
        <ReportsTab
          invoices={invoices}
          payments={payments}
          expenses={expenses}
          formatCurrency={formatCurrency}
        />
      )}

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={handleCloseModal}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-zinc-950 border border-white/10 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-6 border-b border-white/10">
                <h2 className="text-xl font-black uppercase tracking-tighter">
                  {editingItem.id ? "Edit" : "New"} {editingItem.__type.charAt(0).toUpperCase() + editingItem.__type.slice(1)}
                </h2>
                <button onClick={handleCloseModal} className="text-zinc-500 hover:text-white p-2"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {editingItem.__type === "invoice" && (
                  <InvoiceForm
                    formData={formData}
                    setFormData={setFormData}
                    clients={clients}
                    projects={projects}
                  />
                )}
                {editingItem.__type === "payment" && (
                  <PaymentForm
                    formData={formData}
                    setFormData={setFormData}
                    clients={clients}
                    invoices={invoices}
                  />
                )}
                {editingItem.__type === "expense" && (
                  <ExpenseForm
                    formData={formData}
                    setFormData={setFormData}
                    projects={projects}
                    editors={editors}
                  />
                )}
                <div className="flex justify-end gap-4 pt-4 border-t border-white/10">
                  <button type="button" onClick={handleCloseModal} className="px-6 py-3 bg-white/5 border border-white/10 text-zinc-400 hover:bg-white/10 rounded-xl font-bold uppercase tracking-widest text-sm transition-colors">
                    Cancel
                  </button>
                  <button type="submit" className="px-6 py-3 bg-brand-accent/20 border border-brand-accent/30 text-brand-accent hover:bg-brand-accent/30 rounded-xl font-bold uppercase tracking-widest text-sm transition-colors">
                    {editingItem.id ? "Save Changes" : "Create"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Invoice Tab Component
function InvoicesTab(props: any) {
  const filtered = props.invoices.filter((inv: any) => {
    const matchesSearch = inv.number.toLowerCase().includes(props.search.toLowerCase()) ||
      inv.client?.name?.toLowerCase().includes(props.search.toLowerCase());
    const matchesStatus = props.statusFilter === "ALL" || inv.status === props.statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="bg-black/50 border border-white/10 rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-white/10 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            type="text"
            placeholder="Search invoices..."
            value={props.search}
            onChange={(e) => props.setSearch(e.target.value)}
            className="w-full bg-transparent border border-white/10 px-12 py-3 rounded-xl text-white placeholder-zinc-500 focus:border-brand-accent/50 focus:outline-none transition-colors"
          />
        </div>
        <select
          value={props.statusFilter}
          onChange={(e) => props.setStatusFilter(e.target.value)}
          className="bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
        >
          <option value="ALL">All Statuses</option>
          {["DRAFT", "SENT", "VIEWED", "PAID", "OVERDUE", "CANCELLED"].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10 text-zinc-500 text-xs uppercase tracking-widest font-bold">
              <th className="p-4 text-left">Invoice</th>
              <th className="p-4 text-left">Client</th>
              <th className="p-4 text-left">Project</th>
              <th className="p-4 text-left">Amount</th>
              <th className="p-4 text-left">Status</th>
              <th className="p-4 text-left">Issue Date</th>
              <th className="p-4 text-left">Due Date</th>
              <th className="p-4 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((inv: any) => (
              <tr key={inv.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="p-4 font-mono text-sm text-white">{inv.number}</td>
                <td className="p-4 text-white">{inv.client?.name || "N/A"}</td>
                <td className="p-4 text-zinc-400">{inv.project?.title || "—"}</td>
                <td className="p-4 font-bold text-white">{props.formatCurrency(inv.total)}</td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${props.getStatusColor(inv.status, "invoice")}`}>
                    {inv.status}
                  </span>
                </td>
                <td className="p-4 text-zinc-400 text-sm">{new Date(inv.issueDate).toLocaleDateString()}</td>
                <td className="p-4 text-zinc-400 text-sm">{new Date(inv.dueDate).toLocaleDateString()}</td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <button onClick={() => props.handleOpenModal(inv, "invoice")} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white transition-colors" title="Edit">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button onClick={() => props.handleDelete(inv.id, "invoice")} className="p-2 bg-white/5 hover:bg-red-500/10 rounded-lg text-zinc-400 hover:text-red-500 transition-colors" title="Delete">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-zinc-500">No invoices found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Payments Tab Component
function PaymentsTab(props: any) {
  const filtered = props.payments.filter((pay: any) => {
    const matchesSearch = pay.invoice?.number?.toLowerCase().includes(props.search.toLowerCase()) ||
      pay.client?.name?.toLowerCase().includes(props.search.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="bg-black/50 border border-white/10 rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-white/10 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            type="text"
            placeholder="Search payments..."
            value={props.search}
            onChange={(e) => props.setSearch(e.target.value)}
            className="w-full bg-transparent border border-white/10 px-12 py-3 rounded-xl text-white placeholder-zinc-500 focus:border-brand-accent/50 focus:outline-none transition-colors"
          />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10 text-zinc-500 text-xs uppercase tracking-widest font-bold">
              <th className="p-4 text-left">Payment</th>
              <th className="p-4 text-left">Client</th>
              <th className="p-4 text-left">Invoice</th>
              <th className="p-4 text-left">Amount</th>
              <th className="p-4 text-left">Method</th>
              <th className="p-4 text-left">Date</th>
              <th className="p-4 text-left">Reference</th>
              <th className="p-4 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((pay: any) => (
              <tr key={pay.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="p-4 font-mono text-sm text-white">PAY-{pay.id.slice(-6).toUpperCase()}</td>
                <td className="p-4 text-white">{pay.client?.name || "N/A"}</td>
                <td className="p-4 text-zinc-400">{pay.invoice?.number || "—"}</td>
                <td className="p-4 font-bold text-green-500">{props.formatCurrency(pay.amount)}</td>
                <td className="p-4 text-zinc-400 text-sm">{pay.method}</td>
                <td className="p-4 text-zinc-400 text-sm">{new Date(pay.date).toLocaleDateString()}</td>
                <td className="p-4 text-zinc-400 text-sm font-mono">{pay.reference || "—"}</td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <button onClick={() => props.handleOpenModal(pay, "payment")} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white transition-colors" title="Edit">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button onClick={() => props.handleDelete(pay.id, "payment")} className="p-2 bg-white/5 hover:bg-red-500/10 rounded-lg text-zinc-400 hover:text-red-500 transition-colors" title="Delete">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-zinc-500">No payments found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Expenses Tab Component
function ExpensesTab(props: any) {
  const filtered = props.expenses.filter((exp: any) => {
    const matchesSearch = exp.category.toLowerCase().includes(props.search.toLowerCase()) ||
      exp.vendor?.toLowerCase().includes(props.search.toLowerCase()) ||
      exp.project?.title?.toLowerCase().includes(props.search.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="bg-black/50 border border-white/10 rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-white/10 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            type="text"
            placeholder="Search expenses..."
            value={props.search}
            onChange={(e) => props.setSearch(e.target.value)}
            className="w-full bg-transparent border border-white/10 px-12 py-3 rounded-xl text-white placeholder-zinc-500 focus:border-brand-accent/50 focus:outline-none transition-colors"
          />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10 text-zinc-500 text-xs uppercase tracking-widest font-bold">
              <th className="p-4 text-left">Category</th>
              <th className="p-4 text-left">Vendor</th>
              <th className="p-4 text-left">Project</th>
              <th className="p-4 text-left">Editor</th>
              <th className="p-4 text-left">Amount</th>
              <th className="p-4 text-left">Date</th>
              <th className="p-4 text-left">Billable</th>
              <th className="p-4 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((exp: any) => (
              <tr key={exp.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="p-4">
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-orange-500/20 text-orange-400 border-orange-500/30">
                    {exp.category}
                  </span>
                </td>
                <td className="p-4 text-white">{exp.vendor || "—"}</td>
                <td className="p-4 text-zinc-400">{exp.project?.title || "—"}</td>
                <td className="p-4 text-zinc-400">{exp.editor?.name || "—"}</td>
                <td className="p-4 font-bold text-white">{props.formatCurrency(exp.amount)}</td>
                <td className="p-4 text-zinc-400 text-sm">{new Date(exp.date).toLocaleDateString()}</td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${exp.billable ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-gray-500/20 text-gray-400 border-gray-500/30'}`}>
                    {exp.billable ? "Yes" : "No"}
                  </span>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <button onClick={() => props.handleOpenModal(exp, "expense")} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white transition-colors" title="Edit">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button onClick={() => props.handleDelete(exp.id, "expense")} className="p-2 bg-white/5 hover:bg-red-500/10 rounded-lg text-zinc-400 hover:text-red-500 transition-colors" title="Delete">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-zinc-500">No expenses found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Reports Tab Component
function ReportsTab(props: any) {
  const monthlyRevenue = props.invoices
    .filter((i: any) => i.status === "PAID" && i.paidDate)
    .reduce((acc: any, inv: any) => {
      const month = new Date(inv.paidDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
      acc[month] = (acc[month] || 0) + (inv.total || 0);
      return acc;
    }, {});

  const expensesByCategory = props.expenses.reduce((acc: any, exp: any) => {
    acc[exp.category] = (acc[exp.category] || 0) + (exp.amount || 0);
    return acc;
  }, {});

  const profitMargin = props.invoices
    .filter((i: any) => i.status === "PAID")
    .reduce((sum: number, inv: any) => sum + (inv.total || 0), 0) -
    props.expenses.reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-black/50 border border-white/10 p-6 rounded-2xl">
          <h3 className="font-black uppercase tracking-widest text-sm text-zinc-400 mb-2">Profit Margin</h3>
          <p className="text-3xl font-black text-green-500">{props.formatCurrency(profitMargin)}</p>
        </div>
        <div className="bg-black/50 border border-white/10 p-6 rounded-2xl">
          <h3 className="font-black uppercase tracking-widest text-sm text-zinc-400 mb-2">Total Revenue</h3>
          <p className="text-3xl font-black text-white">
            {props.formatCurrency(props.invoices.filter((i: any) => i.status === "PAID").reduce((sum: number, inv: any) => sum + (inv.total || 0), 0))}
          </p>
        </div>
        <div className="bg-black/50 border border-white/10 p-6 rounded-2xl">
          <h3 className="font-black uppercase tracking-widest text-sm text-zinc-400 mb-2">Total Expenses</h3>
          <p className="text-3xl font-black text-white">
            {props.formatCurrency(props.expenses.reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0))}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-black/50 border border-white/10 p-6 rounded-2xl">
          <h3 className="font-black uppercase tracking-widest text-sm text-zinc-400 mb-4">Monthly Revenue</h3>
          <div className="space-y-3">
            {Object.entries(monthlyRevenue).map(([month, amount]) => (
              <div key={month} className="flex justify-between items-center p-3 bg-white/5 rounded-xl">
                <span className="text-zinc-400 font-mono">{month}</span>
                <span className="font-bold text-white">{props.formatCurrency(amount as number)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-black/50 border border-white/10 p-6 rounded-2xl">
          <h3 className="font-black uppercase tracking-widest text-sm text-zinc-400 mb-4">Expenses by Category</h3>
          <div className="space-y-3">
            {Object.entries(expensesByCategory).map(([category, amount]) => (
              <div key={category} className="flex justify-between items-center p-3 bg-white/5 rounded-xl">
                <span className="px-2 py-1 rounded text-xs font-bold uppercase tracking-widest bg-orange-500/20 text-orange-400 border-orange-500/30">{category}</span>
                <span className="font-bold text-white">{props.formatCurrency(amount as number)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Invoice Form Component
function InvoiceForm(props: any) {
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    try {
      setItems(JSON.parse(props.formData.items || "[]"));
    } catch {
      setItems([{ description: "", quantity: 1, unitPrice: 0, total: 0 }]);
    }
  }, [props.formData.items]);

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    if (field === "quantity" || field === "unitPrice") {
      newItems[index].total = (newItems[index].quantity || 0) * (newItems[index].unitPrice || 0);
    }
    setItems(newItems);
    const subtotal = newItems.reduce((sum, item) => sum + (item.total || 0), 0);
    const tax = subtotal * (props.formData.tax / 100 || 0);
    props.setFormData({
      ...props.formData,
      items: JSON.stringify(newItems),
      subtotal,
      tax,
      total: subtotal + tax
    });
  };

  const addItem = () => {
    const newItems = [...items, { description: "", quantity: 1, unitPrice: 0, total: 0 }];
    setItems(newItems);
    props.setFormData({ ...props.formData, items: JSON.stringify(newItems) });
  };

  const removeItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
    const subtotal = newItems.reduce((sum, item) => sum + (item.total || 0), 0);
    const tax = subtotal * (props.formData.tax / 100 || 0);
    props.setFormData({
      ...props.formData,
      items: JSON.stringify(newItems),
      subtotal,
      tax,
      total: subtotal + tax
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Invoice Number *</label>
          <input
            type="text"
            value={props.formData.number}
            onChange={(e) => props.setFormData({ ...props.formData, number: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Client *</label>
          <select
            value={props.formData.clientId}
            onChange={(e) => props.setFormData({ ...props.formData, clientId: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            required
          >
            <option value="">Select client</option>
            {props.clients.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Project</label>
          <select
            value={props.formData.projectId}
            onChange={(e) => props.setFormData({ ...props.formData, projectId: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
          >
            <option value="">None</option>
            {props.projects.map((p: any) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Status *</label>
          <select
            value={props.formData.status}
            onChange={(e) => props.setFormData({ ...props.formData, status: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
          >
            {["DRAFT", "SENT", "VIEWED", "PAID", "OVERDUE", "CANCELLED"].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Issue Date *</label>
          <input
            type="date"
            value={props.formData.issueDate}
            onChange={(e) => props.setFormData({ ...props.formData, issueDate: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Due Date *</label>
          <input
            type="date"
            value={props.formData.dueDate}
            onChange={(e) => props.setFormData({ ...props.formData, dueDate: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            required
          />
        </div>
        {props.formData.status === "PAID" && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Paid Date</label>
            <input
              type="date"
              value={props.formData.paidDate}
              onChange={(e) => props.setFormData({ ...props.formData, paidDate: e.target.value })}
              className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            />
          </div>
        )}
      </div>

      <div className="border-t border-white/10 pt-6">
        <h4 className="font-bold uppercase tracking-widest text-sm text-zinc-400 mb-4">Line Items</h4>
        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={index} className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-4">
                <input
                  type="text"
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) => updateItem(index, "description", e.target.value)}
                  className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                />
              </div>
              <div className="col-span-2">
                <input
                  type="number"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, "quantity", parseFloat(e.target.value) || 0)}
                  className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                  min="0"
                  step="0.01"
                />
              </div>
              <div className="col-span-2">
                <input
                  type="number"
                  placeholder="Unit Price"
                  value={item.unitPrice}
                  onChange={(e) => updateItem(index, "unitPrice", parseFloat(e.target.value) || 0)}
                  className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
                  min="0"
                  step="0.01"
                />
              </div>
              <div className="col-span-2">
                <div className="bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white font-bold">
                  {props.formatCurrency(item.total || 0)}
                </div>
              </div>
              <div className="col-span-2 flex justify-end">
                <button type="button" onClick={() => removeItem(index)} className="p-2 bg-red-500/10 hover:bg-red-500/20 rounded-lg text-red-500 transition-colors" title="Remove">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
          <button type="button" onClick={addItem} className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 text-zinc-400 hover:bg-white/10 rounded-xl font-bold uppercase tracking-widest text-sm transition-colors">
            <Plus size={16} /> Add Item
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-white/10 pt-6">
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Subtotal</label>
          <div className="bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white font-bold text-xl">{props.formatCurrency(props.formData.subtotal || 0)}</div>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Tax %</label>
          <input
            type="number"
            value={props.formData.tax || 0}
            onChange={(e) => {
              const tax = parseFloat(e.target.value) || 0;
              const subtotal = props.formData.subtotal || 0;
              props.setFormData({
                ...props.formData,
                tax,
                total: subtotal + (subtotal * tax / 100)
              });
            }}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            step="0.01"
            min="0"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Total</label>
          <div className="bg-brand-accent/20 border border-brand-accent/30 px-4 py-3 rounded-xl text-brand-accent font-bold text-xl">{props.formatCurrency(props.formData.total || 0)}</div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Notes</label>
        <textarea
          value={props.formData.notes}
          onChange={(e) => props.setFormData({ ...props.formData, notes: e.target.value })}
          rows={3}
          className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors resize-none"
        />
      </div>
    </div>
  );
}

// Payment Form Component
function PaymentForm(props: any) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Client *</label>
          <select
            value={props.formData.clientId}
            onChange={(e) => props.setFormData({ ...props.formData, clientId: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            required
          >
            <option value="">Select client</option>
            {props.clients.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Invoice (Optional)</label>
          <select
            value={props.formData.invoiceId}
            onChange={(e) => props.setFormData({ ...props.formData, invoiceId: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
          >
            <option value="">None</option>
            {props.invoices.map((i: any) => <option key={i.id} value={i.id}>{i.number} - {i.client?.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Amount *</label>
          <input
            type="number"
            value={props.formData.amount}
            onChange={(e) => props.setFormData({ ...props.formData, amount: parseFloat(e.target.value) || 0 })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            required
            min="0"
            step="0.01"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Method *</label>
          <select
            value={props.formData.method}
            onChange={(e) => props.setFormData({ ...props.formData, method: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            required
          >
            {["BANK_TRANSFER", "PAYPAL", "STRIPE", "CASH", "CHECK", "OTHER"].map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Date *</label>
          <input
            type="date"
            value={props.formData.date}
            onChange={(e) => props.setFormData({ ...props.formData, date: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Reference</label>
          <input
            type="text"
            value={props.formData.reference}
            onChange={(e) => props.setFormData({ ...props.formData, reference: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Notes</label>
        <textarea
          value={props.formData.notes}
          onChange={(e) => props.setFormData({ ...props.formData, notes: e.target.value })}
          rows={3}
          className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors resize-none"
        />
      </div>
    </div>
  );
}

// Expense Form Component
function ExpenseForm(props: any) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Category *</label>
          <select
            value={props.formData.category}
            onChange={(e) => props.setFormData({ ...props.formData, category: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            required
          >
            {["SOFTWARE", "HARDWARE", "TRAVEL", "MEALS", "CONTRACTOR", "MARKETING", "OTHER"].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Vendor</label>
          <input
            type="text"
            value={props.formData.vendor}
            onChange={(e) => props.setFormData({ ...props.formData, vendor: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Project</label>
          <select
            value={props.formData.projectId}
            onChange={(e) => props.setFormData({ ...props.formData, projectId: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
          >
            <option value="">None</option>
            {props.projects.map((p: any) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Editor</label>
          <select
            value={props.formData.editorId}
            onChange={(e) => props.setFormData({ ...props.formData, editorId: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
          >
            <option value="">None</option>
            {props.editors.map((e: any) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Amount *</label>
          <input
            type="number"
            value={props.formData.amount}
            onChange={(e) => props.setFormData({ ...props.formData, amount: parseFloat(e.target.value) || 0 })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            required
            min="0"
            step="0.01"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Date *</label>
          <input
            type="date"
            value={props.formData.date}
            onChange={(e) => props.setFormData({ ...props.formData, date: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Receipt URL</label>
          <input
            type="url"
            value={props.formData.receiptUrl}
            onChange={(e) => props.setFormData({ ...props.formData, receiptUrl: e.target.value })}
            className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors"
          />
        </div>
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="billable"
            checked={props.formData.billable}
            onChange={(e) => props.setFormData({ ...props.formData, billable: e.target.checked })}
            className="w-4 h-4 accent-brand-accent border-white/20 rounded"
          />
          <label htmlFor="billable" className="text-sm text-zinc-400">Billable to client</label>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Notes</label>
        <textarea
          value={props.formData.notes}
          onChange={(e) => props.setFormData({ ...props.formData, notes: e.target.value })}
          rows={3}
          className="w-full bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-white focus:border-brand-accent/50 focus:outline-none transition-colors resize-none"
        />
      </div>
    </div>
  );
}