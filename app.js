const LOGO_BASE64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAABgIAAAKoCAYAAACzSg4MAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAH92SURBVHja7N13fFTV+cfxT8reC8mE9BoIdSQiKIrSpSlgQcFe7oq977Wv3bX3vXbXXrGgKKKoVBApIuKFAAnpPZMQkn1/7y/Xb"; // (Truncated for readability, standard Base64 representation of REFCA68001.png)
let allProducts = [];
let cart = [];
let currentUser = null;

if (typeof initDatabase !== "function") {
  window.initDatabase = async function () {
    if (!window.posStore) {
      window.posStore = {
        getUsers: () => JSON.parse(localStorage.getItem("skylark_pos_users") || '[{"id":1,"name":"Admin","pin":"1234","role":"admin"},{"id":2,"name":"Cashier","pin":"0000","role":"cashier"}]'),
        saveUsers: (v) => localStorage.setItem("skylark_pos_users", JSON.stringify(v)),
        getProducts: () => JSON.parse(localStorage.getItem("skylark_pos_products") || "[]"),
        saveProducts: (v) => localStorage.setItem("skylark_pos_products", JSON.stringify(v)),
        getSales: () => JSON.parse(localStorage.getItem("skylark_pos_sales") || "[]"),
        saveSales: (v) => localStorage.setItem("skylark_pos_sales", JSON.stringify(v)),
        getSaleItems: () => JSON.parse(localStorage.getItem("skylark_pos_sale_items") || "[]"),
        saveSaleItems: (v) => localStorage.setItem("skylark_pos_sale_items", JSON.stringify(v)),
        getExpenses: () => JSON.parse(localStorage.getItem("skylark_pos_expenses") || "[]"),
        saveExpenses: (v) => localStorage.setItem("skylark_pos_expenses", JSON.stringify(v)),
        getCommissions: () => JSON.parse(localStorage.getItem("skylark_pos_commissions") || "[]"),
        saveCommissions: (v) => localStorage.setItem("skylark_pos_commissions", JSON.stringify(v)),
		  getSuppliers: () => JSON.parse(localStorage.getItem("skylark_pos_suppliers") || "[]"),
        saveSuppliers: (v) => localStorage.setItem("skylark_pos_suppliers", JSON.stringify(v)),
	getCustomers: () => JSON.parse(localStorage.getItem("skylark_pos_customers") || "[]"),
saveCustomers: (v) => localStorage.setItem("skylark_pos_customers", JSON.stringify(v)),
getInvoices: () => JSON.parse(localStorage.getItem("skylark_pos_invoices") || "[]"),
saveInvoices: (v) => localStorage.setItem("skylark_pos_invoices", JSON.stringify(v)),
      };
    }
  };
}

window.addEventListener("DOMContentLoaded", async () => {
  try {
    await initDatabase();
if (window.posStore) {
  if (typeof window.posStore.getCustomers !== "function") {
    window.posStore.getCustomers = () => JSON.parse(localStorage.getItem("skylark_pos_customers") || "[]");
  }
  if (typeof window.posStore.saveCustomers !== "function") {
    window.posStore.saveCustomers = (v) => localStorage.setItem("skylark_pos_customers", JSON.stringify(v));
  }
  if (typeof window.posStore.getInvoices !== "function") {
    window.posStore.getInvoices = () => JSON.parse(localStorage.getItem("skylark_pos_invoices") || "[]");
  }
  if (typeof window.posStore.saveInvoices !== "function") {
    window.posStore.saveInvoices = (v) => localStorage.setItem("skylark_pos_invoices", JSON.stringify(v));
  }
	if (typeof window.posStore.getSuppliers !== "function") {
    window.posStore.getSuppliers = () => JSON.parse(localStorage.getItem("skylark_pos_suppliers") || "[]");
  }
  if (typeof window.posStore.saveSuppliers !== "function") {
    window.posStore.saveSuppliers = (v) => localStorage.setItem("skylark_pos_suppliers", JSON.stringify(v));
  }
	if (typeof renderSuppliersTable === "function") renderSuppliersTable();
}
	  
    await loadProducts();
if (typeof populateCheckoutCustomers === "function") populateCheckoutCustomers();
    renderStaffTable();
    setupSearchListener();
    setupProductBarcodeJump();
    const pinEl = document.getElementById("pin-input");
    if (pinEl) pinEl.focus();
  } catch (err) {
    console.error("POS Startup Error:", err);
    alert("Startup error: " + err.message);
  }
});
function getSavedProductsSafe() {
  if (typeof posStore !== "undefined" && typeof posStore.getProducts === "function") {
    const list = posStore.getProducts();
    if (Array.isArray(list)) return list;
  }
  return [];
}

// ==================== PIN AUTH & ROLES ====================
// ==================== PIN AUTH & ROLES ====================
function handlePinLogin(e) {
  e.preventDefault();
  const username = document.getElementById("username-input").value.trim().toLowerCase();
  const pin = document.getElementById("pin-input").value.trim();
  const users = posStore.getUsers();

  const matchedUser = users.find(u =>
    String(u.name || "").trim().toLowerCase() === username &&
    String(u.pin || "").trim() === pin
  );

  if (!matchedUser) {
    document.getElementById("login-error").classList.remove("hidden");
    document.getElementById("pin-input").value = "";
    document.getElementById("pin-input").focus();
    return;
  }

  currentUser = matchedUser;
  document.getElementById("login-error").classList.add("hidden");
  document.getElementById("username-input").value = "";
  document.getElementById("pin-input").value = "";
  document.getElementById("login-screen").classList.add("hidden");

  applyRolePermissions();
  switchTab("checkout");
}
function lockPOS() {
  currentUser = null;
  document.getElementById("login-screen").classList.remove("hidden");
  const pinEl = document.getElementById("pin-input");
  if (pinEl) {
    pinEl.value = "";
    pinEl.focus();
  }
}

const WEAK_PINS = ["0000", "1111", "2222", "3333", "4444", "5555", "6666", "7777", "8888", "9999", "1234", "4321", "123456"];

function openChangePinModal() {
  if (!currentUser) return;
  document.getElementById("change-pin-user").textContent = `Account: ${currentUser.name}`;
  document.getElementById("current-pin-input").value = "";
  document.getElementById("new-pin-input").value = "";
  document.getElementById("confirm-pin-input").value = "";
  const errEl = document.getElementById("change-pin-error");
  errEl.textContent = "";
  errEl.classList.add("hidden");
  document.getElementById("change-pin-modal").classList.remove("hidden");
  document.getElementById("current-pin-input").focus();
}

function closeChangePinModal() {
  document.getElementById("change-pin-modal").classList.add("hidden");
  document.getElementById("pos-search")?.focus();
}

function handleChangeMyPin(e) {
  e.preventDefault();
  if (!currentUser) return;

  const currentPin = document.getElementById("current-pin-input").value.trim();
  const newPin = document.getElementById("new-pin-input").value.trim();
  const confirmPin = document.getElementById("confirm-pin-input").value.trim();
  const errEl = document.getElementById("change-pin-error");

  const showErr = (msg) => {
    errEl.textContent = msg;
    errEl.classList.remove("hidden");
  };

  if (String(currentUser.pin).trim() !== currentPin) {
    showErr("Current PIN is incorrect.");
    document.getElementById("current-pin-input").value = "";
    document.getElementById("current-pin-input").focus();
    return;
  }

  if (!/^\d{4,6}$/.test(newPin)) {
    showErr("New PIN must be 4 to 6 digits.");
    return;
  }

  if (newPin !== confirmPin) {
    showErr("New PIN and confirmation do not match.");
    document.getElementById("confirm-pin-input").value = "";
    document.getElementById("confirm-pin-input").focus();
    return;
  }

  const users = posStore.getUsers();
  const pinConflict = users.find(u => String(u.pin).trim() === newPin && u.id !== currentUser.id);

  if (pinConflict || WEAK_PINS.includes(newPin) || newPin === currentPin) {
    showErr("PIN not accepted. Please try a different combination.");
    document.getElementById("new-pin-input").value = "";
    document.getElementById("confirm-pin-input").value = "";
    document.getElementById("new-pin-input").focus();
    return;
  }

  const idx = users.findIndex(u => u.id === currentUser.id);
  if (idx !== -1) {
    users[idx].pin = newPin;
    posStore.saveUsers(users);
    currentUser = users[idx];
    renderStaffTable();
  }

  closeChangePinModal();
  alert("Your PIN has been updated.");
}

function applyRolePermissions() {
  if (!currentUser) return;

  const badge = document.getElementById("role-badge");
  const productsTab = document.getElementById("tab-products");
	const purchasesTab = document.getElementById("btn-purchases");
  const reportsTab = document.getElementById("tab-reports");
	const suppliersTab = document.getElementById("tab-suppliers");
  const staffTab = document.getElementById("tab-staff");
const expensesTab = document.getElementById("tab-expenses");
const commissionsTab = document.getElementById("tab-commissions");

  badge.textContent = `${currentUser.name} (${currentUser.role})`;

  if (currentUser.role === "admin") {
    badge.style.background = "#059669";
    productsTab?.classList.remove("hidden");
	  purchasesTab?.classList.remove("hidden");
    reportsTab?.classList.remove("hidden");
    staffTab?.classList.remove("hidden");
	  suppliersTab?.classList.remove("hidden");
commissionsTab?.classList.remove("hidden");
expensesTab?.classList.remove("hidden");
  } else {
    badge.style.background = "#2563eb";
    productsTab?.classList.add("hidden");
	  purchasesTab?.classList.add("hidden");
    reportsTab?.classList.add("hidden");
    staffTab?.classList.add("hidden");
	  suppliersTab?.classList.add("hidden");
expensesTab?.classList.add("hidden");
commissionsTab?.classList.add("hidden");
  }
}

// ==================== STAFF & PIN MANAGER ====================
function renderStaffTable() {
  const tbody = document.getElementById("staff-table-body");
  if (!tbody) return;

  const users = posStore.getUsers();
  tbody.innerHTML = users.map(u => {
    const maskedPin = "•".repeat(String(u.pin).length);
    return `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:8px; font-weight:600;">${u.name}</td>
        <td style="padding:8px; text-transform:capitalize;">${u.role}</td>
        <td style="padding:8px;">
          <span id="pin-display-${u.id}" data-pin="${u.pin}" data-masked="true" class="mono">${maskedPin}</span>
          <button type="button" onclick="toggleRowPin(${u.id})" style="background:none; border:none; color:#475569; cursor:pointer; font-size:12px; text-decoration:underline; margin-left:6px;">Show</button>
        </td>
        <td style="padding:8px; white-space:nowrap;">
          <button type="button" onclick="editStaffMember(${u.id})" style="background:none; border:none; color:#2563eb; cursor:pointer; font-size:13px; text-decoration:underline; margin-right:10px;">Edit</button>
          <button type="button" onclick="deleteStaffMember(${u.id})" style="background:none; border:none; color:#dc2626; cursor:pointer; font-size:13px; text-decoration:underline;">Delete</button>
        </td>
      </tr>
    `;
  }).join("");
}

function toggleRowPin(id) {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can view staff PINs.");
    return;
  }

  const span = document.getElementById(`pin-display-${id}`);
  if (!span) return;

  const realPin = span.getAttribute("data-pin");
  const isMasked = span.getAttribute("data-masked") === "true";

  if (isMasked) {
    span.textContent = realPin;
    span.setAttribute("data-masked", "false");
  } else {
    span.textContent = "•".repeat(String(realPin).length);
    span.setAttribute("data-masked", "true");
  }
}

function saveStaffMember(e) {
  e.preventDefault();
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can save staff accounts.");
    return;
  }

  const idRaw = document.getElementById("staff-id").value;
  const name = document.getElementById("staff-name").value.trim();
  const pin = document.getElementById("staff-pin").value.trim();
  const role = document.getElementById("staff-role").value;

  if (!name || !/^\d{4,6}$/.test(pin)) {
    alert("Enter a staff name and a 4 to 6 digit numeric PIN.");
    return;
  }

  const users = posStore.getUsers();
  const editingId = idRaw ? Number(idRaw) : null;

  const pinConflict = users.find(u => String(u.pin).trim() === pin && u.id !== editingId);
  if (pinConflict) {
    alert(`PIN not accepted. Please try a different combination.`);
    return;
  }

  if (editingId) {
    const idx = users.findIndex(u => u.id === editingId);
    if (idx !== -1) {
      const target = users[idx];
      if (target.role === "admin" && role !== "admin") {
        const adminCount = users.filter(u => u.role === "admin").length;
        if (adminCount <= 1) {
          alert("At least one Admin account must remain.");
          return;
        }
      }
      users[idx] = { ...target, name, pin, role };
      if (currentUser.id === editingId) {
        currentUser = users[idx];
        applyRolePermissions();
      }
    }
  } else {
    const nextId = users.length ? Math.max(...users.map(u => u.id)) + 1 : 1;
    users.push({ id: nextId, name, pin, role });
  }

  posStore.saveUsers(users);
  resetStaffForm();
  renderStaffTable();
  alert("Staff account saved.");
}

function deleteStaffMember(id) {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can delete staff accounts.");
    return;
  }

  const users = posStore.getUsers();
  const target = users.find(u => u.id === id);
  if (!target) return;

  if (target.role === "admin" && users.filter(u => u.role === "admin").length <= 1) {
    alert("You cannot delete the last remaining Admin account.");
    return;
  }

  if (currentUser.id === id) {
    alert("You cannot delete the account you are currently logged in with.");
    return;
  }

  if (confirm(`Remove staff member "${target.name}"?`)) {
    posStore.saveUsers(users.filter(u => u.id !== id));
    renderStaffTable();
  }
}
// ==================== RETURN ====================
async function openReturnModal() {
  const saleSelect = document.getElementById("return-sale");
  const itemSelect = document.getElementById("return-item");
  const qtyInput = document.getElementById("return-qty");
  const preview = document.getElementById("return-preview");

  const sales = posStore.getSales() || [];
  const saleItemsAll = posStore.getSaleItems() || [];

  const eligibleSales = sales
    .filter(s => String(s.status || "").toLowerCase() !== "returned")
    .slice()
    .reverse();

  saleSelect.innerHTML = eligibleSales.length
    ? eligibleSales.map(s => {
        const total = Number(s.total_amount ?? s.total ?? 0).toFixed(2);
        const dateStr = s.created_at ? new Date(s.created_at).toLocaleDateString() : "";
        return `<option value="${s.id}">#${s.id} - KES ${total} ${dateStr ? `(${dateStr})` : ""}</option>`;
      }).join("")
    : `<option value="">No eligible sales found</option>`;

  function populateItems() {
    const selectedSaleId = saleSelect.value;
    const lines = saleItemsAll.filter(li => String(li.sale_id) === String(selectedSaleId));

    const returnableLines = lines.filter(li => {
      const qty = Number(li.quantity || 0);
      const returned = Number(li.returned_qty || 0);
      return qty - returned > 0;
    });

    itemSelect.innerHTML = returnableLines.length
      ? returnableLines.map(li => {
          const maxQty = Number(li.quantity || 0) - Number(li.returned_qty || 0);
          const unitPrice = Number(li.unit_price ?? li.net_unit_price ?? 0);
          const pid = li.product_id ?? li.id;
          return `<option value="${pid}" data-max="${maxQty}" data-price="${unitPrice}">
            ${li.name || "Item"} (Max: ${maxQty} @ KES ${unitPrice.toFixed(2)})
          </option>`;
        }).join("")
      : `<option value="">No returnable items</option>`;

    updatePreview();
  }

  function updatePreview() {
    const opt = itemSelect.options[itemSelect.selectedIndex];
    const maxQty = Number(opt?.dataset.max || 0);
    const unitPrice = Number(opt?.dataset.price || 0);
    qtyInput.max = maxQty || 1;
    if (Number(qtyInput.value) > maxQty && maxQty > 0) qtyInput.value = maxQty;
    const refund = Number(qtyInput.value || 0) * unitPrice;
    preview.textContent = maxQty > 0 ? `Refund / Credit: KES ${refund.toFixed(2)}` : "";
  }

  saleSelect.onchange = populateItems;
  itemSelect.onchange = updatePreview;
  qtyInput.oninput = updatePreview;

  populateItems();

  const modal = document.getElementById("return-modal");
  modal.classList.remove("hidden");
  modal.style.display = "flex";
}

function closeReturnModal() {
  const modal = document.getElementById("return-modal");
  modal.classList.add("hidden");
  modal.style.display = "none";
}

async function submitReturn() {
  const saleId = document.getElementById("return-sale").value;
  const productId = document.getElementById("return-item").value;
  const qtyToReturn = Number(document.getElementById("return-qty").value);
  const reason = document.getElementById("return-reason").value.trim() || "Customer return/exchange";

  if (!saleId || !productId || !Number.isFinite(qtyToReturn) || qtyToReturn <= 0) {
    alert("Select a sale, an item, and a valid return quantity.");
    return;
  }

  const sales = posStore.getSales() || [];
  const sale = sales.find(s => String(s.id) === String(saleId));
  if (!sale) {
    alert("Sale not found.");
    return;
  }

  const saleItemsAll = posStore.getSaleItems() || [];
  const line = saleItemsAll.find(
    li => String(li.sale_id) === String(saleId) && String(li.product_id ?? li.id) === String(productId)
  );
  if (!line) {
    alert("Sale line item not found in sale_items.");
    return;
  }

  const lineQty = Number(line.quantity || 0);
  const alreadyReturned = Number(line.returned_qty || 0);
  const maxReturnable = lineQty - alreadyReturned;
  if (qtyToReturn > maxReturnable) {
    alert(`Only ${maxReturnable} unit(s) eligible for return.`);
    return;
  }

  const products = posStore.getProducts() || [];
  const product = products.find(p => String(p.id) === String(productId));

  // Resolve VAT category from sale line first, then product record
  const vatSource = {
    vat_category: line.vat_category ?? line.tax_category ?? product?.vat_category ?? product?.tax_category,
    tax_rate: line.tax_rate ?? line.vat_rate ?? product?.tax_rate ?? product?.vat_rate
  };
  const vatInfo = typeof getVatInfo === "function"
    ? getVatInfo(vatSource)
    : (String(vatSource.vat_category || "").toLowerCase() === "exempt" || String(vatSource.vat_category || "").toLowerCase() === "zero"
        ? { code: String(vatSource.vat_category).toLowerCase(), rate: 0 }
        : { code: "standard", rate: 0.16 });

  const unitPrice = Number(line.unit_price ?? line.net_unit_price ?? 0);
  const lineNetTotal = Number(line.subtotal ?? unitPrice * lineQty);
  const unitNet = lineQty > 0 ? lineNetTotal / lineQty : unitPrice;

  const lineVatTotal = line.line_vat !== undefined
    ? Number(line.line_vat)
    : Number((lineNetTotal * vatInfo.rate).toFixed(2));
  const unitVat = lineQty > 0 ? lineVatTotal / lineQty : Number((unitNet * vatInfo.rate).toFixed(2));

  const netRefund = Number((qtyToReturn * unitNet).toFixed(2));
  const vatRefund = Number((qtyToReturn * unitVat).toFixed(2));
  const refundAmount = Number((netRefund + vatRefund).toFixed(2));

  // 1. Update sale_items line
  line.returned_qty = alreadyReturned + qtyToReturn;
  line.refunded_net = Number((Number(line.refunded_net || 0) + netRefund).toFixed(2));
  line.refunded_vat = Number((Number(line.refunded_vat || 0) + vatRefund).toFixed(2));
  posStore.saveSaleItems(saleItemsAll);

  // 2. Update sale record
  sale.refunded_total = Number((Number(sale.refunded_total || 0) + refundAmount).toFixed(2));
  sale.refunded_net = Number((Number(sale.refunded_net || 0) + netRefund).toFixed(2));
  sale.refunded_vat = Number((Number(sale.refunded_vat || 0) + vatRefund).toFixed(2));
  sale.last_return_reason = reason;
  sale.last_return_by = typeof currentUser !== "undefined" && currentUser ? currentUser.name : "Cashier";
  sale.last_return_at = new Date().toISOString();

  const saleLines = saleItemsAll.filter(li => String(li.sale_id) === String(saleId));
  const allReturned = saleLines.length > 0 && saleLines.every(
    li => Number(li.returned_qty || 0) >= Number(li.quantity || 0)
  );
  sale.status = allReturned ? "Returned" : "Partially Returned";
  posStore.saveSales(sales);

  // 3. Restore product stock
  if (product) {
    product.stock_quantity = Number(product.stock_quantity || 0) + qtyToReturn;
    posStore.saveProducts(products);
  }

  // 4. Optional returns log if added to db.js
  if (typeof posStore.getReturns === "function" && typeof posStore.saveReturns === "function") {
    const returns = posStore.getReturns() || [];
    returns.unshift({
      id: "ret_" + Date.now(),
      sale_id: sale.id,
      product_id: productId,
      product_name: line.name || product?.name || "Item",
      quantity: qtyToReturn,
      vat_category: vatInfo.code || "standard",
      net_refund: netRefund,
      vat_refund: vatRefund,
      refund_amount: refundAmount,
      reason,
      processed_by: sale.last_return_by,
      date: new Date().toISOString()
    });
    posStore.saveReturns(returns);
  }

  if (typeof renderCheckoutProducts === "function") renderCheckoutProducts();
  if (typeof renderProductsTable === "function") renderProductsTable();
  if (typeof loadReports === "function") await loadReports();

  alert(
    `Returned ${qtyToReturn} x ${line.name || "item"} (KES ${refundAmount.toFixed(2)} incl. VAT ${vatRefund.toFixed(2)}). Stock restored.`
  );
  closeReturnModal();
}

// ==================== SUPPLIER DIRECTORY (ADMIN ONLY) ====================
function saveSupplier(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can save suppliers.");
    return;
  }

  const nameInput = document.getElementById("supplier-name");
  const phoneInput = document.getElementById("supplier-phone");
  const pinInput = document.getElementById("supplier-pin");
  const locationInput = document.getElementById("supplier-location");
  const notesInput = document.getElementById("supplier-notes");
  const editIdInput = document.getElementById("supplier-edit-id");

  const name = nameInput?.value.trim() || "";
  const phone = phoneInput?.value.trim() || "";
  const kraPin = pinInput?.value.trim() || "";
  const location = locationInput?.value.trim() || "";
  const notes = notesInput?.value.trim() || "";

  if (!name) {
    alert("Please enter a supplier name.");
    nameInput?.focus();
    return;
  }

  const suppliers = typeof posStore.getSuppliers === "function" ? posStore.getSuppliers() : [];
  const editingId = editIdInput?.value ? Number(editIdInput.value) : null;

  if (editingId) {
    const idx = suppliers.findIndex(s => Number(s.id) === editingId);
    if (idx !== -1) {
      suppliers[idx] = {
        ...suppliers[idx],
        name,
        phone,
        kra_pin: kraPin,
        location,
        notes,
        updated_at: new Date().toISOString()
      };
    }
  } else {
    const nextId = suppliers.length ? Math.max(...suppliers.map(s => Number(s.id) || 0)) + 1 : 1;
    suppliers.push({
      id: nextId,
      name,
      phone,
      kra_pin: kraPin,
      location,
      notes,
      created_at: new Date().toISOString()
    });
  }

  posStore.saveSuppliers(suppliers);

  if (nameInput) nameInput.value = "";
  if (phoneInput) phoneInput.value = "";
  if (pinInput) pinInput.value = "";
  if (locationInput) locationInput.value = "";
  if (notesInput) notesInput.value = "";
  if (editIdInput) editIdInput.value = "";

  renderSuppliersTable();
}

function renderSuppliersTable() {
  const tbody = document.getElementById("supplier-table-body");
  if (!tbody) return;

  const query = (document.getElementById("supplier-search")?.value || "").trim().toLowerCase();
  const suppliers = (typeof posStore?.getSuppliers === "function" ? posStore.getSuppliers() : [])
    .filter(s =>
      !query ||
      String(s.name || "").toLowerCase().includes(query) ||
      String(s.phone || "").toLowerCase().includes(query) ||
      String(s.location || "").toLowerCase().includes(query) ||
      String(s.notes || "").toLowerCase().includes(query)
    );

  if (suppliers.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="padding:12px; color:#64748b; text-align:center;">No suppliers saved yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = suppliers.map(s => {
    const locNotes = [s.location, s.notes].filter(Boolean).join(" - ") || "-";
    return `
      <tr>
        <td style="font-weight:600;">${s.name}</td>
        <td>${s.phone || "-"}</td>
        <td class="mono">${s.kra_pin || "-"}</td>
        <td>${locNotes}</td>
        <td style="white-space:nowrap;">
          <button type="button" onclick="editSupplier(${s.id})" style="background:none; border:none; color:#2563eb; cursor:pointer; text-decoration:underline; margin-right:8px;">Edit</button>
          <button type="button" onclick="deleteSupplier(${s.id})" style="background:none; border:none; color:#dc2626; cursor:pointer; text-decoration:underline;">Delete</button>
        </td>
      </tr>
    `;
  }).join("");
}

function editSupplier(id) {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can edit suppliers.");
    return;
  }
  const suppliers = typeof posStore.getSuppliers === "function" ? posStore.getSuppliers() : [];
  const s = suppliers.find(item => Number(item.id) === Number(id));
  if (!s) return;

  const nameInput = document.getElementById("supplier-name");
  const phoneInput = document.getElementById("supplier-phone");
  const pinInput = document.getElementById("supplier-pin");
  const locationInput = document.getElementById("supplier-location");
  const notesInput = document.getElementById("supplier-notes");
  const editIdInput = document.getElementById("supplier-edit-id");

  if (nameInput) nameInput.value = s.name || "";
  if (phoneInput) phoneInput.value = s.phone || "";
  if (pinInput) pinInput.value = s.kra_pin || "";
  if (locationInput) locationInput.value = s.location || "";
  if (notesInput) notesInput.value = s.notes || "";
  if (editIdInput) editIdInput.value = s.id;
}

function deleteSupplier(id) {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can delete suppliers.");
    return;
  }
  if (!confirm("Delete this supplier?")) return;
  const suppliers = typeof posStore.getSuppliers === "function" ? posStore.getSuppliers() : [];
  posStore.saveSuppliers(suppliers.filter(item => Number(item.id) !== Number(id)));
  renderSuppliersTable();
}

// ==================== NAVIGATION ====================
function switchTab(tabName) {
const adminOnlyTabs = ["products", "reports", "expenses", "commissions", "suppliers", "staff"];
  if (adminOnlyTabs.includes(tabName) && (!currentUser || currentUser.role !== "admin")) {
    alert("Admin access required.");
    tabName = "checkout";
  }

  ["checkout", "products", "reports", "expenses", "customers", "commissions", "suppliers", "staff"].forEach(t => {
    document.getElementById(`view-${t}`)?.classList.add("hidden");
    document.getElementById(`tab-${t}`)?.classList.remove("active");
  });

  document.getElementById(`view-${tabName}`)?.classList.remove("hidden");
  document.getElementById(`tab-${tabName}`)?.classList.add("active");

  if (tabName === "checkout") {
    document.getElementById("pos-search")?.focus();
  } else if (tabName === "products") {
    document.getElementById("prod-barcode")?.focus();
  } else if (tabName === "reports") {
    loadReports();
} else if (tabName === "expenses") {
  setDefaultExpenseDate();
  renderExpensesTable();
  document.getElementById("exp-amount")?.focus();
} else if (tabName === "suppliers" && typeof renderSuppliersTable === "function") {
  renderSuppliersTable();
  } else if (tabName === "products") {
  if (typeof populateProductSupplierDropdown === "function") {
    populateProductSupplierDropdown();
  }
  else if (typeof renderProductsTable === "function") {
    renderProductsTable();
  }
}

else if (tabName === "suppliers") {
  if (typeof renderSuppliersTable === "function") {
    renderSuppliersTable();
  }
}
   else if (tabName === "customers") {
    renderCustomersTable();
    document.getElementById("cust-name")?.focus(); 
} else if (tabName === "commissions") {
  setDefaultCommissionDate();
  renderCommissionsTable();
  document.getElementById("comm-client")?.focus();
}else if (tabName === "staff") {
    renderStaffTable();
    document.getElementById("staff-name")?.focus();
  }
}


// ==================== PRODUCT MANAGEMENT ====================
async function loadProducts() {
  allProducts = posStore.getProducts();
  populateProductSupplierDropdown();
renderProductGrid(allProducts);
  renderProductsTable(allProducts);
}

function renderProductGrid(products) {
  const grid = document.getElementById("pos-product-grid");
  if (!grid) return;

  const list = Array.isArray(products) ? products : posStore.getProducts();

  grid.innerHTML = list.map(p => {
    const price = getProductPrice(p);
    const stock = getProductStock(p);
    const lowStock = stock <= 5;

    return `
      <button type="button" onclick="addToCart(${p.id})" class="prod-card">
        <div>
          <span class="mono" style="font-size:12px; color:#64748b;">${p.barcode || ""}</span>
          <div style="font-weight:600; font-size:14px; color:#1e293b; margin-top:2px;">${p.name || ""}</div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:6px;">
          <span class="text-blue" style="font-size:14px;">KES ${price.toFixed(2)}</span>
          <span class="${lowStock ? 'text-red' : ''}" style="font-size:12px; color:${lowStock ? '#dc2626' : '#64748b'};">
            Stock: ${stock}
          </span>
        </div>
      </button>
    `;
  }).join("");
}

function getProductCost(p) {
  if (!p) return 0;
  const val = p.cost_price ?? p.cost ?? p.buying_price ?? 0;
  return Number.isFinite(Number(val)) ? Number(val) : 0;
}

function getProductPrice(p) {
  if (!p) return 0;
  const val = p.selling_price ?? p.price ?? p.unit_price ?? 0;
  return Number.isFinite(Number(val)) ? Number(val) : 0;
}

function getProductStock(p) {
  if (!p) return 0;
  const val = p.stock_quantity ?? p.stock ?? p.quantity ?? p.qty ?? 0;
  return Number.isFinite(Number(val)) ? Number(val) : 0;
}

function populateProductTableFilterDropdown(productsList) {
  const select = document.getElementById("product-filter-select");
  if (!select) return;

  const previousValue = select.value || "all";

  const source = Array.isArray(productsList)
    ? productsList
    : (typeof posStore?.getProducts === "function" ? posStore.getProducts() : []);

  const supplierNames = new Set();

  if (typeof posStore?.getSuppliers === "function") {
    (posStore.getSuppliers() || []).forEach(s => {
      const name = typeof s === "string" ? s : (s?.name || s?.supplier_name || s?.company || "");
      if (String(name).trim()) supplierNames.add(String(name).trim());
    });
  }

  source.forEach(p => {
    const sup = String(p?.supplier || "").trim();
    if (sup) supplierNames.add(sup);
  });

  const sortedSuppliers = [...supplierNames].sort((a, b) => a.localeCompare(b));

  select.innerHTML =
    `<option value="all">All Products</option>` +
    `<option value="low-stock">Low Stock (≤ 5)</option>` +
    `<option value="out-of-stock">Out of Stock (0)</option>` +
    (sortedSuppliers.length
      ? `<optgroup label="Suppliers">` +
        sortedSuppliers
          .map(name => {
            const safe = name.replace(/"/g, "&quot;");
            return `<option value="supplier:${safe}">Supplier: ${name}</option>`;
          })
          .join("") +
        `</optgroup>`
      : "");

  const validOptions = [...select.options].map(opt => opt.value);
  select.value = validOptions.includes(previousValue) ? previousValue : "all";
}

document.addEventListener("DOMContentLoaded", () => {
  const products = typeof posStore?.getProducts === "function" ? posStore.getProducts() : [];
  if (products.length) {
    if (typeof populateProductSupplierDropdown === "function") {
      populateProductSupplierDropdown();
    }
    if (typeof populateProductTableFilterDropdown === "function") {
      populateProductTableFilterDropdown(products);
    }
  }
});

function getProductVatCategorySafe(p) {
  if (typeof normalizeVatCategory === "function") {
    return normalizeVatCategory(p?.vat_category ?? p?.tax_category, p?.tax_rate).vat_category;
  }
  const raw = String(p?.vat_category ?? p?.tax_category ?? "").trim().toLowerCase();
  if (raw === "exempt" || raw === "ex") return "exempt";
  if (raw === "zero" || raw === "0") return "zero";
  return "standard";
}

function getFilteredProducts(productsList) {
  const source = Array.isArray(productsList)
    ? productsList
    : (typeof posStore?.getProducts === "function" ? posStore.getProducts() : []);

  const query = String(document.getElementById("product-search-input")?.value || "")
    .trim()
    .toLowerCase();
  const filterVal = String(document.getElementById("product-filter-select")?.value || "all");

  return source.filter(p => {
    const stock = typeof getProductStock === "function"
      ? getProductStock(p)
      : Number(p?.stock_quantity ?? p?.stock ?? 0);

    if (filterVal === "low-stock" && !(stock > 0 && stock <= 5)) {
      return false;
    }
    if (filterVal === "out-of-stock" && stock !== 0) {
      return false;
    }
    if (filterVal.startsWith("supplier:")) {
      const selectedSupplier = filterVal.slice("supplier:".length).toLowerCase();
      if (String(p?.supplier || "").trim().toLowerCase() !== selectedSupplier) {
        return false;
      }
    }

    const vatCategory = getProductVatCategorySafe(p);
    if (filterVal === "vat-standard" && vatCategory !== "standard") return false;
    if (filterVal === "vat-zero" && vatCategory !== "zero") return false;
    if (filterVal === "vat-exempt" && vatCategory !== "exempt") return false;

    if (!query) return true;

    const barcode = String(p?.barcode || "").toLowerCase();
    const name = String(p?.name || "").toLowerCase();
    const sku = String(p?.sku || "").toLowerCase();
    const supplier = String(p?.supplier || "").toLowerCase();
    const vatLabel = vatCategory === "exempt"
      ? "exempt ex"
      : vatCategory === "zero"
      ? "zero 0 0%"
      : "standard 16 16%";

    return (
      barcode.includes(query) ||
      name.includes(query) ||
      sku.includes(query) ||
      supplier.includes(query) ||
      vatLabel.includes(query)
    );
  });
}

function filterProductsTable() {
  const source =
    typeof posStore?.getProducts === "function"
      ? posStore.getProducts()
      : (typeof allProducts !== "undefined" ? allProducts : []);

  const filtered = getFilteredProducts(Array.isArray(source) ? source : []);

  if (typeof renderProductsTable === "function") {
    renderProductsTable(filtered);
  }
}
function clearProductSearch() {
  const input = document.getElementById("product-search-input");
  const select = document.getElementById("product-filter-select");
  if (input) {
    input.value = "";
    input.focus();
  }
  if (select) {
    select.value = "all";
  }
  filterProductsTable();
}

function renderProductsTable(productsArg) {
  const tbody = document.getElementById("product-table-body");
  if (!tbody) return;

  const baseList = Array.isArray(productsArg)
    ? productsArg
    : (typeof posStore?.getProducts === "function" ? posStore.getProducts() : []);

  const products = getFilteredProducts(baseList);

  if (!products.length) {
    tbody.innerHTML = `<tr><td colspan="10" style="padding:12px; color:#64748b; text-align:center;">No matching products found.</td></tr>`;
    return;
  }

  tbody.innerHTML = products.map(p => {
    const barcode = p.barcode || "-";
    const sku = p.sku ? `<span class="mono">${p.sku}</span>` : "-";
    const supplier = p.supplier || "-";

    const vatCategory = typeof normalizeVatCategory === "function"
      ? normalizeVatCategory(p.vat_category ?? p.tax_category, p.tax_rate).vat_category
      : String(p.vat_category || "standard").toLowerCase();

    const vatBadge = vatCategory === "exempt"
      ? `<span style="padding:2px 6px; border-radius:4px; font-size:11px; font-weight:700; background:#f1f5f9; color:#475569;">EX</span>`
      : vatCategory === "zero"
      ? `<span style="padding:2px 6px; border-radius:4px; font-size:11px; font-weight:700; background:#e0f2fe; color:#0369a1;">0%</span>`
      : `<span style="padding:2px 6px; border-radius:4px; font-size:11px; font-weight:700; background:#fef3c7; color:#92400e;">16%</span>`;

    const cost = getProductCost(p).toFixed(2);
    const retailNum = getProductPrice(p);
    const price = retailNum.toFixed(2);
    const wholesaleNum = Number(p.wholesale_price ?? p.wholesale ?? retailNum);
    const wholesale = (Number.isFinite(wholesaleNum) ? wholesaleNum : retailNum).toFixed(2);
    const stock = getProductStock(p);
    const safeId = JSON.stringify(String(p.id));

    return `
      <tr>
        <td class="mono">${barcode}</td>
        <td style="font-weight:600;">${p.name || ""}</td>
        <td>${sku}</td>
        <td>${supplier}</td>
        <td>${vatBadge}</td>
        <td>KES ${cost}</td>
        <td>KES ${price}</td>
        <td>KES ${wholesale}</td>
        <td>${stock}</td>
        <td style="white-space:nowrap;">
          <button type="button" onclick='editProduct(${safeId})' style="background:none; border:none; color:#2563eb; cursor:pointer; text-decoration:underline; margin-right:8px;">Edit</button>
          <button type="button" onclick='deleteProduct(${safeId})' style="background:none; border:none; color:#dc2626; cursor:pointer; text-decoration:underline;">Delete</button>
        </td>
      </tr>
    `;
  }).join("");
}

let editingProductId = null;

function normalizeVatCategory(rawCategory, rawRate) {
  const cat = String(rawCategory ?? "").trim().toLowerCase();
  if (cat === "exempt" || cat === "ex" || String(rawRate).toUpperCase() === "EX") {
    return { vat_category: "exempt", tax_rate: 0 };
  }
  if (cat === "zero" || cat === "0" || cat === "zero-rated" || cat === "zero_rated") {
    return { vat_category: "zero", tax_rate: 0 };
  }
  if (cat === "standard" || cat === "16" || cat === "16%" || Number(rawRate) === 16) {
    return { vat_category: "standard", tax_rate: 16 };
  }
  const numRate = Number(rawRate);
  if (Number.isFinite(numRate) && numRate === 0 && rawRate !== undefined && rawRate !== "") {
    return { vat_category: "zero", tax_rate: 0 };
  }
  return { vat_category: "standard", tax_rate: 16 };
}

function saveProducts(event) {
  if (event && typeof event.preventDefault === "function") {
    event.preventDefault();
  }

  const barcode = String(document.getElementById("prod-barcode")?.value || "").trim();
  const sku = String(document.getElementById("prod-sku")?.value || "").trim();
  const name = String(document.getElementById("prod-name")?.value || "").trim();
  const supplier = String(document.getElementById("prod-supplier")?.value || "").trim();

  const rawVatSelect = String(document.getElementById("prod-vat-category")?.value ?? "standard")
    .trim()
    .toLowerCase();

  const vat_category =
    rawVatSelect === "exempt" || rawVatSelect === "ex"
      ? "exempt"
      : rawVatSelect === "zero" || rawVatSelect === "0" || rawVatSelect === "0%"
      ? "zero"
      : "standard";
  const tax_rate = vat_category === "standard" ? 16 : 0;

  const rawCost = document.getElementById("prod-cost")?.value ?? "";
  const rawPrice = document.getElementById("prod-price")?.value ?? "";
  const rawWholesale = document.getElementById("prod-wholesale-price")?.value ?? "";
  const rawStock = document.getElementById("prod-stock")?.value ?? "";

  if (!name) {
    alert("Please enter a product name.");
    return;
  }

  const products = [...posStore.getProducts()];
  const idx = products.findIndex(
    p =>
      (editingProductId !== null && String(p.id) === String(editingProductId)) ||
      (barcode && String(p.barcode || "").trim() === barcode)
  );

  const existing = idx >= 0 ? products[idx] : null;
  const prevCost = existing ? getProductCost(existing) : 0;
  const prevPrice = existing ? getProductPrice(existing) : 0;
  const prevWholesale = existing
    ? Number(existing.wholesale_price ?? existing.wholesale ?? prevPrice)
    : 0;
  const prevStock = existing ? getProductStock(existing) : 0;

  const parseNum = (raw, fallback) => {
    if (String(raw).trim() === "") return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? n : fallback;
  };

  const safeCost = parseNum(rawCost, prevCost);
  const safePrice = parseNum(rawPrice, prevPrice);
  const safeWholesale = String(rawWholesale).trim() === ""
    ? (existing ? prevWholesale : safePrice)
    : parseNum(rawWholesale, safePrice);
  const safeStock = parseNum(rawStock, prevStock);

  const nextId = existing
    ? existing.id
    : products.length
    ? Math.max(...products.map(p => Number(p.id) || 0)) + 1
    : 1;

  const updated = {
    ...(existing || {}),
    id: nextId,
    barcode: barcode || existing?.barcode || "",
    sku: sku || existing?.sku || "",
    name,
    supplier: supplier || existing?.supplier || "",
    vat_category,
    vat: vat_category,
    tax_rate,
    vat_rate: tax_rate,
    cost: safeCost,
    cost_price: safeCost,
    price: safePrice,
    selling_price: safePrice,
    wholesale_price: safeWholesale,
    stock: safeStock,
    stock_quantity: safeStock,
    quantity: safeStock,
    updated_at: new Date().toISOString()
  };

  if (idx >= 0) {
    products[idx] = updated;
  } else {
    products.push(updated);
  }

  console.log("[SkylarkPOS] Saving product:", {
    id: updated.id,
    barcode: updated.barcode,
    name: updated.name,
    vat_category: updated.vat_category,
    tax_rate: updated.tax_rate
  });

  posStore.saveProducts(products);
  if (typeof allProducts !== "undefined") allProducts = products;
  editingProductId = null;

  renderProductsTable(products);
  renderProductGrid(products);
  if (typeof renderNewSaleProducts === "function") renderNewSaleProducts();
  if (typeof renderPosProducts === "function") renderPosProducts();
}

function escapeCsvCell(val) {
  const str = String(val ?? "");
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function exportProductsCSV() {
  const products = typeof posStore?.getProducts === "function" ? posStore.getProducts() : [];
  const headers = ["Barcode", "Name", "SKU", "Supplier", "VAT", "Cost", "Price", "Wholesale", "Stock"];
  const rows = products.map(p => {
    const vat = normalizeVatCategory(p.vat_category ?? p.tax_category, p.tax_rate).vat_category;
    const retailPrice = Number(p.price ?? p.selling_price ?? p.unit_price ?? 0);
    const wholesalePrice = Number(p.wholesale_price ?? p.wholesale ?? retailPrice);
    return [
      escapeCsvCell(p.barcode || ""),
      escapeCsvCell(p.name || ""),
      escapeCsvCell(p.sku || ""),
      escapeCsvCell(p.supplier || ""),
      escapeCsvCell(vat),
      escapeCsvCell(Number(p.cost ?? p.cost_price ?? p.buying_price ?? 0)),
      escapeCsvCell(retailPrice),
      escapeCsvCell(wholesalePrice),
      escapeCsvCell(Number(p.stock ?? p.stock_quantity ?? p.quantity ?? 0))
    ].join(",");
  });

  const csvContent = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `skylark_products_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function triggerImportProductsCSV() {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can import products.");
    return;
  }
  const input = document.getElementById("import-products-csv-input");
  if (!input) return;
  input.value = "";
  input.click();
}

function parseCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function importProductsCSV(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    const lines = String(e.target?.result || "")
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      alert("CSV file appears empty or missing data rows.");
      return;
    }

    const firstRow = parseCSVLine(lines[0]).map(h => h.toLowerCase());
    const hasHeader = firstRow.includes("barcode") || firstRow.includes("name") || firstRow.includes("sku");
    const dataLines = hasHeader ? lines.slice(1) : lines;

    // Detect whether the CSV includes VAT and Wholesale columns (9-col) or legacy 7-col format
    const hasVatCol = hasHeader && firstRow.includes("vat");
    const hasWholesaleCol = hasHeader && firstRow.includes("wholesale");

    const existing = typeof posStore?.getProducts === "function" ? posStore.getProducts() : [];
    let nextId = existing.length ? Math.max(...existing.map(p => Number(p.id) || 0)) + 1 : 1;
    let added = 0;

    dataLines.forEach(line => {
      const cols = parseCSVLine(line);
      const barcode = cols[0] || "";
      const name = cols[1] || "";
      if (!name) return;

      const sku = cols[2] || "";
      const supplier = cols[3] || "";

      let vatRaw = "standard";
      let cost = 0;
      let price = 0;
      let wholesale = 0;
      let stock = 0;

      if (hasVatCol || cols.length >= 9) {
        vatRaw = cols[4] || "standard";
        cost = Number(cols[5]) || 0;
        price = Number(cols[6]) || 0;
        wholesale = hasWholesaleCol || cols.length >= 9 ? (Number(cols[7]) || price) : price;
        stock = Number(cols[cols.length >= 9 ? 8 : 7]) || 0;
      } else {
        cost = Number(cols[4]) || 0;
        price = Number(cols[5]) || 0;
        wholesale = price;
        stock = Number(cols[6]) || 0;
      }

      const { vat_category, tax_rate } = normalizeVatCategory(vatRaw);

      existing.push({
        id: nextId++,
        barcode,
        name,
        sku,
        supplier,
        vat_category,
        tax_rate,
        cost,
        cost_price: cost,
        buying_price: cost,
        price,
        selling_price: price,
        unit_price: price,
        wholesale_price: wholesale,
        stock,
        stock_quantity: stock,
        quantity: stock,
        qty: stock,
        updated_at: new Date().toISOString()
      });
      added++;
    });

    posStore.saveProducts(existing);
    if (typeof allProducts !== "undefined") allProducts = existing;
    renderProductsTable(existing);
    alert(`Imported ${added} product(s) from CSV.`);
  };

  reader.readAsText(file);
}

function populateProductFormFields(product) {
  const barcodeEl = document.getElementById("prod-barcode");
  const skuEl = document.getElementById("prod-sku");
  const nameEl = document.getElementById("prod-name");
  const supplierEl = document.getElementById("prod-supplier");
  const vatEl = document.getElementById("prod-vat-category");
  const costEl = document.getElementById("prod-cost");
  const priceEl = document.getElementById("prod-price");
  const wholesaleEl = document.getElementById("prod-wholesale-price");
  const stockEl = document.getElementById("prod-stock");

  if (barcodeEl) barcodeEl.value = product.barcode || "";
  if (skuEl) skuEl.value = product.sku || "";
  if (nameEl) nameEl.value = product.name || "";
  if (supplierEl) supplierEl.value = product.supplier || "";
  if (vatEl) {
    vatEl.value = normalizeVatCategory(
      product.vat_category ?? product.tax_category,
      product.tax_rate
    ).vat_category;
  }
  if (costEl) costEl.value = Number(product.cost_price ?? product.cost ?? 0);
  if (priceEl) priceEl.value = Number(product.selling_price ?? product.price ?? 0);
  if (wholesaleEl) {
    wholesaleEl.value = Number(
      product.wholesale_price ?? product.selling_price ?? product.price ?? 0
    );
  }
  if (stockEl) stockEl.value = Number(product.stock_quantity ?? product.stock ?? 0);
}

function editProduct(id) {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can edit products.");
    return;
  }

  const sourceList = (typeof allProducts !== "undefined" && allProducts?.length)
    ? allProducts
    : (posStore.getProducts() || []);
  const product = sourceList.find(p => String(p.id) === String(id));
  if (!product) return;

  editingProductId = product.id;
  populateProductFormFields(product);
  document.getElementById("prod-price")?.focus();
}

function setupProductBarcodeJump() {
  const barcodeInput = document.getElementById("prod-barcode");
  const nameInput = document.getElementById("prod-name");
  if (!barcodeInput || !nameInput) return;

  barcodeInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const code = barcodeInput.value.trim();
      if (!code) return;

      if (!allProducts || allProducts.length === 0) {
        allProducts = posStore.getProducts();
      }

      const existing = allProducts.find(p => String(p.barcode).trim() === code);
      if (existing) {
        editingProductId = existing.id;
        populateProductFormFields(existing);
        document.getElementById("prod-stock")?.focus();
      } else {
        editingProductId = null;
        nameInput.focus();
      }
    }
  });
}

function populateProductSupplierDropdown(selectedSupplier = "") {
  const select = document.getElementById("prod-supplier");
  if (!select) return;

  const suppliers = typeof posStore?.getSuppliers === "function" ? posStore.getSuppliers() : [];
  const currentVal = selectedSupplier !== undefined && selectedSupplier !== null
    ? String(selectedSupplier)
    : String(select.value || "");

  const options = [`<option value="">-- No Supplier --</option>`];
  suppliers.forEach(s => {
    const name = String(s.name || "").trim();
    if (!name) return;
    const escaped = name.replace(/"/g, "&quot;");
    options.push(`<option value="${escaped}">${name}</option>`);
  });

  select.innerHTML = options.join("");
  select.value = currentVal;
}

async function saveProducts(e) {
  if (e && typeof e.preventDefault === "function") {
    e.preventDefault();
  }
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can add or update products.");
    return;
  }

  const barcode = document.getElementById("prod-barcode")?.value.trim() || "";
  const sku = document.getElementById("prod-sku")?.value.trim() || "";
  const name = document.getElementById("prod-name")?.value.trim() || "";
  const supplier = document.getElementById("prod-supplier")?.value.trim() || "";

  const rawVat = String(document.getElementById("prod-vat-category")?.value ?? "standard")
    .trim()
    .toLowerCase();
  const vat_category =
    rawVat === "exempt" || rawVat === "ex"
      ? "exempt"
      : rawVat === "zero" || rawVat === "0" || rawVat === "0%"
      ? "zero"
      : "standard";
  const tax_rate = vat_category === "standard" ? 16 : 0;

  const cost = Number(document.getElementById("prod-cost")?.value ?? 0);
  const price = Number(document.getElementById("prod-price")?.value ?? 0);
  const rawWholesale = document.getElementById("prod-wholesale-price")?.value ?? "";
  const stock = Number(document.getElementById("prod-stock")?.value ?? 0);

  if (!name) {
    alert("Please enter a product name.");
    return;
  }

  const safeCost = Number.isFinite(cost) ? cost : 0;
  const safePrice = Number.isFinite(price) ? price : 0;
  const parsedWholesale = Number(rawWholesale);
  const safeWholesale =
    String(rawWholesale).trim() !== "" && Number.isFinite(parsedWholesale)
      ? parsedWholesale
      : safePrice;
  const safeStock = Number.isFinite(stock) ? stock : 0;

  const list = [...posStore.getProducts()];
  const existingIndex = list.findIndex(
    p =>
      (typeof editingProductId !== "undefined" &&
        editingProductId !== null &&
        String(p.id) === String(editingProductId)) ||
      (barcode !== "" && String(p.barcode || "").trim() === barcode)
  );

  if (existingIndex !== -1) {
    const existing = list[existingIndex];
    list[existingIndex] = {
      ...existing,
      barcode,
      name,
      sku,
      supplier,
      vat_category,
      tax_rate,
      cost: safeCost,
      cost_price: safeCost,
      price: safePrice,
      selling_price: safePrice,
      wholesale_price: String(rawWholesale).trim() !== "" ? safeWholesale : (existing.wholesale_price ?? safeWholesale),
      stock: safeStock,
      stock_quantity: safeStock,
      quantity: safeStock,
      updated_at: new Date().toISOString()
    };
  } else {
    const nextId = list.length ? Math.max(...list.map(x => Number(x.id) || 0)) + 1 : 1;
    list.push({
      id: nextId,
      barcode,
      name,
      sku,
      supplier,
      vat_category,
      tax_rate,
      cost: safeCost,
      cost_price: safeCost,
      price: safePrice,
      selling_price: safePrice,
      wholesale_price: safeWholesale,
      stock: safeStock,
      stock_quantity: safeStock,
      quantity: safeStock,
      updated_at: new Date().toISOString()
    });
  }

  posStore.saveProducts(list);
  if (typeof editingProductId !== "undefined") editingProductId = null;
  document.getElementById("product-form")?.reset();
  if (typeof loadProducts === "function") await loadProducts();
  document.getElementById("prod-barcode")?.focus();
}

async function deleteProduct(id) {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can delete products.");
    return;
  }

  if (confirm("Delete this product?")) {
    const list = posStore.getProducts().filter(p => String(p.id) !== String(id));
    posStore.saveProducts(list);
    if (typeof loadProducts === "function") await loadProducts();
  }
}
// ==================== PURCHASES ====================
async function openPurchaseModal() {
  if (typeof isAdmin === "function" && !isAdmin()) {
    alert("Admin access required to record purchases.");
    return;
  }

  const productSelect = document.getElementById("purchase-product");
  const supplierSelect = document.getElementById("purchase-supplier");

  let productList = [];
  let supplierList = [];

  if (typeof posStore?.getProducts === "function") {
    const res = await posStore.getProducts();
    productList = Array.isArray(res) ? res : (res?.products || res?.data || []);
  } else if (Array.isArray(window.products)) {
    productList = window.products;
  }

  if (typeof posStore?.getSuppliers === "function") {
    const res = await posStore.getSuppliers();
    supplierList = Array.isArray(res) ? res : (res?.suppliers || res?.data || []);
  } else if (Array.isArray(window.suppliers)) {
    supplierList = window.suppliers;
  }

  productSelect.innerHTML = productList.length
    ? productList
        .map(p => {
          const cost = p.cost_price ?? p.cost ?? 0;
          const stock = p.stock_quantity ?? p.stock ?? 0;
          return `<option value="${p.id}" data-cost="${cost}">${p.name} (Stock: ${stock})</option>`;
        })
        .join("")
    : `<option value="">No products found</option>`;

  supplierSelect.innerHTML =
    `<option value="">-- Select Supplier --</option>` +
    supplierList
      .map(s => `<option value="${s.id}">${s.name}</option>`)
      .join("");

  const firstProduct = productList[0];
  document.getElementById("purchase-unit-cost").value =
    firstProduct?.cost_price ?? firstProduct?.cost ?? 0;
  document.getElementById("purchase-qty").value = 1;

  productSelect.onchange = () => {
    const selected = productSelect.options[productSelect.selectedIndex];
    document.getElementById("purchase-unit-cost").value = selected?.dataset.cost ?? 0;
  };

  const modal = document.getElementById("purchase-modal");
  modal.classList.remove("hidden");
  modal.style.display = "flex";
}

function closePurchaseModal() {
  document.getElementById("purchase-modal").classList.add("hidden");
}

async function savePurchase() {
  const productId = document.getElementById("purchase-product").value;
  const supplierSelect = document.getElementById("purchase-supplier");
  const supplierId = supplierSelect.value;
  const supplierName = supplierSelect.selectedOptions[0]?.textContent?.trim() || "";
  const qty = Number(document.getElementById("purchase-qty").value);
  const unitCost = Number(document.getElementById("purchase-unit-cost").value);
  const ref = document.getElementById("purchase-ref").value.trim();

  if (!productId || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(unitCost) || unitCost < 0) {
    alert("Select a product and enter a valid quantity and unit cost.");
    return;
  }

  let productList = [];
  if (typeof posStore?.getProducts === "function") {
    const res = await posStore.getProducts();
    productList = Array.isArray(res) ? res : (res?.products || res?.data || []);
  }

  const product = productList.find(p => String(p.id) === String(productId));
  if (!product) {
    alert("Product not found.");
    return;
  }

  const totalCost = Number((qty * unitCost).toFixed(2));
  const currentStock = Number(product.stock_quantity ?? product.stock ?? 0);

  product.stock_quantity = currentStock + qty;
  if ("stock" in product) product.stock = currentStock + qty;
  product.cost_price = unitCost;
  if ("cost" in product) product.cost = unitCost;
  if (supplierName && supplierName !== "-- Select Supplier --") {
    product.supplier = supplierName;
    product.supplier_id = supplierId || product.supplier_id || null;
  }

  const expenseRecord = {
    id: "exp_" + Date.now(),
    date: new Date().toISOString().slice(0, 10),
    category: "Stock Purchase",
    note: [
      product.name,
      `x${qty}`,
      supplierName && supplierName !== "-- Select Supplier --" ? `from ${supplierName}` : "",
      ref ? `Ref: ${ref}` : ""
    ].filter(Boolean).join(" - "),
    amount: totalCost,
    supplier_id: supplierId || null,
    product_id: product.id,
    quantity: qty,
    unit_cost: unitCost,
    reference: ref
  };

  if (typeof posStore?.saveProducts === "function") {
    await posStore.saveProducts(productList);
  }

  if (typeof posStore?.saveExpenses === "function") {
    let expenseList = [];
    if (typeof posStore?.getExpenses === "function") {
      const expRes = await posStore.getExpenses();
      expenseList = Array.isArray(expRes) ? expRes : (expRes?.expenses || expRes?.data || []);
    }
    expenseList.unshift(expenseRecord);
    await posStore.saveExpenses(expenseList);
  }

  if (typeof renderProducts === "function") renderProducts();
  if (typeof renderExpenses === "function") renderExpenses();

  closePurchaseModal();
}
// ==================== CUSTOMER RECORDS ====================
function saveCustomer(e) {
  e.preventDefault();
  if (!currentUser) return;

  const idRaw = document.getElementById("cust-id").value;
  const name = document.getElementById("cust-name").value.trim();
  const phone = document.getElementById("cust-phone").value.trim();
  const kra_pin = document.getElementById("cust-pin").value.trim();
  const address = document.getElementById("cust-address").value.trim();
  const note = document.getElementById("cust-note").value.trim();

  if (!name || !phone) {
    alert("Customer name and phone number are required.");
    return;
  }

  const list = posStore.getCustomers();
  const editingId = idRaw ? Number(idRaw) : null;

  if (editingId) {
    const idx = list.findIndex(c => c.id === editingId);
    if (idx !== -1) {
      list[idx] = { ...list[idx], name, phone, kra_pin, address, note };
    }
  } else {
    const nextId = list.length ? Math.max(...list.map(x => x.id)) + 1 : 1;
    list.push({
      id: nextId,
      name,
      phone,
      kra_pin,
      address,
      note,
      created_at: new Date().toISOString()
    });
  }

  posStore.saveCustomers(list);
  document.getElementById("cust-id").value = "";
  document.getElementById("customer-form").reset();
  renderCustomersTable();
  populateCheckoutCustomers();
}

function editCustomer(id) {
  const c = posStore.getCustomers().find(item => item.id === id);
  if (!c) return;

  document.getElementById("cust-id").value = c.id;
  document.getElementById("cust-name").value = c.name;
  document.getElementById("cust-phone").value = c.phone;
  document.getElementById("cust-pin").value = c.kra_pin || "";
  document.getElementById("cust-address").value = c.address || "";
  document.getElementById("cust-note").value = c.note || "";
  document.getElementById("cust-name").focus();
}

function deleteCustomer(id) {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can delete customer records.");
    return;
  }
  if (!confirm("Delete this customer?")) return;
  const updated = posStore.getCustomers().filter(c => c.id !== id);
  posStore.saveCustomers(updated);
  renderCustomersTable();
  populateCheckoutCustomers();
}

function renderCustomersTable() {
  const tbody = document.getElementById("customer-table-body");
  if (!tbody) return;

  const query = (document.getElementById("customer-search")?.value || "").trim().toLowerCase();
  const list = [...posStore.getCustomers()]
    .filter(c => c.name.toLowerCase().includes(query) || String(c.phone).toLowerCase().includes(query))
    .reverse();

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="padding:12px; color:#64748b; text-align:center;">No customers found.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(c => `
    <tr style="border-bottom:1px solid #f1f5f9;">
      <td style="padding:8px; font-weight:600;">${c.name}</td>
      <td style="padding:8px;" class="mono">${c.phone}</td>
      <td style="padding:8px;" class="mono">${c.kra_pin || "-"}</td>
      <td style="padding:8px; color:#475569;">${[c.address, c.note].filter(Boolean).join(" · ") || "-"}</td>
      <td style="padding:8px; white-space:nowrap;">
        <button type="button" onclick="editCustomer(${c.id})" style="background:none; border:none; color:#2563eb; cursor:pointer; text-decoration:underline; margin-right:8px;">Edit</button>
        <button type="button" onclick="deleteCustomer(${c.id})" style="background:none; border:none; color:#dc2626; cursor:pointer; text-decoration:underline;">Delete</button>
      </td>
    </tr>
  `).join("");
}

function populateCheckoutCustomers() {
  const select = document.getElementById("checkout-customer");
  if (!select) return;

  const currentVal = select.value;
  const customers = posStore.getCustomers();
  select.innerHTML = `<option value="">Walk-in Customer</option>` +
    customers.map(c => `<option value="${c.id}">${c.name} (${c.phone})</option>`).join("");
  select.value = currentVal;
}
// ==================== BARCODE SCANNER & SEARCH ====================
function setupSearchListener() {
  const searchInput = document.getElementById("pos-search");
  if (!searchInput) return;

  searchInput.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = allProducts.filter(p =>
      p.name.toLowerCase().includes(query) || String(p.barcode).toLowerCase().includes(query)
    );
    renderProductGrid(filtered);
  });

  searchInput.addEventListener("keydown", async (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();

      const code = searchInput.value.trim();
      if (!code) return;

      if (!allProducts || allProducts.length === 0) {
        allProducts = posStore.getProducts();
      }

      const exactMatch = allProducts.find(p => String(p.barcode).trim() === code);
      const filteredMatches = allProducts.filter(p =>
        p.name.toLowerCase().includes(code.toLowerCase()) ||
        String(p.barcode).toLowerCase().includes(code.toLowerCase())
      );

      const target = exactMatch || (filteredMatches.length === 1 ? filteredMatches[0] : null);

      if (target) {
        addToCart(target.id);
        searchInput.value = "";
        renderProductGrid(allProducts);
        searchInput.focus();
      } else {
        alert(`No product found matching "${code}".`);
      }
    }
  });
}

// ==================== CART & CHECKOUT ====================
let lastAddedProductId = null;
let lastAddedTimer = null;

function notifyItemAdded(productName, qty, unitPrice) {
  const banner = document.getElementById("last-added-banner");
  if (!banner) return;

  banner.textContent = `Added: ${productName} (x${qty}) — KES ${(qty * unitPrice).toFixed(2)}`;
  banner.style.display = "block";

  if (lastAddedTimer) clearTimeout(lastAddedTimer);
  lastAddedTimer = setTimeout(() => {
    banner.style.display = "none";
  }, 2500);
}
function recalcCartItem(item) {
  const basePrice = Number(item.unit_price || 0);
  const discPerUnit = Math.max(0, Math.min(basePrice, Number(item.discount_per_unit || 0)));
  const netPrice = Number(Math.max(0, basePrice - discPerUnit).toFixed(2));
  const qty = Math.max(1, Number(item.quantity || 1));
  const subtotal = Number((netPrice * qty).toFixed(2));

  const vatInfo = typeof getVatInfo === "function"
    ? getVatInfo(item)
    : { code: "standard", label: "16%", rate: 0.16 };

  const lineVat = Number((subtotal * Number(vatInfo.rate || 0)).toFixed(2));
  const lineTotal = Number((subtotal + lineVat).toFixed(2));

  item.quantity = qty;
  item.discount_per_unit = discPerUnit;
  item.net_unit_price = netPrice;
  item.subtotal = subtotal;
  item.vat_category = vatInfo.code;
  item.tax_rate = vatInfo.code === "standard" ? 16 : 0;
  item.line_vat = lineVat;
  item.line_total = lineTotal;
}

function applyItemDiscount(productId) {
  const item = cart.find(i => String(i.product_id ?? i.id) === String(productId));
  if (!item) return;

  const currentDisc = Number(item.discount_per_unit || 0);
  const input = prompt(
    `KES discount per unit for "${item.name}" (Original price: KES ${Number(item.unit_price || 0).toFixed(2)}):`,
    currentDisc > 0 ? String(currentDisc) : "0"
  );

  if (input === null) return;
  const disc = parseFloat(input);

  if (Number.isNaN(disc) || disc < 0) {
    alert("Please enter a valid KES discount (0 or more).");
    return;
  }

  if (disc > Number(item.unit_price || 0)) {
    alert("Discount per unit cannot be higher than the selling price.");
    return;
  }

  item.discount_per_unit = Number(disc.toFixed(2));
  recalcCartItem(item);
  renderCart();
}

function normalizeVatMeta(source) {
  const rawCat = String(source?.vat_category ?? source?.tax_category ?? source?.vat ?? "")
    .trim()
    .toLowerCase();
  if (rawCat === "exempt" || rawCat === "ex") {
    return { vat_category: "exempt", tax_rate: 0 };
  }
  if (rawCat === "zero" || rawCat === "0" || rawCat === "0%") {
    return { vat_category: "zero", tax_rate: 0 };
  }
  if (rawCat === "standard" || rawCat === "16" || rawCat === "16%") {
    return { vat_category: "standard", tax_rate: 16 };
  }
  const numRate = Number(source?.tax_rate ?? source?.vat_rate);
  if (Number.isFinite(numRate) && numRate === 0) {
    return { vat_category: "zero", tax_rate: 0 };
  }
  return { vat_category: "standard", tax_rate: 16 };
}

function findProductById(productId) {
  const fromMemory = Array.isArray(allProducts)
    ? allProducts.find(p => String(p.id) === String(productId))
    : null;
  if (fromMemory) return fromMemory;

  const storeProducts = typeof posStore?.getProducts === "function" ? (posStore.getProducts() || []) : [];
  return storeProducts.find(p => String(p.id) === String(productId)) || null;
}

function addToCart(productId) {
  const product = findProductById(productId);
  if (!product) return;

  const stockQty = typeof getProductStock === "function"
    ? getProductStock(product)
    : Number(product.stock_quantity ?? product.stock ?? 0);

  if (stockQty <= 0) {
    alert(`${product.name} is out of stock!`);
    return;
  }

  const { vat_category, tax_rate } = normalizeVatMeta(product);
  const unitPrice = Number(product.selling_price ?? product.price ?? 0) || 0;
  const costPrice = Number(product.cost_price ?? product.cost ?? 0) || 0;
  const wholesalePrice = Number(product.wholesale_price ?? product.wholesale ?? unitPrice) || unitPrice;

  const existingItem = cart.find(item => String(item.product_id ?? item.id) === String(productId));
  if (existingItem) {
    if (existingItem.quantity + 1 > stockQty) {
      alert("Not enough stock available.");
      return;
    }
    existingItem.barcode = product.barcode || existingItem.barcode || "";
    existingItem.vat_category = vat_category;
    existingItem.tax_rate = tax_rate;
    existingItem.wholesale_price = wholesalePrice;
    existingItem.quantity += 1;
    if (typeof recalcCartItem === "function") recalcCartItem(existingItem);
  } else {
    const newItem = {
      id: product.id,
      product_id: product.id,
      barcode: product.barcode || "",
      name: product.name,
      vat_category,
      tax_rate,
      cost_price: costPrice,
      unit_price: unitPrice,
      wholesale_price: wholesalePrice,
      discount_per_unit: 0,
      net_unit_price: unitPrice,
      quantity: 1,
      subtotal: unitPrice
    };
    if (typeof recalcCartItem === "function") recalcCartItem(newItem);
    cart.push(newItem);
  }

  lastAddedProductId = productId;
  const addedItem = cart.find(item => String(item.product_id ?? item.id) === String(productId));
  if (addedItem && typeof notifyItemAdded === "function") {
    notifyItemAdded(
      addedItem.name,
      addedItem.quantity ?? addedItem.qty ?? 1,
      Number(addedItem.net_unit_price ?? addedItem.unit_price ?? addedItem.price ?? 0)
    );
  }
  renderCart();
}

function updateQty(productId, delta) {
  const index = cart.findIndex(item => String(item.product_id ?? item.id) === String(productId));
  if (index === -1) return;

  const product = findProductById(productId);
  const stockQty = product
    ? (typeof getProductStock === "function"
        ? getProductStock(product)
        : Number(product.stock_quantity ?? product.stock ?? Infinity))
    : Infinity;

  const newQty = Number(cart[index].quantity || 0) + Number(delta || 0);

  if (newQty <= 0) {
    cart.splice(index, 1);
  } else if (newQty <= stockQty) {
    if (product) {
      const { vat_category, tax_rate } = normalizeVatMeta(product);
      cart[index].vat_category = vat_category;
      cart[index].tax_rate = tax_rate;
    }
    cart[index].quantity = newQty;
    if (typeof recalcCartItem === "function") recalcCartItem(cart[index]);
  }
  renderCart();
}
function clearCart() {
  cart = [];
  const tenderedEl = document.getElementById("cash-tendered");
  const refEl = document.getElementById("transaction-ref");
  if (tenderedEl) tenderedEl.value = "";
  if (refEl) refEl.value = "";
  renderCart();
}

function getCartMaxStock(itemId) {
  const products = typeof posStore?.getProducts === "function"
    ? (posStore.getProducts() || [])
    : (typeof allProducts !== "undefined" ? allProducts : []);
  const prod = products.find(p => String(p.id) === String(itemId));
  if (!prod) return Infinity;
  const stock = typeof getProductStock === "function"
    ? getProductStock(prod)
    : Number(prod.stock_quantity ?? prod.stock ?? prod.quantity ?? Infinity);
  return Number.isFinite(stock) ? stock : Infinity;
}

function setCartItemQty(itemId, rawValue) {
  const idx = cart.findIndex(item => String(item.product_id ?? item.id) === String(itemId));
  if (idx === -1) return;

  const item = cart[idx];
  const parsed = Math.floor(Number(rawValue));
  if (!Number.isFinite(parsed) || parsed <= 0) {
    removeCartItem(itemId);
    return;
  }

  const maxStock = getCartMaxStock(itemId);
  let nextQty = parsed;
  if (Number.isFinite(maxStock) && maxStock > 0 && parsed > maxStock) {
    nextQty = maxStock;
    alert(`Only ${maxStock} in stock for ${item.name}. Quantity adjusted.`);
  }

  const unitPrice = Number(item.unit_price || 0);
  const discPerUnit = Number(item.discount_per_unit || 0);
  const netPrice = Number(item.net_unit_price ?? Math.max(0, unitPrice - discPerUnit));

  item.quantity = nextQty;
  item.subtotal = Number((netPrice * nextQty).toFixed(2));

  renderCart();
}

function removeCartItem(itemId) {
  const idx = cart.findIndex(item => String(item.product_id ?? item.id) === String(itemId));
  if (idx === -1) return;

  cart.splice(idx, 1);
  if (typeof lastAddedProductId !== "undefined" && String(lastAddedProductId) === String(itemId)) {
    lastAddedProductId = null;
  }
  renderCart();
}

function renderCart() {
  const container = document.getElementById("cart-items");
  if (!container) return;

  if (cart.length === 0) {
    container.innerHTML = `<p style="color:#94a3b8; text-align:center; padding:20px 0; font-size:14px;">Cart is empty</p>`;
    document.getElementById("cart-total").textContent = "KES 0.00";
    calculateChange();
    return;
  }

  let grandTotal = 0;

  container.innerHTML = cart.map(item => {
    const unitPrice = Number(item.unit_price || 0);
    const discPerUnit = Number(item.discount_per_unit || 0);
    const netPrice = Number(item.net_unit_price ?? Math.max(0, unitPrice - discPerUnit));
    const qty = Number(item.quantity || 1);
    const lineNet = Number(item.subtotal ?? netPrice * qty);

    const vatInfo = typeof getVatInfo === "function" ? getVatInfo(item) : { code: "standard", label: "16%", rate: 0.16 };
    const lineVat = Number(item.line_vat ?? lineNet * vatInfo.rate);
    const lineGross = Number((lineNet + lineVat).toFixed(2));
    grandTotal += lineGross;

    const itemId = item.product_id ?? item.id;
    const safeId = JSON.stringify(String(itemId));
    const maxStock = getCartMaxStock(itemId);
    const isJustAdded = typeof lastAddedProductId !== "undefined" && lastAddedProductId !== null && String(itemId) === String(lastAddedProductId);
    const rowClass = isJustAdded ? "cart-row cart-item-row just-added" : "cart-row cart-item-row";

    return `
      <div class="${rowClass}" style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
        <div style="flex:1; min-width:0; padding-right:4px;">
          <div style="font-weight:600; line-height:1.25;">${item.name}</div>
          <div style="font-size:12px; color:#64748b;">
            ${discPerUnit > 0
              ? `<s>${unitPrice.toFixed(2)}</s> → <strong>${netPrice.toFixed(2)}</strong> (-${discPerUnit.toFixed(2)})`
              : `@ ${unitPrice.toFixed(2)}`}
            <span style="margin-left:4px; font-weight:600;">(${vatInfo.label})</span>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:4px; flex-shrink:0;">
          <button type="button" onclick='applyItemDiscount(${safeId})' class="qty-btn" style="width:auto; padding:0 8px; font-size:11px;">Disc</button>
          <button type="button" onclick='updateQty(${safeId}, -1)' class="qty-btn">-</button>
          <input
            type="number"
            min="1"
            ${Number.isFinite(maxStock) && maxStock > 0 ? `max="${maxStock}"` : ""}
            value="${qty}"
            aria-label="Quantity for ${item.name}"
            onchange='setCartItemQty(${safeId}, this.value)'
            onkeydown="if (event.key === 'Enter') { this.blur(); }"
            style="width:54px; height:28px; text-align:center; border:1px solid #cbd5e1; border-radius:6px; font-weight:700; font-size:13px; background:#fff; color:#0f172a;"
          />
          <button type="button" onclick='updateQty(${safeId}, 1)' class="qty-btn">+</button>
        </div>
        <div style="min-width:68px; text-align:right; font-weight:700;">
          ${lineGross.toFixed(2)}
        </div>
        <button
          type="button"
          title="Remove ${item.name}"
          aria-label="Remove ${item.name}"
          onclick='removeCartItem(${safeId})'
          style="width:26px; height:28px; border:1px solid #fecaca; border-radius:6px; background:#fef2f2; color:#dc2626; font-weight:800; cursor:pointer; flex-shrink:0;"
        >&times;</button>
      </div>
    `;
  }).join("");

  document.getElementById("cart-total").textContent = `KES ${grandTotal.toFixed(2)}`;
  calculateChange();

  const highlightedRow = document.querySelector(".cart-item-row.just-added");
  if (highlightedRow) {
    highlightedRow.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}
let mpesaPollTimer = null;

function togglePaymentFields() {
  const method = document.getElementById("payment-method")?.value || "cash";
  const cashField = document.getElementById("cash-field");
  const refField = document.getElementById("ref-field");
  const stkBox = document.getElementById("mpesa-stk-box");

  if (method === "cash") {
    cashField?.classList.remove("hidden");
    refField?.classList.add("hidden");
    stkBox?.classList.add("hidden");
  } else {
    cashField?.classList.add("hidden");
    refField?.classList.remove("hidden");
    if (method === "mpesa") {
      stkBox?.classList.remove("hidden");
    } else {
      stkBox?.classList.add("hidden");
    }
  }
}

function getCurrentCartTotal() {
  const totalText = document.getElementById("cart-total")?.textContent || "0";
  const numeric = Number(totalText.replace(/[^\d.]/g, ""));
  return Number.isFinite(numeric) ? numeric : 0;
}
let activeCheckoutRequestId = null;

function autoCompleteMpesaSale(autoMoveToReceipt = true) {
  const refInput = document.getElementById("transaction-ref");
  if (refInput && !refInput.value.trim()) {
    refInput.value = `STK-${activeCheckoutRequestId ? activeCheckoutRequestId.slice(-8) : "PAID"}`;
  }

  if (!autoMoveToReceipt) return;

  setTimeout(() => {
    if (typeof completeSale === "function") {
      completeSale();
      return;
    }
    const completeBtn = document.querySelector('button[onclick*="completeSale"]');
    if (completeBtn) completeBtn.click();
  }, 600);
}

async function initiateMpesaStk() {
  const phoneInput = document.getElementById("mpesa-phone");
  const statusEl = document.getElementById("mpesa-stk-status");
  const btn = document.getElementById("btn-send-stk");
  const refInput = document.getElementById("transaction-ref");

  const phone = phoneInput?.value.trim() || "";
  const amount = getCurrentCartTotal();

  if (amount <= 0) {
    alert("Add items to the cart before sending an M-Pesa prompt.");
    return;
  }
  if (!phone) {
    alert("Enter the customer's M-Pesa phone number.");
    phoneInput?.focus();
    return;
  }

  if (mpesaPollTimer) {
    clearInterval(mpesaPollTimer);
    mpesaPollTimer = null;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = "Sending...";
  }
  if (statusEl) {
    statusEl.style.color = "#15803d";
    statusEl.textContent = "Sending STK prompt to customer's phone...";
  }

  try {
    const res = await fetch("/api/mpesa-stk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, amount, accountRef: "SKYLARK" })
    });
    const data = await res.json();

    if (!res.ok || !data.ok) {
      throw new Error(data.error || "Failed to send M-Pesa prompt.");
    }

    activeCheckoutRequestId = data.checkoutRequestId;

    if (statusEl) {
      statusEl.textContent = "Prompt sent! Waiting for customer to enter M-Pesa PIN...";
    }

    const checkoutId = data.checkoutRequestId;
    let attempts = 0;

    mpesaPollTimer = setInterval(async () => {
      attempts++;
      if (attempts > 18) {
        clearInterval(mpesaPollTimer);
        mpesaPollTimer = null;
        if (statusEl) {
          statusEl.style.color = "#b45309";
          statusEl.textContent = "Timed out waiting for PIN. If customer paid, type the M-Pesa code below.";
        }
        return;
      }

      try {
        const pollRes = await fetch("/api/mpesa-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ checkoutRequestId: checkoutId })
        });
        const pollData = await pollRes.json();

        if (!pollRes.ok || !pollData.resultCode || pollData.resultCode === "PENDING") {
          return;
        }

        if (pollData.resultCode === "0") {
          clearInterval(mpesaPollTimer);
          mpesaPollTimer = null;

          const fbPayment =
            typeof memoryCache !== "undefined" && activeCheckoutRequestId
              ? memoryCache.mpesa_payments?.[activeCheckoutRequestId]
              : null;

          const receiptCode =
            fbPayment?.mpesaReceiptNumber ||
            `STK-${activeCheckoutRequestId ? activeCheckoutRequestId.slice(-8) : "PAID"}`;

          if (refInput) {
            refInput.value = receiptCode;
          }
          if (statusEl) {
            statusEl.style.color = "#166534";
            statusEl.innerHTML = `<strong>Confirmed!</strong> Ref: <strong>${receiptCode}</strong>. Completing sale...`;
          }

          autoCompleteMpesaSale(true);
          activeCheckoutRequestId = null;
        } else {
          clearInterval(mpesaPollTimer);
          mpesaPollTimer = null;
          if (statusEl) {
            statusEl.style.color = "#dc2626";
            statusEl.textContent = `M-Pesa Not Completed: ${pollData.resultDesc || "Cancelled or timed out"}`;
          }
        }
      } catch (_) {
        // Keep polling on transient network blips
      }
    }, 5000);
  } catch (err) {
    if (statusEl) {
      statusEl.style.color = "#dc2626";
      statusEl.textContent = err.message;
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Send Prompt";
    }
  }
}
function resetMpesaCheckoutFields() {
  if (mpesaPollTimer) {
    clearInterval(mpesaPollTimer);
    mpesaPollTimer = null;
  }
  activeCheckoutRequestId = null;

  const phoneInput = document.getElementById("mpesa-phone");
  const statusEl = document.getElementById("mpesa-stk-status");
  const refInput = document.getElementById("transaction-ref");
  const btn = document.getElementById("btn-send-stk");

  if (phoneInput) phoneInput.value = "";
  if (refInput) refInput.value = "";
  if (statusEl) {
    statusEl.textContent = "";
    statusEl.style.color = "#15803d";
  }
  if (btn) {
    btn.disabled = false;
    btn.textContent = "Send Prompt";
  }
}
const cashInput = document.getElementById("cash-tendered");
if (cashInput) {
  cashInput.addEventListener("input", calculateChange);
  cashInput.addEventListener("change", calculateChange);
}
function calculateChange() {
  const changeEl =
    document.getElementById("cash-change") ||
    document.getElementById("change-amount") ||
    document.querySelector("[data-cash-change]");
  const tenderedInput = document.getElementById("cash-tendered");

  if (!changeEl || !tenderedInput) return;

  const tendered = parseFloat(tenderedInput.value);
  if (!Array.isArray(cart) || cart.length === 0 || Number.isNaN(tendered)) {
    changeEl.textContent = "KES 0.00";
    return;
  }

  const total = cart.reduce((sum, item) => {
    const qty = Math.max(1, Number(item.quantity || 1));
    const unitPrice = Number(item.net_unit_price ?? item.unit_price ?? 0);
    const lineNet = Number((item.subtotal ?? unitPrice * qty).toFixed(2));
    const vatInfo = typeof getVatInfo === "function"
      ? getVatInfo(item)
      : { code: "standard", label: "16%", rate: 0.16 };
    const lineVat = Number((item.line_vat ?? lineNet * Number(vatInfo.rate || 0)).toFixed(2));
    const lineGross = Number((lineNet + lineVat).toFixed(2));
    return sum + lineGross;
  }, 0);

  const change = Math.max(0, Number((tendered - total).toFixed(2)));
  changeEl.textContent = `KES ${change.toFixed(2)}`;
}

  const change = Math.max(0, Number((tendered - total).toFixed(2)));
  changeEl.textContent = `KES ${change.toFixed(2)}`;
}

async function completeSale() {
  if (cart.length === 0) {
    alert("Add items to the cart first.");
    return;
  }

  let subtotalExVat = 0;
  let totalVat = 0;
  let total_amount = 0;

  const computedItems = cart.map(item => {
    const qty = Number(item.quantity || 1);
    const finalUnitPrice = Number(item.net_unit_price ?? item.unit_price ?? 0);
    const lineNet = Number((item.subtotal ?? finalUnitPrice * qty).toFixed(2));
    const vatInfo = typeof getVatInfo === "function"
      ? getVatInfo(item)
      : { code: "standard", label: "16%", rate: 0.16 };
    const lineVat = Number((lineNet * Number(vatInfo.rate || 0)).toFixed(2));
    const lineTotal = Number((lineNet + lineVat).toFixed(2));

    subtotalExVat += lineNet;
    totalVat += lineVat;
    total_amount += lineTotal;

    return {
      ...item,
      vat_category: vatInfo.code,
      tax_rate: vatInfo.code === "standard" ? 16 : 0,
      line_vat: lineVat,
      line_total: lineTotal
    };
  });

  subtotalExVat = Number(subtotalExVat.toFixed(2));
  totalVat = Number(totalVat.toFixed(2));
  total_amount = Number(total_amount.toFixed(2));

  const totalDiscount = Number(cart.reduce((sum, item) => {
    const discPerUnit = Number(item.discount_per_unit || 0);
    return sum + (discPerUnit * Number(item.quantity || 1));
  }, 0).toFixed(2));

  const payment_method = document.getElementById("payment-method").value;
  const transaction_ref = document.getElementById("transaction-ref").value.trim() || "CASH";
  const cashTendered = payment_method === "cash"
    ? (parseFloat(document.getElementById("cash-tendered")?.value) || total_amount)
    : 0;
  const cashChange = payment_method === "cash"
    ? Number(Math.max(0, cashTendered - total_amount).toFixed(2))
    : 0;
  const created_at = new Date().toISOString();

  const sales = posStore.getSales();
  const saleItems = posStore.getSaleItems();
  const products = posStore.getProducts();

  const saleId = sales.length ? Math.max(...sales.map(s => Number(s.id) || 0)) + 1 : 1;

  sales.push({
    id: saleId,
    user_id: currentUser ? currentUser.id : 1,
    cashier_name: currentUser ? currentUser.name : "Admin",
    subtotal_ex_vat: subtotalExVat,
    vat_amount: totalVat,
    total_amount,
    payment_method,
    transaction_ref,
    created_at
  });

  let nextItemId = saleItems.length ? Math.max(...saleItems.map(i => Number(i.id) || 0)) + 1 : 1;

  for (const item of computedItems) {
    const finalUnitPrice = Number(item.net_unit_price ?? item.unit_price ?? 0);
    saleItems.push({
      id: nextItemId++,
      sale_id: saleId,
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: finalUnitPrice,
      discount_per_unit: Number(item.discount_per_unit || 0),
      cost_price: item.cost_price,
      vat_category: item.vat_category,
      tax_rate: item.tax_rate,
      subtotal: Number(item.subtotal ?? finalUnitPrice * item.quantity),
      line_vat: item.line_vat,
      line_total: item.line_total
    });

    const prod = products.find(p => String(p.id) === String(item.product_id));
    if (prod) {
      const currentStock = Number(prod.stock_quantity ?? prod.stock ?? 0);
      const nextStock = Math.max(0, currentStock - Number(item.quantity || 0));
      prod.stock_quantity = nextStock;
      prod.stock = nextStock;
      prod.quantity = nextStock;
    }
  }

  posStore.saveSales(sales);
  posStore.saveSaleItems(saleItems);
  posStore.saveProducts(products);

  const cashierName = currentUser ? currentUser.name : "Admin";
  printReceipt(
    saleId,
    computedItems,
    total_amount,
    payment_method,
    transaction_ref,
    created_at,
    cashierName,
    cashTendered,
    cashChange,
    totalDiscount
  );
  clearCart();
  await loadProducts();
  document.getElementById("pos-search")?.focus();
}
function toggleCustomReportDeleteDates() {
  const period = document.getElementById("report-delete-period")?.value;
  const fromEl = document.getElementById("report-delete-from");
  const toEl = document.getElementById("report-delete-to");
  const showCustom = period === "custom";
  if (fromEl) fromEl.style.display = showCustom ? "inline-block" : "none";
  if (toEl) toEl.style.display = showCustom ? "inline-block" : "none";
}

function getReportDeleteBounds(period) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (period === "today") {
    return { start: startOfToday, end: endOfToday, label: "Today" };
  }

  if (period === "week") {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() - 6);
    return { start, end: endOfToday, label: "the last 7 days" };
  }

  if (period === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return { start, end: endOfToday, label: "this month" };
  }

  const fromVal = document.getElementById("report-delete-from")?.value;
  const toVal = document.getElementById("report-delete-to")?.value;
  if (!fromVal || !toVal) {
    alert("Please select both a Start Date and an End Date.");
    return null;
  }

  const [fy, fm, fd] = fromVal.split("-").map(Number);
  const [ty, tm, td] = toVal.split("-").map(Number);
  const start = new Date(fy, fm - 1, fd, 0, 0, 0, 0);
  const end = new Date(ty, tm - 1, td, 23, 59, 59, 999);

  if (start > end) {
    alert("Start Date cannot be after End Date.");
    return null;
  }

  return { start, end, label: `${fromVal} to ${toVal}` };
}

function deleteReportPeriod() {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can delete report records.");
    return;
  }

  const period = document.getElementById("report-delete-period")?.value || "today";
  const bounds = getReportDeleteBounds(period);
  if (!bounds) return;

  const sales = typeof posStore.getSales === "function" ? posStore.getSales() : [];
  const matchingSales = sales.filter(sale => {
    const d = new Date(sale.created_at || sale.date);
    if (Number.isNaN(d.getTime())) return false;
    return d >= bounds.start && d <= bounds.end;
  });

  if (matchingSales.length === 0) {
    alert(`No sales records found for ${bounds.label}.`);
    return;
  }

  const totalAmount = matchingSales.reduce(
  (sum, s) => sum + Math.max(0, Number(s.total_amount || 0) - Number(s.refunded_total || 0)),
  0
);
  const confirmed = confirm(
    `Delete ${matchingSales.length} sale record(s) totaling KES ${totalAmount.toFixed(2)} for ${bounds.label}?\n\n` +
    `Tip: Export a JSON backup first if you might need this period later.`
  );
  if (!confirmed) return;

  const remainingSales = sales.filter(sale => {
    const d = new Date(sale.created_at || sale.date);
    if (Number.isNaN(d.getTime())) return true;
    return d < bounds.start || d > bounds.end;
  });

  posStore.saveSales(remainingSales);

  if (typeof renderReports === "function") renderReports();
  if (typeof loadReports === "function") loadReports();
  alert(`Deleted ${matchingSales.length} record(s) for ${bounds.label}.`);
}

// ==================== EXPENSE TRACKING ====================
function setDefaultExpenseDate() {
  const dateEl = document.getElementById("exp-date");
  if (dateEl && !dateEl.value) {
    dateEl.value = new Date().toISOString().slice(0, 10);
  }
}

function saveExpense(e) {
  e.preventDefault();
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can record expenses.");
    return;
  }

  const idRaw = document.getElementById("expense-id").value;
  const category = document.getElementById("exp-category").value;
  const amount = parseFloat(document.getElementById("exp-amount").value);
  const note = document.getElementById("exp-note").value.trim();
  const date = document.getElementById("exp-date").value || new Date().toISOString().slice(0, 10);

  if (!note || Number.isNaN(amount) || amount <= 0) {
    alert("Enter a valid expense note and amount greater than 0.");
    return;
  }

  const list = posStore.getExpenses();
  const editingId = idRaw ? Number(idRaw) : null;

  if (editingId) {
    const idx = list.findIndex(item => item.id === editingId);
    if (idx !== -1) {
      list[idx] = { ...list[idx], category, amount, note, date };
    }
  } else {
    const nextId = list.length ? Math.max(...list.map(x => x.id)) + 1 : 1;
    list.push({
      id: nextId,
      category,
      amount,
      note,
      date,
      recorded_by: currentUser.name,
      created_at: new Date().toISOString()
    });
  }

  posStore.saveExpenses(list);
  document.getElementById("expense-id").value = "";
  document.getElementById("expense-form").reset();
  setDefaultExpenseDate();
  renderExpensesTable();
}

function editExpense(id) {
  if (!currentUser || currentUser.role !== "admin") return;
  const exp = posStore.getExpenses().find(item => item.id === id);
  if (!exp) return;

  document.getElementById("expense-id").value = exp.id;
  document.getElementById("exp-category").value = exp.category;
  document.getElementById("exp-amount").value = exp.amount;
  document.getElementById("exp-note").value = exp.note;
  document.getElementById("exp-date").value = exp.date;
}

function deleteExpense(id) {
  if (!currentUser || currentUser.role !== "admin") return;
  if (!confirm("Delete this expense record?")) return;
  const updated = posStore.getExpenses().filter(item => item.id !== id);
  posStore.saveExpenses(updated);
  renderExpensesTable();
}

function renderExpensesTable() {
  const tbody = document.getElementById("expense-table-body");
  const totalLabel = document.getElementById("expenses-total-label");
  if (!tbody) return;

  const list = [...posStore.getExpenses()].reverse();
  const total = list.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  if (totalLabel) totalLabel.textContent = `Total: KES ${total.toFixed(2)}`;

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="padding:12px; color:#64748b; text-align:center;">No expenses recorded yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(item => `
    <tr style="border-bottom:1px solid #f1f5f9;">
      <td style="padding:8px;">${item.date}</td>
      <td style="padding:8px;">${item.category}</td>
      <td style="padding:8px;">${item.note}</td>
      <td style="padding:8px; text-align:right; font-weight:700;">${Number(item.amount || 0).toFixed(2)}</td>
      <td style="padding:8px; white-space:nowrap;">
        <button type="button" onclick="editExpense(${item.id})" style="background:none; border:none; color:#2563eb; cursor:pointer; text-decoration:underline; margin-right:8px;">Edit</button>
        <button type="button" onclick="deleteExpense(${item.id})" style="background:none; border:none; color:#dc2626; cursor:pointer; text-decoration:underline;">Delete</button>
      </td>
    </tr>
  `).join("");
}

// ==================== INSURANCE COMMISSION RECORDING ====================
function setDefaultCommissionDate() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const todayStr = `${yyyy}-${mm}-${dd}`;

  const expiryInput = document.getElementById("comm-expiry-date");
  const reminderInput = document.getElementById("comm-renewal-reminder");
}
function computeFiveDayReminder(expiryDateStr) {
  if (!expiryDateStr) return "";
  const parts = expiryDateStr.split("-");
  if (parts.length !== 3) return "";
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (isNaN(dt.getTime())) return "";
  dt.setDate(dt.getDate() - 5);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function syncRenewalReminderDate() {
  const expiryVal = document.getElementById("comm-expiry-date")?.value || "";
  const reminderInput = document.getElementById("comm-renewal-reminder");
  if (reminderInput && expiryVal) {
    reminderInput.value = computeFiveDayReminder(expiryVal);
  }
}

function getDaysUntilDate(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split("-");
  if (parts.length !== 3) return null;
  const target = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function saveCommission(event) {
  event.preventDefault();
  const list = typeof posStore.getCommissions === "function" ? posStore.getCommissions() : [];

  const expiryDate = document.getElementById("comm-expiry-date")?.value || "";
  const renewalReminderDate =
    document.getElementById("comm-renewal-reminder")?.value || computeFiveDayReminder(expiryDate);

  const record = {
    id: Date.now(),
    clientName: document.getElementById("comm-client")?.value.trim() || "",
    idOrRegDoc: document.getElementById("comm-id-doc")?.value.trim() || "",
    kraPin: document.getElementById("comm-kra-pin")?.value.trim() || "",
    phone: document.getElementById("comm-phone")?.value.trim() || "",
    email: document.getElementById("comm-email")?.value.trim() || "",
    vehicleReg: document.getElementById("comm-veh-reg")?.value.trim().toUpperCase() || "",
    make: document.getElementById("comm-make")?.value.trim() || "",
    model: document.getElementById("comm-model")?.value.trim() || "",
    yearOfManufacture: document.getElementById("comm-yom")?.value.trim() || "",
    ownershipDoc: document.getElementById("comm-ownership-doc")?.value.trim() || "",
    usageType: document.getElementById("comm-usage-type")?.value || "",
    seatingCapacity: document.getElementById("comm-seating")?.value.trim() || "",
    vehicleType: document.getElementById("comm-vehicle-type")?.value || "",
    coverType: document.getElementById("comm-cover-type")?.value || "",
    expiryDate,
    extension1Date: document.getElementById("comm-ext-1")?.value || "",
    extension2Date: document.getElementById("comm-ext-2")?.value || "",
    extension3Date: document.getElementById("comm-ext-3")?.value || "",
    renewalReminderDate,
    previousPremium: parseFloat(document.getElementById("comm-prev-premium")?.value || "0") || 0,
    insurer: document.getElementById("comm-insurer")?.value.trim() || "",
    amount: parseFloat(document.getElementById("comm-amount")?.value || "0") || 0,
    notes: document.getElementById("comm-notes")?.value.trim() || "",
    created_at: new Date().toISOString()
  };

  list.unshift(record);
  if (typeof posStore.saveCommissions === "function") {
    posStore.saveCommissions(list);
  }

  event.target.reset();
  renderCommissionsTable();
}

function renderCommissionsTable() {
  const tbody = document.getElementById("commissions-tbody");
  const alertsBox = document.getElementById("comm-renewal-alerts");
  if (!tbody) return;

  const list = typeof posStore.getCommissions === "function" ? posStore.getCommissions() : [];

  // 5-day advance reminder check based on Expiry Date
  const dueSoon = list.filter((item) => {
    const daysLeft = getDaysUntilDate(item.expiryDate);
    return daysLeft !== null && daysLeft <= 5;
  });

  if (alertsBox) {
    if (dueSoon.length > 0) {
      alertsBox.innerHTML = `
        <div style="padding:10px; border-left:4px solid #d97706; background:#fffbeb; color:#78350f;">
          <strong>Renewal Reminder (Within 5 Days / Overdue):</strong>
          ${dueSoon
            .map((d) => {
              const daysLeft = getDaysUntilDate(d.expiryDate);
              const statusText =
                daysLeft < 0
                  ? `Expired ${Math.abs(daysLeft)} day(s) ago`
                  : daysLeft === 0
                  ? `Expires TODAY`
                  : `Expires in ${daysLeft} day(s)`;
              return `<div>• <strong>${d.clientName}</strong> (${d.vehicleReg || "No Reg"}) — ${statusText} (Expiry: ${d.expiryDate || "-"}, Reminder: ${d.renewalReminderDate || "-"})</div>`;
            })
            .join("")}
        </div>
      `;
    } else {
      alertsBox.innerHTML = "";
    }
  }

  tbody.innerHTML = list
    .map((item) => {
      const extensions = [
        item.extension1Date ? `1st: ${item.extension1Date}` : "",
        item.extension2Date ? `2nd: ${item.extension2Date}` : "",
        item.extension3Date ? `3rd: ${item.extension3Date}` : ""
      ]
        .filter(Boolean)
        .join("<br/>");

      const seatingLabel = item.seatingCapacity ? ` (${item.seatingCapacity} seats)` : "";
      const vehSummary = [
        item.vehicleReg,
        [item.make, item.model, item.yearOfManufacture].filter(Boolean).join(" "),
        item.vehicleType ? `${item.vehicleType}${seatingLabel}` : "",
        item.usageType ? `Usage: ${item.usageType}` : "",
        item.coverType ? `Cover: ${item.coverType}` : "",
        item.ownershipDoc ? `Doc: ${item.ownershipDoc}` : ""
      ]
        .filter(Boolean)
        .join(" • ");

      return `
        <tr>
          <td><strong>${item.clientName || "-"}</strong></td>
          <td>ID/CR12: ${item.idOrRegDoc || "-"}<br/>PIN: ${item.kraPin || "-"}</td>
          <td>${item.phone || "-"}<br/>${item.email || "-"}</td>
          <td>${vehSummary || "-"}</td>
          <td>Exp: ${item.expiryDate || "-"}${extensions ? `<br/>${extensions}` : ""}</td>
          <td>${item.renewalReminderDate || "-"}</td>
          <td>KES ${(Number(item.previousPremium) || 0).toFixed(2)}</td>
          <td>${item.insurer || "-"}</td>
          <td>KES ${(Number(item.amount) || 0).toFixed(2)}</td>
          <td><button type="button" onclick="deleteCommission(${item.id})">Delete</button></td>
        </tr>
      `;
    })
    .join("");
}

function deleteCommission(id) {
  const list = typeof posStore.getCommissions === "function" ? posStore.getCommissions() : [];
  const target = list.find((item) => String(item.id) === String(id));
  const detail = target
    ? ` (${[target.reg_no || target.vehicle || target.regNo, target.insurer || target.insurance_company].filter(Boolean).join(" - ") || `ID ${id}`})`
    : "";

  if (!confirm(`Are you sure you want to delete this commission record${detail}? This cannot be undone.`)) {
    return;
  }

  const updated = list.filter((item) => String(item.id) !== String(id));
  if (typeof posStore.saveCommissions === "function") {
    posStore.saveCommissions(updated);
  }
  if (typeof renderCommissionsTable === "function") {
    renderCommissionsTable();
  }
}
// ==================== CUMULATIVE / RUNNING INVOICES ====================
function renderInvoicesTable() {
  const tbody = document.getElementById("invoice-table-body");
  if (!tbody) return;

  const filter = document.getElementById("invoice-status-filter")?.value || "Unpaid";
  const list = (typeof posStore?.getInvoices === "function" ? [...posStore.getInvoices()] : [])
    .filter(inv => filter === "All" || inv.status === filter)
    .reverse();

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="padding:12px; color:#64748b; text-align:center;">No invoices found for this filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(inv => {
    const items = Array.isArray(inv.items) ? inv.items : [];
    const isPaid = String(inv.status || "").toLowerCase() === "paid";
    return `
      <tr>
        <td class="mono" style="font-weight:700;">INV-${inv.id}</td>
        <td style="font-weight:600;">${inv.customer_name}</td>
        <td>${new Date(inv.created_at).toLocaleDateString()}</td>
        <td>${inv.due_date || "-"}</td>
        <td>${items.length} line(s)</td>
        <td style="font-weight:700;">KES ${Number(inv.total_amount || 0).toFixed(2)}</td>
        <td>
          <span style="padding:2px 8px; border-radius:4px; font-size:12px; font-weight:700; background:${isPaid ? "#dcfce7; color:#166534" : "#fef3c7; color:#92400e"};">
            ${String(inv.status || "Unpaid").toUpperCase()}
          </span>
        </td>
        <td style="white-space:nowrap;">
          <button type="button" onclick="printInvoiceById(${inv.id})" style="background:none; border:none; color:#2563eb; cursor:pointer; text-decoration:underline; margin-right:8px;">Print</button>
          ${!isPaid ? `
            <button type="button" onclick="markInvoicePaid(${inv.id})" style="background:none; border:none; color:#059669; cursor:pointer; text-decoration:underline; margin-right:8px;">Mark Paid</button>
          ` : ""}
          <button type="button" onclick="deleteInvoice(${inv.id})" style="background:none; border:none; color:#dc2626; cursor:pointer; text-decoration:underline;">Delete</button>
        </td>
      </tr>
    `;
  }).join("");
}

function printInvoiceById(id) {
  const inv = posStore.getInvoices().find(i => Number(i.id) === Number(id));
  if (!inv) return;
  printInvoice(inv);
}

function markInvoicePaid(id) {
  const invoices = posStore.getInvoices();
  const inv = invoices.find(i => Number(i.id) === Number(id));
  if (!inv || String(inv.status || "").toLowerCase() === "paid") return;

  const method = prompt(`Payment method for INV-${inv.id} (cash / mpesa / card):`, "mpesa");
  if (!method) return;
  const ref = prompt("Transaction Reference / Receipt #:", method.toLowerCase() === "cash" ? "CASH" : "") || "INV-" + inv.id;

  inv.status = "Paid";
  inv.paid_at = new Date().toISOString();
  inv.payment_method = method.toLowerCase();
  inv.transaction_ref = ref.trim();
  posStore.saveInvoices(invoices);

  const sales = posStore.getSales();
  const saleId = sales.length ? Math.max(...sales.map(s => Number(s.id) || 0)) + 1 : 1;
  sales.push({
    id: saleId,
    user_id: currentUser ? currentUser.id : 1,
    cashier_name: currentUser ? currentUser.name : "Admin",
    total_amount: Number(inv.total_amount || 0),
    payment_method: inv.payment_method,
    transaction_ref: `${inv.transaction_ref} (INV-${inv.id})`,
    created_at: inv.paid_at
  });
  posStore.saveSales(sales);

  renderInvoicesTable();
  if (confirm(`INV-${inv.id} marked as Paid. Print final paid invoice now?`)) {
    printInvoice(inv);
  }
}

function deleteInvoice(id) {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only Admin can delete invoices.");
    return;
  }
  if (!confirm(`Delete INV-${id}?`)) return;
  posStore.saveInvoices(posStore.getInvoices().filter(i => Number(i.id) !== Number(id)));
  renderInvoicesTable();
}

function createInvoiceFromCart() {
  if (cart.length === 0) {
    alert("Add items to the cart first.");
    return;
  }

  const custSelect = document.getElementById("checkout-customer");
  const custIdRaw = custSelect?.value ? Number(custSelect.value) : null;
  const customers = typeof posStore.getCustomers === "function" ? posStore.getCustomers() : [];
  const customer = custIdRaw ? customers.find(c => Number(c.id) === custIdRaw) : null;

  const clientName = customer
    ? customer.name
    : prompt("Enter Customer / Organization Name for this Invoice:");
  if (!clientName || !clientName.trim()) return;

  const trimmedName = clientName.trim();
  const normalizedName = trimmedName.toLowerCase();
  const nowIso = new Date().toISOString();
  const todayStamp = nowIso.slice(0, 10);
  const invoices = typeof posStore.getInvoices === "function" ? posStore.getInvoices() : [];
  const products = typeof posStore.getProducts === "function" ? (posStore.getProducts() || []) : [];

  const existingOpenInvoice = invoices.find(inv => {
    if (String(inv.status || "").toLowerCase() !== "unpaid") return false;
    if (customer && inv.customer_id !== null && inv.customer_id !== undefined) {
      if (Number(inv.customer_id) === Number(customer.id)) return true;
    }
    return String(inv.customer_name || "").trim().toLowerCase() === normalizedName;
  });

  const newLineItems = cart.map(item => {
    const prod = products.find(p =>
      (item.product_id != null && String(p.id) === String(item.product_id)) ||
      (item.barcode && String(p.barcode || "") === String(item.barcode))
    );

    const qty = Number(item.quantity || 1);
    const unitPrice = Number(item.net_unit_price ?? item.unit_price ?? 0);
    const lineNet = Number((item.subtotal ?? unitPrice * qty).toFixed(2));

    const vatSource = {
      vat_category: prod?.vat_category ?? item.vat_category ?? item.tax_category,
      tax_rate: prod?.tax_rate ?? item.tax_rate ?? item.vat_rate
    };
    const vatInfo = typeof getVatInfo === "function"
      ? getVatInfo(vatSource)
      : { code: "standard", label: "16%", rate: 0.16 };

    const lineVat = Number((lineNet * Number(vatInfo.rate || 0)).toFixed(2));
    const lineTotal = Number((lineNet + lineVat).toFixed(2));
    const takenAt = item.taken_at || item.date_taken || nowIso;

    return {
      date: todayStamp,
      taken_at: takenAt,
      date_taken: takenAt,
      product_id: item.product_id,
      barcode: item.barcode || prod?.barcode || "",
      name: item.name,
      quantity: qty,
      unit_price: unitPrice,
      discount_per_unit: Number(item.discount_per_unit || 0),
      vat_category: vatInfo.code,
      tax_rate: vatInfo.code === "standard" ? 16 : 0,
      subtotal: lineNet,
      line_vat: lineVat,
      line_total: lineTotal
    };
  });

  const recalculateInvoiceTotals = (inv) => {
    const items = Array.isArray(inv.items) ? inv.items : [];
    let subtotalExVat = 0;
    let vatAmount = 0;
    let grossTotal = 0;
    let totalDiscount = 0;

    for (const i of items) {
      const qty = Number(i.quantity || 1);
      const unitPrice = Number(i.unit_price || 0);
      const lineNet = Number((i.subtotal ?? unitPrice * qty).toFixed(2));
      const vatInfo = typeof getVatInfo === "function"
        ? getVatInfo(i)
        : { code: "standard", label: "16%", rate: 0.16 };
      const lineVat = Number((i.line_vat ?? lineNet * Number(vatInfo.rate || 0)).toFixed(2));
      const lineTotal = Number((i.line_total ?? lineNet + lineVat).toFixed(2));

      i.vat_category = vatInfo.code;
      i.tax_rate = vatInfo.code === "standard" ? 16 : 0;
      i.line_vat = lineVat;
      i.line_total = lineTotal;

      subtotalExVat += lineNet;
      vatAmount += lineVat;
      grossTotal += lineTotal;
      totalDiscount += Number(i.discount_per_unit || 0) * qty;
    }

    inv.subtotal_ex_vat = Number(subtotalExVat.toFixed(2));
    inv.vat_amount = Number(vatAmount.toFixed(2));
    inv.total_discount = Number(totalDiscount.toFixed(2));
    inv.total_amount = Number(Math.max(0, grossTotal - inv.total_discount).toFixed(2));

    const paidAmount = Number(inv.amount_paid || 0);
    inv.balance_due = String(inv.status || "").toLowerCase() === "paid"
      ? 0
      : Number(Math.max(0, inv.total_amount - paidAmount).toFixed(2));
  };

  let targetInvoice = existingOpenInvoice;

  if (targetInvoice) {
    if (!Array.isArray(targetInvoice.items)) {
      targetInvoice.items = [];
    }
    if (customer && !targetInvoice.customer_id) {
      targetInvoice.customer_id = customer.id;
    }
    targetInvoice.items.push(...newLineItems);
    recalculateInvoiceTotals(targetInvoice);
    targetInvoice.updated_at = nowIso;
    targetInvoice.updated_by = currentUser ? currentUser.name : "Admin";
  } else {
    const dueDaysInput = prompt("Payment due in how many days? (Enter 0 for Due on Receipt):", "14");
    if (dueDaysInput === null) return;
    const dueDays = Math.max(0, parseInt(dueDaysInput, 10) || 0);

    const createdAt = new Date();
    const dueDate = new Date(createdAt.getTime() + dueDays * 86400000);
    const invoiceId = invoices.length ? Math.max(...invoices.map(i => Number(i.id) || 0)) + 1 : 1001;

    targetInvoice = {
      id: invoiceId,
      customer_id: customer ? customer.id : null,
      customer_name: trimmedName,
      customer_phone: customer ? (customer.phone || "") : "",
      customer_pin: customer ? (customer.kra_pin || "") : "",
      customer_address: customer ? (customer.address || "") : "",
      items: newLineItems,
      amount_paid: 0,
      status: "Unpaid",
      issued_by: currentUser ? currentUser.name : "Admin",
      created_at: createdAt.toISOString(),
      due_date: dueDate.toISOString().slice(0, 10)
    };
    recalculateInvoiceTotals(targetInvoice);
    invoices.push(targetInvoice);
  }

  posStore.saveInvoices(invoices);
  clearCart();

  if (typeof renderInvoicesTable === "function") {
    renderInvoicesTable();
  }

  const shouldPrintNow = confirm(
    `Updated INV-${targetInvoice.id} for ${targetInvoice.customer_name} (New Total: KES ${Number(targetInvoice.total_amount).toFixed(2)}).\n\n` +
    `Click OK to print the full invoice now, or Cancel to keep it open.`
  );

  if (shouldPrintNow) {
    printInvoice(targetInvoice);
  }
}
// ==================== VAT HELPER ====================
function getVatInfo(item) {
  const rawCat = String(item.vat_category ?? item.tax_category ?? "").toLowerCase();
  const rawRate = item.tax_rate ?? item.vat_rate;

  if (rawCat === "exempt" || rawCat === "ex" || String(rawRate).toUpperCase() === "EX") {
    return { code: "exempt", label: "EX", rate: 0 };
  }
  if (rawCat === "zero" || rawCat === "0" || Number(rawRate) === 0 && rawRate !== undefined && rawRate !== null && rawRate !== "") {
    return { code: "zero", label: "0%", rate: 0 };
  }
  if (rawCat === "standard" || Number(rawRate) === 16 || rawCat === "") {
    return { code: "standard", label: "16%", rate: 0.16 };
  }

  const numericRate = Number(rawRate);
  if (!Number.isNaN(numericRate) && numericRate > 0) {
    return { code: "custom", label: `${numericRate}%`, rate: numericRate / 100 };
  }
  return { code: "standard", label: "16%", rate: 0.16 };
}

// ==================== 80MM THERMAL RECEIPT ====================
function printReceipt(
  saleId,
  items,
  total,
  method,
  ref,
  dateStr,
  servedBy = "Admin",
  cashTendered = 0,
  cashChange = 0,
  totalDiscount = 0
) {
  const receiptDiv = document.getElementById("receipt-print-area");
  if (!receiptDiv) {
    alert("Receipt area missing in HTML.");
    return;
  }

  const isCash = String(method).toLowerCase() === "cash";

  let subtotalExVat = 0;
  let vat16Total = 0;
  let zeroRatedTotal = 0;
  let exemptTotal = 0;
  let grossItemsTotal = 0;

  const itemRows = items.map((item, idx) => {
    const qty = Number(item.quantity || 0);
    const unitPrice = Number(item.net_unit_price ?? item.unit_price ?? 0);
    const lineNet = Number(item.subtotal ?? unitPrice * qty);
    const vat = getVatInfo(item);
    const lineVat = Number(item.line_vat ?? lineNet * vat.rate);
    const lineGross = Number(item.line_total ?? lineNet + lineVat);

    subtotalExVat += lineNet;
    grossItemsTotal += lineGross;

    if (vat.code === "exempt") {
      exemptTotal += lineNet;
    } else if (vat.code === "zero") {
      zeroRatedTotal += lineNet;
    } else {
      vat16Total += lineVat;
    }

    return `
      <tr>
        <td style="padding:2px 1px; vertical-align:top; border:none; background:none; white-space:nowrap;">${idx + 1}</td>
        <td style="padding:2px 2px; vertical-align:top; border:none; background:none; word-break:break-word;">${item.name}</td>
        <td style="padding:2px 1px; vertical-align:top; text-align:right; border:none; background:none; white-space:nowrap;">${qty}</td>
        <td style="padding:2px 1px; vertical-align:top; text-align:center; border:none; background:none; white-space:nowrap;">${vat.label}</td>
        <td style="padding:2px 1px; vertical-align:top; text-align:right; border:none; background:none; white-space:nowrap;">${unitPrice.toFixed(2)}</td>
        <td style="padding:2px 1px; vertical-align:top; text-align:right; border:none; background:none; white-space:nowrap;">${lineGross.toFixed(2)}</td>
      </tr>
    `;
  }).join("");

const discountVal = Number(totalDiscount || 0);
  const itemsHaveDiscount = items.some(i => Number(i.discount_per_unit || 0) > 0);
  const baseTotal = items.length > 0 ? grossItemsTotal : Number(total ?? 0);

  // If line totals are already net of discount, don't subtract totalDiscount a second time
  const finalTotal = Number(
    (itemsHaveDiscount && discountVal > 0 ? baseTotal : Math.max(0, baseTotal - discountVal)).toFixed(2)
  );

  const cashPaid = isCash
    ? Number((cashTendered || finalTotal).toFixed(2))
    : 0;
  const effectiveChange = isCash
    ? Number(Math.max(0, cashPaid - finalTotal).toFixed(2))
    : Number(cashChange || 0);

  receiptDiv.innerHTML = `
    <div style="width:100%; max-width:74mm; margin:0 auto; font-family:Consolas, monospace; color:#000;">
      <div style="text-align:center; margin-bottom:4px;">
        <img src="/logo.png" alt="Skylark Logo" style="max-width:42mm; max-height:16mm; width:auto; height:auto; margin-top:0; object-fit:contain; display:inline-block;" />
      </div>
      <div style="text-align:center; border-bottom:1px dashed #000; padding-bottom:6px; margin-bottom:6px; font-size:10.5px; line-height:1.35;">
        <div style="font-size:15px; font-weight:800; letter-spacing:0.4px; line-height:1.2; margin-bottom:2px;">SKYLARK AFRICA MERCHANT</div>
        TEL: 0729635057/0110070389<br/>
        P.O. Box 210-20152, OLENGURUONE-KENYA<br/>
        PIN NO: P057584555G<br/>
        Receipt CS #${saleId}<br/>
        ${new Date(dateStr).toLocaleString()}<br/>
        <div style="margin-top:4px; font-size:9.5px;">
          <strong>MPESA PAYBILL DETAILS</strong><br/>
          LIPA NA MPESA PAYBILL NO. 862863 ACC NO. 555657
        </div>
      </div>

      <table style="width:100%; table-layout:fixed; border-collapse:collapse; border:none; font-size:9px; line-height:1.25;">
        <colgroup>
          <col style="width:9%;" />
          <col style="width:31%;" />
          <col style="width:10%;" />
          <col style="width:12%;" />
          <col style="width:18%;" />
          <col style="width:20%;" />
        </colgroup>
        <thead>
          <tr style="border-bottom:1px dashed #000;">
            <th style="padding:2px 1px; text-align:left; font-weight:bold; background:none; border:none; white-space:nowrap;">S/No</th>
            <th style="padding:2px 2px; text-align:left; font-weight:bold; background:none; border:none; white-space:nowrap;">Description</th>
            <th style="padding:2px 1px; text-align:right; font-weight:bold; background:none; border:none; white-space:nowrap;">Qty</th>
            <th style="padding:2px 1px; text-align:center; font-weight:bold; background:none; border:none; white-space:nowrap;">VAT%</th>
            <th style="padding:2px 1px; text-align:right; font-weight:bold; background:none; border:none; white-space:nowrap;">Price</th>
            <th style="padding:2px 1px; text-align:right; font-weight:bold; background:none; border:none; white-space:nowrap;">Amt</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}
        </tbody>
      </table>

      <div style="border-top:1px dashed #000; margin-top:6px; padding-top:6px; font-size:10px; line-height:1.4;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <span style="white-space:nowrap;">Subtotal (Ex-VAT):</span>
          <span style="white-space:nowrap;">KES ${subtotalExVat.toFixed(2)}</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <span style="white-space:nowrap;">VAT (16%):</span>
          <span style="white-space:nowrap;">KES ${vat16Total.toFixed(2)}</span>
        </div>
        ${zeroRatedTotal > 0 ? `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
            <span style="white-space:nowrap;">Zero-Rated (0%):</span>
            <span style="white-space:nowrap;">KES ${zeroRatedTotal.toFixed(2)}</span>
          </div>
        ` : ""}
        ${exemptTotal > 0 ? `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
            <span style="white-space:nowrap;">Exempt (EX):</span>
            <span style="white-space:nowrap;">KES ${exemptTotal.toFixed(2)}</span>
          </div>
        ` : ""}
        ${discountVal > 0 ? `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
            <span style="white-space:nowrap;">Discount:</span>
            <span style="white-space:nowrap;">-KES ${discountVal.toFixed(2)}</span>
          </div>
        ` : ""}
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-weight:bold; font-size:11px; border-top:1px dashed #000; margin-top:4px; padding-top:4px;">
          <span style="white-space:nowrap;">Total (Incl. VAT):</span>
          <span style="white-space:nowrap;">KES ${finalTotal.toFixed(2)}</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <span style="white-space:nowrap;">Cash:</span>
         <span style="white-space:nowrap;">${isCash ? `KES ${cashPaid.toFixed(2)}` : "-"}</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <span style="white-space:nowrap;">Change:</span>
          <span style="white-space:nowrap;">${isCash ? `KES ${effectiveChange.toFixed(2)}` : "-"}</span>
        </div>
        <div style="margin-top:4px;">Paid via: ${String(method).toUpperCase()} (${ref})</div>
        <div style="margin-top:2px;">You Were Served By: ${servedBy}</div>
        <div style="border-top:1px dashed #000; margin-top:6px; padding-top:4px; text-align:center; font-size:9px;">
          Thank you for your business! Visit us again soon.<br/>
          Goods once sold are not returnable.
        </div>
      </div>
    </div>
  `;

  const previousTitle = document.title;
  document.title = "Skylark Receipt";
  window.print();
  document.title = previousTitle;
}

function formatInvoiceDateTaken(value, fallbackValue) {
  const raw = value || fallbackValue;
  if (!raw) return "-";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleDateString("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

// ==================== PRINTABLE INVOICES ====================
function printInvoice(inv) {
  const printArea = document.getElementById("receipt-print-area");
  if (!printArea) {
    alert("Print area missing in HTML.");
    return;
  }

  const isPaid = String(inv.status || "").toUpperCase() === "PAID";
  const discountAmount = Number(inv.total_discount || 0);
  const items = Array.isArray(inv.items) ? inv.items : [];

  let subtotalExVat = 0;
  let vat16Total = 0;
  let zeroRatedTotal = 0;
  let exemptTotal = 0;
  let grossTotal = 0;

  const rowsHtml = items.map((item, idx) => {
    const qty = Number(item.quantity || 0);
    const unitPrice = Number(item.net_unit_price ?? item.unit_price ?? 0);
    const lineNet = Number(item.subtotal ?? unitPrice * qty);
    const vat = typeof getVatInfo === "function"
      ? getVatInfo(item)
      : { code: "standard", label: "16%", rate: 0.16 };
    const lineVat = Number(item.line_vat ?? lineNet * vat.rate);
    const lineGross = Number(item.line_total ?? lineNet + lineVat);
    const dateTaken = formatInvoiceDateTaken(
      item.taken_at ?? item.date_taken ?? item.added_at ?? item.created_at,
      inv.created_at
    );

    subtotalExVat += lineNet;
    grossTotal += lineGross;

    if (vat.code === "exempt") {
      exemptTotal += lineNet;
    } else if (vat.code === "zero") {
      zeroRatedTotal += lineNet;
    } else {
      vat16Total += lineVat;
    }

    return `
      <tr>
        <td style="padding:8px; border:1px solid #cbd5e1;">${idx + 1}</td>
        <td style="padding:8px; border:1px solid #cbd5e1;">${item.name}</td>
        <td style="padding:8px; border:1px solid #cbd5e1; white-space:nowrap;">${dateTaken}</td>
        <td style="padding:8px; border:1px solid #cbd5e1; text-align:right;">${qty}</td>
        <td style="padding:8px; border:1px solid #cbd5e1; text-align:center;">${vat.label}</td>
        <td style="padding:8px; border:1px solid #cbd5e1; text-align:right;">${unitPrice.toFixed(2)}</td>
        <td style="padding:8px; border:1px solid #cbd5e1; text-align:right; font-weight:600;">${lineGross.toFixed(2)}</td>
      </tr>
    `;
  }).join("");

  const totalAmount = Number(inv.total_amount ?? (grossTotal - discountAmount));
  const balanceDue = isPaid ? 0 : Math.max(0, Number((inv.balance_due ?? totalAmount).toFixed(2)));

  const logoHtml = `
    <div style="text-align:center; margin-bottom:8px; padding-bottom:4px;">
      <img src="logo.png" alt="Skylark Africa" style="max-width:55mm; max-height:22mm; width:auto; height:auto; object-fit:contain; display:inline-block;" onerror="this.src='${typeof LOGO_BASE64 !== 'undefined' ? LOGO_BASE64 : ''}'; this.onerror=null;" />
    </div>
  `;

  const paymentSummaryHtml = isPaid
    ? `
      <div style="display:flex; justify-content:space-between; padding:6px 0; color:#059669; font-weight:700;">
        <span>PAID:</span>
        <span>KES ${totalAmount.toFixed(2)}</span>
      </div>
      <div style="display:flex; justify-content:space-between; padding:8px 0; border-top:2px solid #0f172a; font-weight:800; font-size:16px;">
        <span>BALANCE DUE:</span>
        <span>KES 0.00</span>
      </div>
    `
    : `
      <div style="display:flex; justify-content:space-between; padding:8px 0; border-top:2px solid #0f172a; font-weight:800; font-size:16px;">
        <span>TOTAL DUE:</span>
        <span>KES ${balanceDue.toFixed(2)}</span>
      </div>
    `;

  printArea.innerHTML = `
    <div style="width:100%; max-width:190mm; margin:0 auto; font-family:Arial, sans-serif; color:#0f172a; padding:12px;">
      ${logoHtml}
      <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0f172a; padding-bottom:12px; margin-bottom:16px;">
        <div>
          <h1 style="margin:0; font-size:20px;">SKYLARK AFRICA MERCHANT</h1>
          <div style="font-size:12px; line-height:1.5; margin-top:4px;">
            P.O. Box 210-20152, OLENGURUONE-KENYA<br/>
            TEL: 0729635057 / 0110070389<br/>
            KRA PIN: P057584555G
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:22px; font-weight:800; letter-spacing:1px;">INVOICE</div>
          <div style="font-size:13px; margin-top:4px;">
            <strong>Invoice #:</strong> INV-${inv.id}<br/>
            <strong>Date:</strong> ${new Date(inv.created_at).toLocaleDateString()}<br/>
            <strong>Due Date:</strong> ${inv.due_date}<br/>
            <strong>Status:</strong> ${String(inv.status || "UNPAID").toUpperCase()}
          </div>
        </div>
      </div>

      <div style="margin-bottom:16px; padding:10px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:4px; font-size:13px;">
        <strong>BILL TO:</strong><br/>
        <span style="font-size:15px; font-weight:700;">${inv.customer_name}</span><br/>
        ${inv.customer_phone ? `Tel: ${inv.customer_phone}<br/>` : ""}
        ${inv.customer_pin ? `KRA PIN: ${inv.customer_pin}<br/>` : ""}
        ${inv.customer_address ? `${inv.customer_address}` : ""}
      </div>

      <table style="width:100%; border-collapse:collapse; font-size:13px; margin-bottom:16px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:8px; border:1px solid #cbd5e1; text-align:left; width:40px;">#</th>
            <th style="padding:8px; border:1px solid #cbd5e1; text-align:left;">Item Description</th>
            <th style="padding:8px; border:1px solid #cbd5e1; text-align:left; width:105px;">Date Taken</th>
            <th style="padding:8px; border:1px solid #cbd5e1; text-align:right; width:65px;">Qty</th>
            <th style="padding:8px; border:1px solid #cbd5e1; text-align:center; width:65px;">VAT%</th>
            <th style="padding:8px; border:1px solid #cbd5e1; text-align:right; width:105px;">Unit Price</th>
            <th style="padding:8px; border:1px solid #cbd5e1; text-align:right; width:115px;">Total (KES)</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:20px;">
        <div style="font-size:12px; line-height:1.5; max-width:55%;">
          <strong>PAYMENT INSTRUCTIONS:</strong><br/>
          LIPA NA M-PESA PAYBILL NO: <strong>862863</strong><br/>
          ACCOUNT NO: <strong>555657</strong> (Quote INV-${inv.id})<br/>
          <div style="margin-top:14px;">Prepared by: <strong>${inv.issued_by}</strong></div>
        </div>
        <div style="min-width:240px; font-size:14px;">
          <div style="display:flex; justify-content:space-between; padding:4px 0;">
            <span>Subtotal (Ex-VAT):</span>
            <span>KES ${subtotalExVat.toFixed(2)}</span>
          </div>
          <div style="display:flex; justify-content:space-between; padding:4px 0;">
            <span>VAT (16%):</span>
            <span>KES ${vat16Total.toFixed(2)}</span>
          </div>
          ${zeroRatedTotal > 0 ? `
            <div style="display:flex; justify-content:space-between; padding:4px 0;">
              <span>Zero-Rated (0%):</span>
              <span>KES ${zeroRatedTotal.toFixed(2)}</span>
            </div>
          ` : ""}
          ${exemptTotal > 0 ? `
            <div style="display:flex; justify-content:space-between; padding:4px 0;">
              <span>Exempt (EX):</span>
              <span>KES ${exemptTotal.toFixed(2)}</span>
            </div>
          ` : ""}
          ${discountAmount > 0 ? `
            <div style="display:flex; justify-content:space-between; padding:4px 0;">
              <span>Discount:</span>
              <span>-KES ${discountAmount.toFixed(2)}</span>
            </div>
          ` : ""}
          ${paymentSummaryHtml}
        </div>
      </div>
    </div>
  `;

  const prevTitle = document.title;
  document.title = `Skylark_Invoice_${inv.id}`;
  window.print();
  document.title = prevTitle;
}
// ==================== PRINTABLE DELIVERY NOTES ====================
function createDeliveryNoteFromCart() {
  if (cart.length === 0) {
    alert("Add items to the cart first.");
    return;
  }

  const custIdRaw = document.getElementById("checkout-customer")?.value;
  const customers = posStore.getCustomers();
  const customer = custIdRaw
    ? customers.find(c => c.id === Number(custIdRaw))
    : null;

  const recipientName = customer
    ? customer.name
    : prompt("Enter Customer / Recipient Name for this Delivery Note:");
  if (!recipientName || !recipientName.trim()) return;

  const deliveryRef = prompt("Optional Reference (e.g. Invoice #, Vehicle/Rider, or Note):", "") ?? "";
  const createdAt = new Date();

  const deliveryNotes = posStore.getDeliveryNotes();
  const noteId = deliveryNotes.length ? Math.max(...deliveryNotes.map(d => d.id)) + 1 : 1001;

  const noteRecord = {
    id: noteId,
    customer_id: customer ? customer.id : null,
    customer_name: recipientName.trim(),
    customer_phone: customer ? customer.phone : "",
    customer_pin: customer ? (customer.kra_pin || "") : "",
    customer_address: customer ? (customer.address || "") : "",
    reference_note: deliveryRef.trim(),
    items: cart.map(item => ({
      name: item.name,
      quantity: item.quantity,
      unit_price: Number(item.net_unit_price ?? item.unit_price ?? 0),
      subtotal: Number(item.subtotal || 0)
    })),
    total_qty: cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    dispatched_by: currentUser ? currentUser.name : "Admin",
    created_at: createdAt.toISOString()
  };

  deliveryNotes.push(noteRecord);
  posStore.saveDeliveryNotes(deliveryNotes);

  printDeliveryNote(noteRecord);
  clearCart();
}

function printDeliveryNote(dn) {
  const printArea = document.getElementById("receipt-print-area");
  if (!printArea) {
    alert("Print area missing in HTML.");
    return;
  }

  const rowsHtml = dn.items.map((item, idx) => `
    <tr>
      <td style="padding:8px; border:1px solid #cbd5e1;">${idx + 1}</td>
      <td style="padding:8px; border:1px solid #cbd5e1;">${item.name}</td>
      <td style="padding:8px; border:1px solid #cbd5e1; text-align:right; font-weight:600;">${item.quantity}</td>
      <td style="padding:8px; border:1px solid #cbd5e1; text-align:center;">________</td>
      <td style="padding:8px; border:1px solid #cbd5e1;"></td>
    </tr>
  `).join("");

  printArea.innerHTML = `
    <div style="width:100%; max-width:190mm; margin:0 auto; font-family:Arial, sans-serif; color:#0f172a; padding:12px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0f172a; padding-bottom:12px; margin-bottom:16px;">
        <div>
          <h1 style="margin:0; font-size:20px;">SKYLARK AFRICA MERCHANT</h1>
          <div style="font-size:12px; line-height:1.5; margin-top:4px;">
            P.O. Box 210-20152, OLENGURUONE-KENYA<br/>
            TEL: 0729635057 / 0110070389<br/>
            KRA PIN: P057584555G
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:20px; font-weight:800; letter-spacing:0.5px;">DELIVERY NOTE</div>
          <div style="font-size:13px; margin-top:4px;">
            <strong>Delivery #:</strong> DN-${dn.id}<br/>
            <strong>Date:</strong> ${new Date(dn.created_at).toLocaleDateString()}<br/>
            ${dn.reference_note ? `<strong>Ref / Note:</strong> ${dn.reference_note}<br/>` : ""}
          </div>
        </div>
      </div>

      <div style="margin-bottom:16px; padding:10px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:4px; font-size:13px;">
        <strong>DELIVER TO:</strong><br/>
        <span style="font-size:15px; font-weight:700;">${dn.customer_name}</span><br/>
        ${dn.customer_phone ? `Tel: ${dn.customer_phone}<br/>` : ""}
        ${dn.customer_pin ? `KRA PIN: ${dn.customer_pin}<br/>` : ""}
        ${dn.customer_address ? `${dn.customer_address}` : ""}
      </div>

      <table style="width:100%; border-collapse:collapse; font-size:13px; margin-bottom:18px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:8px; border:1px solid #cbd5e1; text-align:left; width:45px;">#</th>
            <th style="padding:8px; border:1px solid #cbd5e1; text-align:left;">Item Description</th>
            <th style="padding:8px; border:1px solid #cbd5e1; text-align:right; width:90px;">Qty Sent</th>
            <th style="padding:8px; border:1px solid #cbd5e1; text-align:center; width:100px;">Qty Rec'd</th>
            <th style="padding:8px; border:1px solid #cbd5e1; text-align:left; width:140px;">Remarks</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div style="font-size:13px; margin-bottom:24px;">
        <strong>Total Items / Quantity Dispatched:</strong> ${dn.total_qty}
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:28px; font-size:12.5px; margin-top:20px;">
        <div style="border-top:1px solid #475569; padding-top:8px;">
          <strong>Dispatched / Prepared By:</strong> ${dn.dispatched_by}<br/>
          Signature &amp; Stamp: _______________________<br/>
          Date: _______________________
        </div>
        <div style="border-top:1px solid #475569; padding-top:8px;">
          <strong>Received By (Name):</strong> _______________________<br/>
          Signature &amp; Stamp: _______________________<br/>
          Date: _______________________
        </div>
      </div>
    </div>
  `;

  const prevTitle = document.title;
  document.title = `Skylark_Delivery_Note_${dn.id}`;
  window.print();
  document.title = prevTitle;
}

// ==================== REPORT EXPORTS (PDF & EXCEL) ====================
function getCurrentReportData() {
  const todayPrefix = new Date().toISOString().slice(0, 10);
  const allSales = [...posStore.getSales()].reverse();
  const todaySales = allSales.filter(s => String(s.created_at || "").startsWith(todayPrefix));
  const todaySaleIds = new Set(todaySales.map(s => s.id));

  const allItems = posStore.getSaleItems();
  const todayItems = allItems.filter(i => todaySaleIds.has(i.sale_id));

  const revenue = todaySales.reduce((sum, s) => {
    const gross = Number(s.total_amount || 0);
    const refunded = Number(s.refunded_total || 0);
    return sum + Math.max(0, gross - refunded);
  }, 0);

  const returnsTotal = todaySales.reduce((sum, s) => sum + Number(s.refunded_total || 0), 0);

  const profit = todayItems.reduce((sum, i) => {
    const soldQty = Number(i.quantity || 0);
    const returnedQty = Number(i.returned_qty || 0);
    const netQty = Math.max(0, soldQty - returnedQty);
    return sum + ((Number(i.unit_price || 0) - Number(i.cost_price || 0)) * netQty);
  }, 0);

  return {
    dateLabel: todayPrefix,
    revenue,
    returnsTotal,
    profit,
    count: todaySales.length,
    sales: allSales
  };
}
function downloadReportExcel() {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Admin access required.");
    return;
  }

  const { dateLabel, revenue, profit, count, sales } = getCurrentReportData();
  const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

  const lines = [
    [escapeCsv("SKYLARK AFRICA MERCHANT - SALES REPORT")],
    [escapeCsv("PIN"), escapeCsv("P057584555G"), escapeCsv("Date"), escapeCsv(dateLabel)],
    [],
    [escapeCsv("Today Revenue (KES)"), escapeCsv(revenue.toFixed(2))],
    [escapeCsv("Today Est. Profit (KES)"), escapeCsv(profit.toFixed(2))],
    [escapeCsv("Today Sales Count"), escapeCsv(count)],
    [],
    [
      escapeCsv("Receipt ID"),
      escapeCsv("Date & Time"),
      escapeCsv("Cashier"),
      escapeCsv("Method"),
      escapeCsv("Reference"),
      escapeCsv("Amount (KES)")
    ],
    ...sales.map(s => [
      escapeCsv(`#${s.id}`),
      escapeCsv(new Date(s.created_at).toLocaleString()),
      escapeCsv(s.cashier_name || "Admin"),
      escapeCsv(String(s.payment_method || "").toUpperCase()),
      escapeCsv(s.transaction_ref || ""),
      escapeCsv(Number(s.total_amount || 0).toFixed(2))
    ])
  ];

  const csvContent = "\uFEFF" + lines.map(row => row.join(",")).join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `Skylark_Sales_Report_${dateLabel}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function downloadReportPDF() {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Admin access required.");
    return;
  }

  const { dateLabel, revenue, profit, count, sales } = getCurrentReportData();
  const printArea = document.getElementById("receipt-print-area");
  if (!printArea) {
    alert("Print area not found.");
    return;
  }

  const rowsHtml = sales.slice(0, 50).map(s => `
    <tr>
      <td style="padding:5px 6px; border-bottom:1px solid #cbd5e1;">#${s.id}</td>
      <td style="padding:5px 6px; border-bottom:1px solid #cbd5e1;">${new Date(s.created_at).toLocaleString()}</td>
      <td style="padding:5px 6px; border-bottom:1px solid #cbd5e1;">${s.cashier_name || "Admin"}</td>
      <td style="padding:5px 6px; border-bottom:1px solid #cbd5e1; text-transform:uppercase;">${s.payment_method}</td>
      <td style="padding:5px 6px; border-bottom:1px solid #cbd5e1;">${s.transaction_ref || ""}</td>
      <td style="padding:5px 6px; border-bottom:1px solid #cbd5e1; text-align:right; font-weight:bold;">${Number(s.total_amount || 0).toFixed(2)}</td>
    </tr>
  `).join("");

  printArea.innerHTML = `
    <div style="width:100%; max-width:190mm; margin:0 auto; font-family:Arial, sans-serif; color:#000; padding:8px;">
      <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:8px; margin-bottom:12px;">
        <h2 style="margin:0; font-size:18px;">SKYLARK AFRICA MERCHANT</h2>
        <div style="font-size:12px;">P.O. Box 210-20152, OLENGURUONE-KENYA | PIN: P057584555G</div>
        <div style="font-size:13px; font-weight:bold; margin-top:4px;">Sales Report — ${dateLabel}</div>
      </div>

      <div style="display:flex; justify-content:space-between; gap:12px; margin-bottom:14px; font-size:13px;">
        <div><strong>Today Revenue:</strong> KES ${revenue.toFixed(2)}</div>
        <div><strong>Today Est. Profit:</strong> KES ${profit.toFixed(2)}</div>
        <div><strong>Today Sales:</strong> ${count}</div>
      </div>

      <table style="width:100%; border-collapse:collapse; font-size:11.5px;">
        <thead>
          <tr style="background:#f1f5f9; border-bottom:2px solid #000;">
            <th style="padding:6px; text-align:left;">Receipt</th>
            <th style="padding:6px; text-align:left;">Date & Time</th>
            <th style="padding:6px; text-align:left;">Cashier</th>
            <th style="padding:6px; text-align:left;">Method</th>
            <th style="padding:6px; text-align:left;">Ref</th>
            <th style="padding:6px; text-align:right;">Amount (KES)</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>
  `;

  const previousTitle = document.title;
  document.title = `Skylark_Sales_Report_${dateLabel}`;
  window.print();
  document.title = previousTitle;
}

// ==================== FULL POS BACKUP & RESTORE ====================
function exportPOSBackup() {
  try {
    const safeGet = (fn) => (typeof fn === "function" ? fn() : []);
    const backupData = {
      exported_at: new Date().toISOString(),
      users: safeGet(posStore.getUsers),
      products: safeGet(posStore.getProducts),
      sales: safeGet(posStore.getSales),
      sale_items: safeGet(posStore.getSaleItems),
      expenses: safeGet(posStore.getExpenses),
      commissions: safeGet(posStore.getCommissions),
      customers: safeGet(posStore.getCustomers),
      invoices: safeGet(posStore.getInvoices),
		delivery_notes: safeGet(posStore.getDeliveryNotes)
    };

    const jsonStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `SkylarkPOS_Backup_${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    console.error("Backup export failed:", err);
    alert("Could not export backup: " + err.message);
  }
}

function importPOSBackup(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || typeof data !== "object") {
        alert("Invalid backup file.");
        return;
      }

      if (Array.isArray(data.users) && typeof posStore.saveUsers === "function") posStore.saveUsers(data.users);
      if (Array.isArray(data.products) && typeof posStore.saveProducts === "function") posStore.saveProducts(data.products);
      if (Array.isArray(data.sales) && typeof posStore.saveSales === "function") posStore.saveSales(data.sales);
      if (Array.isArray(data.sale_items) && typeof posStore.saveSaleItems === "function") posStore.saveSaleItems(data.sale_items);
      if (Array.isArray(data.expenses) && typeof posStore.saveExpenses === "function") posStore.saveExpenses(data.expenses);
      if (Array.isArray(data.commissions) && typeof posStore.saveCommissions === "function") posStore.saveCommissions(data.commissions);
      if (Array.isArray(data.customers) && typeof posStore.saveCustomers === "function") posStore.saveCustomers(data.customers);
      if (Array.isArray(data.invoices) && typeof posStore.saveInvoices === "function") posStore.saveInvoices(data.invoices);
		if (Array.isArray(data.delivery_notes) && typeof posStore.saveDeliveryNotes === "function") posStore.saveDeliveryNotes(data.delivery_notes);

      if (typeof loadProducts === "function") await loadProducts();
      if (typeof renderStaffTable === "function") renderStaffTable();
      if (typeof renderExpensesTable === "function") renderExpensesTable();
      if (typeof renderCommissionsTable === "function") renderCommissionsTable();
      if (typeof renderCustomersTable === "function") renderCustomersTable();
      if (typeof populateCheckoutCustomers === "function") populateCheckoutCustomers();

      alert("Backup restored successfully!");
    } catch (err) {
      console.error("Backup restore failed:", err);
      alert("Failed to restore backup: " + err.message);
    } finally {
      event.target.value = "";
    }
  };
  reader.readAsText(file);
}

// ==================== DAILY REPORTS ====================
async function loadReports() {
  const todayPrefix = new Date().toISOString().slice(0, 10);
  const allSales = [...(posStore.getSales() || [])].reverse();
  const todaySales = allSales.filter(s => String(s.created_at || "").startsWith(todayPrefix));
  const todaySaleIds = new Set(todaySales.map(s => s.id));

  const allItems = posStore.getSaleItems() || [];
  const todayItems = allItems.filter(i => todaySaleIds.has(i.sale_id));

  const products = typeof posStore.getProducts === "function" ? (posStore.getProducts() || []) : [];
  const productMap = new Map(products.map(p => [String(p.id), p]));

  const resolveVat = (item) => {
    const prod = productMap.get(String(item.product_id ?? item.id));
    const source = {
      vat_category: item.vat_category ?? item.tax_category ?? prod?.vat_category ?? prod?.tax_category,
      tax_rate: item.tax_rate ?? item.vat_rate ?? prod?.tax_rate ?? prod?.vat_rate
    };
    if (typeof getVatInfo === "function") return getVatInfo(source);
    const cat = String(source.vat_category || "").toLowerCase();
    if (cat === "exempt" || cat === "ex") return { code: "exempt", rate: 0 };
    if (cat === "zero" || cat === "0") return { code: "zero", rate: 0 };
    return { code: "standard", rate: 0.16 };
  };

  // Net ex-VAT revenue and VAT breakdown for today's sales
  let grossExVatToday = 0;
  let vat16CollectedToday = 0;
  let zeroRatedToday = 0;
  let exemptToday = 0;

  // Net profit using remaining (non-returned) quantities on ex-VAT prices
  let profit = 0;

  for (const item of todayItems) {
    const soldQty = Number(item.quantity || 0);
    const returnedQty = Number(item.returned_qty || 0);
    const netQty = Math.max(0, soldQty - returnedQty);

    const unitPrice = Number(item.unit_price ?? item.net_unit_price ?? 0);
    const costPrice = Number(item.cost_price || 0);
    const lineNet = Number(item.subtotal ?? unitPrice * soldQty);
    const vat = resolveVat(item);
    const lineVat = Number(item.line_vat ?? lineNet * vat.rate);

    grossExVatToday += lineNet;
    if (vat.code === "exempt") {
      exemptToday += lineNet;
    } else if (vat.code === "zero") {
      zeroRatedToday += lineNet;
    } else {
      vat16CollectedToday += lineVat;
    }

    profit += (unitPrice - costPrice) * netQty;
  }

  const refundedNetToday = todaySales.reduce((sum, s) => {
    if (s.refunded_net !== undefined) return sum + Number(s.refunded_net || 0);
    const grossRefund = Number(s.refunded_total || 0);
    // Fallback if an older sale only recorded refunded_total
    const saleLines = todayItems.filter(li => String(li.sale_id) === String(s.id));
    const saleNet = saleLines.reduce((a, b) => a + Number(b.subtotal ?? (Number(b.unit_price ?? 0) * Number(b.quantity || 0))), 0);
    const saleVat = saleLines.reduce((a, b) => a + Number(b.line_vat ?? (Number(b.subtotal ?? 0) * resolveVat(b).rate)), 0);
    const saleGross = saleNet + saleVat;
    return sum + (saleGross > 0 ? grossRefund * (saleNet / saleGross) : grossRefund);
  }, 0);

  const refundedVatToday = todaySales.reduce((sum, s) => sum + Number(s.refunded_vat || 0), 0);
  const returnsTotal = todaySales.reduce((sum, s) => sum + Number(s.refunded_total || 0), 0);

  const revenue = Math.max(0, grossExVatToday - refundedNetToday);
  const netVatPayable = Math.max(0, vat16CollectedToday - refundedVatToday);

  document.getElementById("rep-revenue").textContent = `KES ${revenue.toFixed(2)}`;
  document.getElementById("rep-profit").textContent = `KES ${profit.toFixed(2)}`;
  document.getElementById("rep-count").textContent = todaySales.length;

  const returnsEl = document.getElementById("rep-returns");
  if (returnsEl) {
    returnsEl.textContent = `KES ${returnsTotal.toFixed(2)}`;
  }

  const vatEl = document.getElementById("rep-vat");
  if (vatEl) {
    vatEl.textContent = `KES ${netVatPayable.toFixed(2)}`;
  }

  document.getElementById("sales-history-body").innerHTML = allSales.slice(0, 20).map(s => {
    const saleLines = allItems.filter(li => String(li.sale_id) === String(s.id));
    const computedGross = saleLines.reduce((sum, li) => {
      const lineNet = Number(li.subtotal ?? (Number(li.unit_price ?? li.net_unit_price ?? 0) * Number(li.quantity || 0)));
      const lineVat = Number(li.line_vat ?? lineNet * resolveVat(li).rate);
      return sum + lineNet + lineVat;
    }, 0);

    const gross = Number(s.total_amount ?? s.total ?? computedGross);
    const refunded = Number(s.refunded_total || 0);
    const net = Math.max(0, gross - refunded);
    const status = String(s.status || "").trim();
    const isReturned = refunded > 0 || /return/i.test(status);

    const badgeHtml = isReturned
      ? ` <span style="display:inline-block; margin-left:6px; padding:2px 6px; font-size:11px; border-radius:4px; background:#fef3c7; color:#92400e; font-weight:700;">${status || "Returned"}</span>`
      : "";

    return `
      <tr>
        <td class="mono">#${s.id}</td>
        <td>${new Date(s.created_at).toLocaleTimeString()}</td>
        <td style="text-transform:uppercase;">${s.payment_method}</td>
        <td class="mono">${s.transaction_ref}${badgeHtml}</td>
        <td style="font-weight:700;">
          KES ${net.toFixed(2)}
          ${refunded > 0 ? `<div style="font-size:11px; color:#dc2626; font-weight:500;">-${refunded.toFixed(2)} returned</div>` : ""}
        </td>
      </tr>
    `;
  }).join("");

  const returnsBody = document.getElementById("returns-history-body");
  if (returnsBody) {
    const saleMap = new Map(allSales.map(s => [String(s.id), s]));
    const returnedLines = allItems
      .filter(i => Number(i.returned_qty || 0) > 0)
      .slice()
      .reverse()
      .slice(0, 20);

    returnsBody.innerHTML = returnedLines.length
      ? returnedLines.map(li => {
          const s = saleMap.get(String(li.sale_id));
          const prod = productMap.get(String(li.product_id ?? li.id));
          const qty = Number(li.returned_qty || 0);
          const vat = resolveVat(li);
          const unitPrice = Number(li.unit_price ?? li.net_unit_price ?? 0);
          const fallbackRefund = Number((qty * unitPrice * (1 + vat.rate)).toFixed(2));
          const refund = li.refunded_net !== undefined || li.refunded_vat !== undefined
            ? Number(li.refunded_net || 0) + Number(li.refunded_vat || 0)
            : fallbackRefund;
          const when = s?.last_return_at ? new Date(s.last_return_at).toLocaleTimeString() : "-";
          const itemName = li.name || prod?.name || `Product #${li.product_id ?? ""}`;
          return `
            <tr>
              <td class="mono">#${li.sale_id}</td>
              <td>${itemName}</td>
              <td>${qty}</td>
              <td class="text-red">KES ${refund.toFixed(2)}</td>
              <td>${s?.last_return_by || s?.cashier_name || "Cashier"}</td>
              <td>${when}</td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="6" style="color:#64748b;">No returns recorded yet.</td></tr>`;
  }

  // Keep zero-rated and exempt totals accessible if you want to display a VAT breakdown card later
  window.skylarkDailyVatSummary = {
    date: todayPrefix,
    grossExVat: Number(grossExVatToday.toFixed(2)),
    refundedNet: Number(refundedNetToday.toFixed(2)),
    netRevenueExVat: Number(revenue.toFixed(2)),
    vat16Collected: Number(vat16CollectedToday.toFixed(2)),
    refundedVat: Number(refundedVatToday.toFixed(2)),
    netVatPayable: Number(netVatPayable.toFixed(2)),
    zeroRated: Number(zeroRatedToday.toFixed(2)),
    exempt: Number(exemptToday.toFixed(2))
  };
}

window.renderReports = loadReports;

// Automatically refreshes the active POS screen whenever Firebase receives an update
window.onDatabaseSync = function () {
  // 1. Always keep checkout product cards, stock badges, and customer dropdown fresh
  if (typeof renderCheckoutProducts === "function") renderCheckoutProducts();
  if (typeof populateCustomerDropdown === "function") populateCustomerDropdown();

  // 2. Refresh whichever management table is currently visible on screen
  if (typeof renderProductsTable === "function") renderProductsTable();
  if (typeof renderReports === "function") renderReports();
  if (typeof renderCustomersTable === "function") renderCustomersTable();
  if (typeof renderExpenses === "function") renderExpenses();
  if (typeof renderCommissions === "function") renderCommissions();
  if (typeof renderStaffTable === "function") renderStaffTable();
};

function checkFirebaseMpesaConfirmation() {
  if (!activeCheckoutRequestId) return;
  const payments = window.memoryCache?.mpesa_payments || {};
  const payment = payments[activeCheckoutRequestId];
  if (!payment) return;

  const statusEl = document.getElementById("mpesa-stk-status");
  const refInput = document.getElementById("transaction-ref");

  if (payment.resultCode === 0) {
    if (typeof mpesaPollTimer !== "undefined" && mpesaPollTimer) {
      clearInterval(mpesaPollTimer);
      mpesaPollTimer = null;
    }
    if (payment.mpesaReceiptNumber && refInput) {
      refInput.value = payment.mpesaReceiptNumber;
    }
    if (statusEl) {
      statusEl.style.color = "#166534";
      statusEl.innerHTML = `<strong>Paid!</strong> Receipt: <strong>${payment.mpesaReceiptNumber || "Confirmed"}</strong> (KES ${payment.amount ?? ""})`;
    }
    activeCheckoutRequestId = null;
  } else if (payment.resultCode !== undefined) {
    if (typeof mpesaPollTimer !== "undefined" && mpesaPollTimer) {
      clearInterval(mpesaPollTimer);
      mpesaPollTimer = null;
    }
    if (statusEl) {
      statusEl.style.color = "#dc2626";
      statusEl.textContent = `Not completed: ${payment.resultDesc || "Cancelled / Failed"}`;
    }
  }
}

const previousSyncAfterMpesa = window.onDatabaseSync;
window.onDatabaseSync = function () {
  if (typeof previousSyncAfterMpesa === "function") previousSyncAfterMpesa();
  checkFirebaseMpesaConfirmation();
};
