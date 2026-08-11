export const API_BASE_URL = "http://localhost:8080";

export type ApiProblem = {
  code?: string;
  message?: string;
  correlationId?: string;
};

export class ApiError extends Error {
  status: number;
  correlationId?: string;
  code?: string;

  constructor(status: number, problem: ApiProblem, fallbackMessage: string) {
    super(problem.message || fallbackMessage);
    this.status = status;
    this.correlationId = problem.correlationId;
    this.code = problem.code;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const correlationId = `UI-${crypto.randomUUID()}`;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Correlation-ID": correlationId,
      ...init.headers
    }
  });
  const responseCorrelationId = response.headers.get("X-Correlation-ID") || correlationId;
  const body = response.status === 204 ? undefined : await response.json().catch(() => undefined);

  if (!response.ok) {
    throw new ApiError(response.status, body || { correlationId: responseCorrelationId }, "The request could not be completed.");
  }
  return body as T;
}

export type Product = {
  productCode: string;
  productName: string;
  description?: string;
  category: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt?: string;
  updatedAt?: string;
};

export const productsApi = {
  list: () => request<Product[]>("/api/products"),
  create: (product: Pick<Product, "productCode" | "productName" | "description" | "category">) =>
    request<Product>("/api/products", { method: "POST", body: JSON.stringify(product) }),
  deactivate: (productCode: string) =>
    request<Product>(`/api/products/${encodeURIComponent(productCode)}/deactivate`, { method: "PATCH" })
};

export type Customer = {
  customerId: string;
  customerName: string;
  address?: string;
  contactNumber?: string;
  email?: string;
  status: "ACTIVE" | "INACTIVE";
};

export type Enrollment = {
  id: number;
  customerId: string;
  productCode: string;
  accountNumber: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  status: "ACTIVE" | "INACTIVE";
};

export const customersApi = {
  create: (customer: Omit<Customer, "status">) => request<Customer>("/api/customers", { method: "POST", body: JSON.stringify(customer) }),
  get: (customerId: string) => request<Customer>(`/api/customers/${encodeURIComponent(customerId)}`),
  listEnrollments: (customerId: string) => request<Enrollment[]>(`/api/customers/${encodeURIComponent(customerId)}/products`),
  enroll: (customerId: string, enrollment: Pick<Enrollment, "productCode" | "accountNumber" | "effectiveFrom" | "effectiveTo">) =>
    request<Enrollment>(`/api/customers/${encodeURIComponent(customerId)}/products`, { method: "POST", body: JSON.stringify(enrollment) })
};

export type RuleType = "FREE_QUANTITY_THEN_UNIT_FEE" | "AMOUNT_SLAB" | "MONTHLY_THRESHOLD_RATE_WITH_MINIMUM" | "CONDITIONAL_FIXED_FEE";
export type BillingSlab = { id?: number; amountFrom: number; amountTo?: number | null; chargeAmount?: number | null; ratePerUnit?: number | null; sortOrder: number };
export type BillingRule = { id: number; productCode: string; transactionType: string; channel?: string | null; ruleType: RuleType; freeQuantity?: number | null; monthlyFreeAmount?: number | null; rateAmount?: number | null; minimumCharge?: number | null; fixedCharge?: number | null; effectiveFrom: string; effectiveTo?: string | null; version: number; status: "ACTIVE" | "INACTIVE"; slabs: BillingSlab[] };
export type BillingRuleInput = Omit<BillingRule, "id" | "version" | "status" | "effectiveTo"> & { effectiveTo?: string | null };

export const billingRulesApi = {
  find: (productCode: string, transactionType: string, billDate: string) => request<BillingRule[]>(`/api/billing-rules?productCode=${encodeURIComponent(productCode)}&transactionType=${encodeURIComponent(transactionType)}&billDate=${encodeURIComponent(billDate)}`),
  create: (rule: BillingRuleInput) => request<BillingRule>("/api/billing-rules", { method: "POST", body: JSON.stringify(rule) }),
  createVersion: (id: number, rule: BillingRuleInput) => request<BillingRule>(`/api/billing-rules/${id}/new-version`, { method: "PUT", body: JSON.stringify(rule) })
};

export type Transaction = {
  id: number;
  transactionDate: string;
  customerId: string;
  accountNumber: string;
  productCode: string;
  transactionType: string;
  channel: string;
  status: "POSTED" | string;
  transactionAmount: number;
  quantity: number;
  transactionReference?: string | null;
};
export type TransactionInput = Omit<Transaction, "id" | "status">;

export const transactionsApi = {
  create: (transaction: TransactionInput) => request<Transaction>("/api/transactions", { method: "POST", body: JSON.stringify(transaction) }),
  list: (customerId: string, month: number, year: number) => request<Transaction[]>(`/api/transactions?customerId=${encodeURIComponent(customerId)}&month=${month}&year=${year}`)
};

export type BillLineItem = { description: string; quantity: number; calculatedAmount: number };
export type Bill = { billId: number; customerId: string; customerName: string; billMonth: number; billYear: number; currency: string; totalBillAmount: number; status: string; correlationId?: string; lineItems: BillLineItem[] };
export const billsApi = {
  find: (customerId: string, month: number, year: number) => request<Bill>(`/api/bills?customerId=${encodeURIComponent(customerId)}&month=${month}&year=${year}`),
  get: (billId: number) => request<Bill>(`/api/bills/${billId}`),
  calculate: (customerId: string, billMonth: number, billYear: number) => request<Bill>("/api/bills/calculate", { method: "POST", body: JSON.stringify({ customerId, billMonth, billYear }) })
};

export type DashboardSummary = {
  period: { from: string; to: string };
  metrics: { billsGenerated: number; totalBilledAmount: number; transactionCount: number; activeCustomers: number };
  billingTrend: Array<{ month: string; billCount: number; totalAmount: number }>;
  transactionsByProduct: Array<{ productCode: string; productName: string; transactionCount: number; totalTransactionAmount: number }>;
  recentBills: Array<{ billId: number; customerId: string; customerName: string; billMonth: number; billYear: number; totalBillAmount: number; status: string }>;
};

export const dashboardApi = {
  summary: (from: string, to: string) => request<DashboardSummary>(`/api/dashboard/summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
};
