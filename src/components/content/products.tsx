import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { ApiError, Product, productsApi } from "../../services/api";
import { isCode, isNonEmpty, trim } from "../../utils/validation";

const initialForm = { productCode: "", productName: "", description: "", category: "" };

export function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();

  const loadProducts = async () => {
    setLoading(true);
    setError(undefined);
    try {
      setProducts(await productsApi.list());
    } catch (reason) {
      setError(formatError(reason));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadProducts(); }, []);

  const submit = async (event: Event) => {
    event.preventDefault();
    const payload = { productCode: trim(form.productCode).toUpperCase(), productName: trim(form.productName), category: trim(form.category).toUpperCase(), description: trim(form.description) };
    if (!isCode(payload.productCode)) { setError("Product code must start with a letter and contain 2–50 uppercase letters, numbers, or underscores."); return; }
    if (!isNonEmpty(payload.productName, 2, 100)) { setError("Product name must contain 2–100 characters."); return; }
    if (!isCode(payload.category)) { setError("Category must start with a letter and contain 2–50 uppercase letters, numbers, or underscores."); return; }
    if (payload.description.length > 500) { setError("Description cannot exceed 500 characters."); return; }
    setSaving(true);
    setError(undefined);
    try {
      const product = await productsApi.create({ ...payload, description: payload.description || undefined });
      setProducts((current) => [product, ...current]);
      setForm(initialForm);
      setMessage(`${product.productName} is now available for enrollment.`);
    } catch (reason) {
      setError(formatError(reason));
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (product: Product) => {
    if (!window.confirm(`Deactivate ${product.productName}? It will no longer be available for new use.`)) return;
    setError(undefined);
    try {
      const updated = await productsApi.deactivate(product.productCode);
      setProducts((current) => current.map((item) => item.productCode === updated.productCode ? updated : item));
      setMessage(`${updated.productName} has been deactivated.`);
    } catch (reason) {
      setError(formatError(reason));
    }
  };

  return <section class="page-content">
    <div class="page-heading"><div><p class="eyebrow">Catalog management</p><h2>Products</h2><p>Create services before enrolling them to a customer account.</p></div><button class="button secondary" onClick={() => void loadProducts()}>Refresh</button></div>
    {message && <div class="notice success" role="status">{message}<button onClick={() => setMessage(undefined)} aria-label="Dismiss message">×</button></div>}
    {error && <div class="notice error" role="alert">{error}<button onClick={() => setError(undefined)} aria-label="Dismiss error">×</button></div>}
    <div class="two-column">
      <form class="panel form-panel" onSubmit={submit}>
        <div class="panel-heading"><div><h3>New product</h3><p>All required fields are marked with an asterisk.</p></div></div>
        <label>Product code *<input required pattern="[A-Z][A-Z0-9_]{1,49}" maxLength={50} value={form.productCode} placeholder="FUND_TRANSFER" onInput={(e) => setForm({ ...form, productCode: e.currentTarget.value })} /></label>
        <label>Product name *<input required minLength={2} maxLength={100} value={form.productName} placeholder="Fund transfers" onInput={(e) => setForm({ ...form, productName: e.currentTarget.value })} /></label>
        <label>Category *<input required pattern="[A-Z][A-Z0-9_]{1,49}" maxLength={50} value={form.category} placeholder="PAYMENTS" onInput={(e) => setForm({ ...form, category: e.currentTarget.value })} /></label>
        <label>Description<textarea maxLength={500} value={form.description} placeholder="What this service covers" onInput={(e) => setForm({ ...form, description: e.currentTarget.value })} /></label>
        <button class="button primary" disabled={saving}>{saving ? "Creating…" : "Create product"}</button>
      </form>
      <div class="panel table-panel"><div class="panel-heading"><div><h3>Product catalog</h3><p>{products.length} product{products.length === 1 ? "" : "s"} returned by the service.</p></div></div>
        {loading ? <div class="empty-state">Loading products…</div> : products.length === 0 ? <div class="empty-state">No products yet. Create the first service to begin.</div> :
          <div class="table-scroll"><table><thead><tr><th>Product</th><th>Category</th><th>Status</th><th aria-label="Actions"></th></tr></thead><tbody>{products.map((product) => <tr key={product.productCode}><td><strong>{product.productName}</strong><span class="table-detail">{product.productCode}{product.description ? ` · ${product.description}` : ""}</span></td><td>{product.category}</td><td><span class={`status ${product.status.toLowerCase()}`}>{product.status}</span></td><td>{product.status === "ACTIVE" && <button class="text-button danger" onClick={() => void deactivate(product)}>Deactivate</button>}</td></tr>)}</tbody></table></div>}
      </div>
    </div>
  </section>;
}

function formatError(reason: unknown) {
  if (reason instanceof ApiError) return `${reason.code ? `${reason.code}: ` : ""}${reason.message}${reason.correlationId ? ` (Reference: ${reason.correlationId})` : ""}`;
  return "Cannot reach the NorthStar backend. Confirm it is running at localhost:8080.";
}
