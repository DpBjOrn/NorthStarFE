/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Products } from "./products";
import { Customers } from "./customers";
import { BillingRules } from "./billing-rules";
import { Transactions } from "./transactions";
import { Bills } from "./bills";
import { dashboardApi, DashboardSummary } from "../../services/api";
import { isValidDate } from "../../utils/validation";

type Props = { activePage: string; onNavigate: (page: string) => void };

const pageNames: Record<string, string> = { customers: "Customers & Enrollments", rules: "Billing Rules", transactions: "Transactions", bills: "Bills & Invoices" };

export function Content({ activePage, onNavigate }: Props) {
  if (activePage === "products") return <Products />;
  if (activePage === "customers") return <Customers />;
  if (activePage === "rules") return <BillingRules />;
  if (activePage === "transactions") return <Transactions />;
  if (activePage === "bills") return <Bills />;
  if (activePage === "dashboard") return <Dashboard onNavigate={onNavigate} />;
  return <section class="page-content"><div class="page-heading"><div><p class="eyebrow">Coming next</p><h2>{pageNames[activePage]}</h2><p>This workspace is next in the NorthStar implementation sequence.</p></div></div><div class="panel empty-page"><div class="empty-icon">◌</div><h3>Module ready for integration</h3><p>The Redwood shell and shared API error handling are in place. Select Products to begin catalog setup.</p><button class="button primary" onClick={() => onNavigate("products")}>Open products</button></div></section>;
};

function Dashboard({ onNavigate }: { onNavigate: (page: string) => void }) {
  const [summary, setSummary] = useState<DashboardSummary>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const today = new Date();
  const [from, setFrom] = useState(() => toIsoDate(new Date(today.getFullYear(), today.getMonth() - 5, 1)));
  const [to, setTo] = useState(() => toIsoDate(today));
  const loadSummary = async (rangeFrom: string, rangeTo: string) => {
    setLoading(true);
    setError(undefined);
    try {
      setSummary(await dashboardApi.summary(rangeFrom, rangeTo));
    } catch {
      setError("Dashboard data is unavailable. Confirm the backend is running and the summary endpoint is enabled.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void loadSummary(from, to);
  }, []);
  const metric = summary?.metrics;
  const applyRange = (event: Event) => {
    event.preventDefault();
    if (!isValidDate(from) || !isValidDate(to) || from > to) { setError("Enter a valid date range with a start date on or before the end date."); return; }
    if (to > toIsoDate(new Date())) { setError("The dashboard date range cannot end in the future."); return; }
    void loadSummary(from, to);
  };
  return <section class="page-content"><div class="page-heading"><div><p class="eyebrow">Overview</p><h1>Good morning, Operations</h1><p>Manage the billing lifecycle from product setup through invoice delivery.</p></div><button class="button primary" onClick={() => onNavigate("bills")}>Calculate a bill</button></div>
    <form class="date-range" onSubmit={applyRange}><div><label for="dashboard-from">From</label><input id="dashboard-from" type="date" required value={from} max={to} onInput={(event) => setFrom(event.currentTarget.value)} /></div><div><label for="dashboard-to">To</label><input id="dashboard-to" type="date" required value={to} min={from} max={toIsoDate(new Date())} onInput={(event) => setTo(event.currentTarget.value)} /></div><button class="button secondary" disabled={loading}>{loading ? "Refreshing…" : "Apply range"}</button></form>
    {error && <div class="notice error" role="alert">{error}</div>}
    {summary && <div class="dashboard-banner live"><div><span class="banner-icon">●</span><strong>Live billing data</strong><p>{formatDate(summary.period.from)} — {formatDate(summary.period.to)} · All amounts in INR</p></div><span class="status active">LIVE</span></div>}
    <div class="metric-grid"><Metric label="Bills generated" value={loading ? "…" : String(metric?.billsGenerated ?? "—")} hint="Selected period" /><Metric label="Total billed" value={loading ? "…" : formatCurrency(metric?.totalBilledAmount)} hint="INR" /><Metric label="Transactions" value={loading ? "…" : String(metric?.transactionCount ?? "—")} hint="Selected period" /><Metric label="Active customers" value={loading ? "…" : String(metric?.activeCustomers ?? "—")} hint="Across accounts" /></div>
    <div class="dashboard-grid"><div class="panel chart-panel"><div class="panel-heading"><div><h3>Billing trend</h3><p>Monthly billed amount</p></div></div><BillingTrend data={summary?.billingTrend || []} loading={loading} /></div><div class="panel chart-panel"><div class="panel-heading"><div><h3>Transactions by product</h3><p>Volume by product service</p></div></div><ProductBreakdown data={summary?.transactionsByProduct || []} loading={loading} /></div></div>
    <div class="panel recent-bills"><div class="panel-heading"><div><h3>Recent bills</h3><p>Latest completed billing runs</p></div><button class="text-button" onClick={() => onNavigate("bills")}>View all bills</button></div>{summary?.recentBills.length ? <div class="table-scroll"><table><thead><tr><th>Bill</th><th>Customer</th><th>Period</th><th>Amount</th><th>Status</th></tr></thead><tbody>{summary.recentBills.map((bill) => <tr key={bill.billId}><td><strong>#{bill.billId}</strong></td><td><strong>{bill.customerName}</strong><span class="table-detail">{bill.customerId}</span></td><td>{monthName(bill.billMonth)} {bill.billYear}</td><td>{formatCurrency(bill.totalBillAmount)}</td><td><span class="status active">{bill.status}</span></td></tr>)}</tbody></table></div> : <div class="empty-state">{loading ? "Loading recent bills…" : "No bills were found in this period."}</div>}</div>
    <div class="quick-actions"><button onClick={() => onNavigate("products")}><span>◇</span><strong>Set up a product</strong><small>Create services for enrollment</small></button><button onClick={() => onNavigate("customers")}><span>◉</span><strong>Add a customer</strong><small>Start an account profile</small></button><button onClick={() => onNavigate("rules")}><span>≡</span><strong>Configure a rule</strong><small>Define pricing logic</small></button></div>
  </section>;
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) { return <div class="metric-card"><span>{label}</span><strong>{value}</strong><small>{hint}</small></div>; }

function BillingTrend({ data, loading }: { data: DashboardSummary["billingTrend"]; loading: boolean }) {
  if (!data.length) return <div class="chart-placeholder"><span>{loading ? "Loading billing trend…" : "No billing trend is available for this period."}</span></div>;
  const max = Math.max(...data.map((point) => point.totalAmount), 1);
  return <div class="bar-chart">{data.map((point) => <div class="bar-column" key={point.month}><span class="bar-value">{formatCurrency(point.totalAmount)}</span><div class="bar-track"><div class="bar" style={{ height: `${Math.max((point.totalAmount / max) * 100, 6)}%` }}></div></div><span class="bar-label">{point.month.slice(5)}</span></div>)}</div>;
}

function ProductBreakdown({ data, loading }: { data: DashboardSummary["transactionsByProduct"]; loading: boolean }) {
  if (!data.length) return <div class="empty-state">{loading ? "Loading product activity…" : "No transactions are available for this period."}</div>;
  const total = data.reduce((sum, item) => sum + item.transactionCount, 0);
  return <div class="product-breakdown">{data.map((item, index) => <div class="product-row" key={item.productCode}><span class={`legend-dot dot-${index % 4}`}></span><div><strong>{item.productName}</strong><small>{item.productCode}</small></div><span>{item.transactionCount}<small> txns</small></span><div class="product-meter"><i style={{ width: `${(item.transactionCount / total) * 100}%` }}></i></div></div>)}</div>;
}

function formatCurrency(value?: number) { return value === undefined ? "₹ —" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value); }
function formatDate(value: string) { return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${value}T00:00:00`)); }
function monthName(month: number) { return new Intl.DateTimeFormat("en-IN", { month: "short" }).format(new Date(2026, month - 1, 1)); }
function toIsoDate(value: Date) { return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`; }
