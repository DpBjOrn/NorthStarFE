import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { ApiError, Customer, customersApi, Enrollment, Product, productsApi } from "../../services/api";
import { isCode, isIdentifier, isNonEmpty, trim, validateDateRange } from "../../utils/validation";

const blankCustomer = { customerId: "", customerName: "", address: "", contactNumber: "", email: "" };
const blankEnrollment = { productCode: "", accountNumber: "", effectiveFrom: toIsoDate(new Date()), effectiveTo: "" };

export function Customers() {
  const [customer, setCustomer] = useState<Customer>();
  const [lookupId, setLookupId] = useState("");
  const [customerForm, setCustomerForm] = useState(blankCustomer);
  const [enrollmentForm, setEnrollmentForm] = useState(blankEnrollment);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();

  useEffect(() => { void productsApi.list().then((items) => setProducts(items.filter((item) => item.status === "ACTIVE"))).catch(() => setError("Unable to load active products. Start the backend and refresh the page.")); }, []);

  const selectCustomer = async (customerId: string) => {
    setLoading(true); setError(undefined); setMessage(undefined);
    try {
      const [found, assigned] = await Promise.all([customersApi.get(customerId), customersApi.listEnrollments(customerId)]);
      setCustomer(found); setEnrollments(assigned); setLookupId(found.customerId);
      setEnrollmentForm({ ...blankEnrollment, productCode: products[0]?.productCode || "" });
    } catch (reason) {
      setCustomer(undefined); setEnrollments([]); setError(formatError(reason));
    } finally { setLoading(false); }
  };

  const lookup = (event: Event) => { event.preventDefault(); const customerId = trim(lookupId); if (!isIdentifier(customerId)) { setError("Enter a valid customer ID (2–64 letters, numbers, hyphens, or underscores)."); return; } void selectCustomer(customerId); };
  const createCustomer = async (event: Event) => {
    event.preventDefault();
    const payload = { customerId: trim(customerForm.customerId), customerName: trim(customerForm.customerName), address: trim(customerForm.address), contactNumber: trim(customerForm.contactNumber), email: trim(customerForm.email) };
    if (!isIdentifier(payload.customerId)) { setError("Customer ID must contain 2–64 letters, numbers, hyphens, or underscores."); return; }
    if (!isNonEmpty(payload.customerName, 2, 120)) { setError("Customer name must contain 2–120 characters."); return; }
    if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) { setError("Enter a valid email address."); return; }
    if (payload.contactNumber && !/^\+?[0-9][0-9 -]{6,19}$/.test(payload.contactNumber)) { setError("Enter a valid contact number."); return; }
    if (payload.address.length > 300) { setError("Address cannot exceed 300 characters."); return; }
    setCreating(true); setError(undefined); setMessage(undefined);
    try {
      const created = await customersApi.create({ ...payload, address: payload.address || undefined, contactNumber: payload.contactNumber || undefined, email: payload.email || undefined });
      setCustomerForm(blankCustomer); setCustomer(created); setEnrollments([]); setLookupId(created.customerId); setMessage(`${created.customerName} was created. You can now assign products to an account.`);
    } catch (reason) { setError(formatError(reason)); } finally { setCreating(false); }
  };
  const enroll = async (event: Event) => {
    event.preventDefault(); if (!customer) return;
    const payload = { ...enrollmentForm, productCode: trim(enrollmentForm.productCode), accountNumber: trim(enrollmentForm.accountNumber), effectiveTo: enrollmentForm.effectiveTo || null };
    if (!isCode(payload.productCode)) { setError("Select a valid product."); return; }
    if (!isIdentifier(payload.accountNumber)) { setError("Account number must contain 2–64 letters, numbers, hyphens, or underscores."); return; }
    const dates = validateDateRange(payload.effectiveFrom, payload.effectiveTo);
    if (!dates.valid) { setError(dates.message); return; }
    setEnrolling(true); setError(undefined); setMessage(undefined);
    try {
      const created = await customersApi.enroll(customer.customerId, payload);
      setEnrollments((current) => [...current, created]);
      setEnrollmentForm({ ...blankEnrollment, productCode: products[0]?.productCode || "" });
      setMessage(`${created.productCode} has been assigned to account ${created.accountNumber}.`);
    } catch (reason) { setError(formatError(reason)); } finally { setEnrolling(false); }
  };

  return <section class="page-content"><div class="page-heading"><div><p class="eyebrow">Account setup</p><h2>Customers &amp; Enrollments</h2><p>Create a customer, retrieve an existing profile, and enroll products to accounts.</p></div></div>
    {message && <div class="notice success" role="status">{message}<button onClick={() => setMessage(undefined)} aria-label="Dismiss message">×</button></div>}{error && <div class="notice error" role="alert">{error}<button onClick={() => setError(undefined)} aria-label="Dismiss error">×</button></div>}
    <div class="customer-tools"><form class="lookup-panel" onSubmit={lookup}><label for="customer-id">Find a customer by ID</label><div><input id="customer-id" required value={lookupId} placeholder="e.g. C1001" onInput={(event) => setLookupId(event.currentTarget.value)} /><button class="button primary" disabled={loading}>{loading ? "Finding…" : "Find customer"}</button></div><small>The API does not offer a customer directory, so use the known customer ID.</small></form></div>
    <div class="customer-layout"><form class="panel form-panel" onSubmit={createCustomer}><div class="panel-heading"><div><h3>Create customer</h3><p>Set up a new billable profile.</p></div></div><label>Customer ID *<input required value={customerForm.customerId} placeholder="C1002" onInput={(event) => setCustomerForm({ ...customerForm, customerId: event.currentTarget.value })} /></label><label>Customer name *<input required value={customerForm.customerName} placeholder="Asha Patel" onInput={(event) => setCustomerForm({ ...customerForm, customerName: event.currentTarget.value })} /></label><label>Email<input type="email" value={customerForm.email} placeholder="asha@example.test" onInput={(event) => setCustomerForm({ ...customerForm, email: event.currentTarget.value })} /></label><label>Contact number<input value={customerForm.contactNumber} placeholder="9000000001" onInput={(event) => setCustomerForm({ ...customerForm, contactNumber: event.currentTarget.value })} /></label><label>Address<textarea value={customerForm.address} placeholder="Mumbai" onInput={(event) => setCustomerForm({ ...customerForm, address: event.currentTarget.value })} /></label><button class="button primary" disabled={creating}>{creating ? "Creating…" : "Create customer"}</button></form>
      <div class="customer-detail">{customer ? <><div class="panel profile-card"><div class="profile-top"><div><p class="eyebrow">Customer profile</p><h3>{customer.customerName}</h3><p class="customer-id">{customer.customerId}</p></div><span class={`status ${customer.status.toLowerCase()}`}>{customer.status}</span></div><div class="profile-fields"><div><span>Email</span><strong>{customer.email || "Not provided"}</strong></div><div><span>Contact</span><strong>{customer.contactNumber || "Not provided"}</strong></div><div><span>Address</span><strong>{customer.address || "Not provided"}</strong></div></div></div>
        <div class="panel enrollment-panel"><div class="panel-heading"><div><h3>Product enrollments</h3><p>Assign an active product to a specific customer account.</p></div></div><form class="enrollment-form" onSubmit={enroll}><label>Product *<select required value={enrollmentForm.productCode} onInput={(event) => setEnrollmentForm({ ...enrollmentForm, productCode: event.currentTarget.value })}><option value="" disabled>Select a product</option>{products.map((product) => <option key={product.productCode} value={product.productCode}>{product.productName} ({product.productCode})</option>)}</select></label><label>Account number *<input required value={enrollmentForm.accountNumber} placeholder="ACC1001" onInput={(event) => setEnrollmentForm({ ...enrollmentForm, accountNumber: event.currentTarget.value })} /></label><label>Effective from *<input type="date" required value={enrollmentForm.effectiveFrom} onInput={(event) => setEnrollmentForm({ ...enrollmentForm, effectiveFrom: event.currentTarget.value })} /></label><label>Effective to<input type="date" min={enrollmentForm.effectiveFrom} value={enrollmentForm.effectiveTo} onInput={(event) => setEnrollmentForm({ ...enrollmentForm, effectiveTo: event.currentTarget.value })} /></label><button class="button primary" disabled={enrolling || products.length === 0}>{enrolling ? "Assigning…" : "Assign product"}</button></form>
          {enrollments.length ? <div class="table-scroll enrollment-table"><table><thead><tr><th>Product</th><th>Account</th><th>Effective period</th><th>Status</th></tr></thead><tbody>{enrollments.map((item) => <tr key={item.id}><td><strong>{item.productCode}</strong></td><td>{item.accountNumber}</td><td>{formatRange(item.effectiveFrom, item.effectiveTo)}</td><td><span class={`status ${item.status.toLowerCase()}`}>{item.status}</span></td></tr>)}</tbody></table></div> : <div class="empty-state">No product enrollments found for this customer.</div>}</div></> : <div class="panel empty-page"><div class="empty-icon">◉</div><h3>Customer profile workspace</h3><p>Find a customer by ID or create a new customer to manage their account-level product enrollments.</p></div>}</div>
    </div></section>;
}

function toIsoDate(value: Date) { return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`; }
function formatRange(from: string, to?: string | null) { return `${from} — ${to || "Open-ended"}`; }
function formatError(reason: unknown) { if (reason instanceof ApiError) return `${reason.code ? `${reason.code}: ` : ""}${reason.message}${reason.correlationId ? ` (Reference: ${reason.correlationId})` : ""}`; return "Cannot reach the NorthStar backend. Confirm it is running at localhost:8080."; }
