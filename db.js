const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDoevPgYKWL4IZDbQ7nJioiMLf2yjs6LKI",
  authDomain: "skylark-africa-merchant.firebaseapp.com",
  databaseURL: "https://skylark-africa-merchant-default-rtdb.firebaseio.com",
  projectId: "skylark-africa-merchant",
  storageBucket: "skylark-africa-merchant.firebasestorage.app",
  messagingSenderId: "836845636656",
  appId: "1:836845636656:web:c247dec71d86097848f1f5",
  measurementId: "G-1GQC50TRWC"
};

// Initialize Firebase
firebase.initializeApp(FIREBASE_CONFIG);
const db = firebase.database();

const DEFAULT_USERS = [
  { id: 1, name: "Admin", pin: "1234", role: "admin" },
  { id: 2, name: "Cashier 1", pin: "0000", role: "cashier" }
];

const DEFAULT_PRODUCTS = [
  { id: 1, barcode: "1001", name: "A4 Printing (B&W)", cost_price: 2, selling_price: 10, stock_quantity: 500 },
  { id: 2, barcode: "1002", name: "USB Flash Drive 16GB", cost_price: 450, selling_price: 750, stock_quantity: 15 }
];

// Local memory cache so app.js works instantly without rewriting functions
const memoryCache = {
  users: [],
  products: [],
  returns: [],
  sales: [],
  sale_items: [],
  expenses: [],
  customers: [],
  suppliers: [],
  invoices: [],
  delivery_notes: [],
  commissions: []
};

function syncKey(key, list) {
  memoryCache[key] = list;
  db.ref("pos_data/" + key).set(list);
}

const posStore = {
  getUsers() {
    return memoryCache.users;
  },
  saveUsers(list) {
    syncKey("users", list);
  },
  getProducts() {
    return memoryCache.products;
  },
  saveProducts(list) {
    syncKey("products", list);
  },
  getSales() {
    return memoryCache.sales;
  },
  saveSales(list) {
    syncKey("sales", list);
  },
  getSaleItems() {
    return memoryCache.sale_items;
  },
  saveSaleItems(list) {
    syncKey("sale_items", list);
  },
  getReturns() { return memoryCache.returns; 
  },
  saveReturns(list) { syncKey("returns", list); 
  },
  getExpenses() {
    return memoryCache.expenses;
  },
  saveExpenses(expenses) {
    syncKey("expenses", expenses);
  },
  getCustomers() {
    return memoryCache.customers;
  },
  saveCustomers(customers) {
    syncKey("customers", customers);
  },
  getInvoices() {
    return memoryCache.invoices;
  },
  saveInvoices(invoices) {
    syncKey("invoices", invoices);
  },
  getDeliveryNotes() {
    return memoryCache.delivery_notes;
  },
  saveDeliveryNotes(deliveryNotes) {
    syncKey("delivery_notes", deliveryNotes);
  },
  getCommissions() {
    return memoryCache.commissions;
  },
  getSuppliers() {
  return memoryCache.suppliers;
},
saveSuppliers(suppliers) {
  syncKey("suppliers", suppliers);
},
  saveCommissions(commissions) {
    syncKey("commissions", commissions);
  }
};

// Loads cloud data before app starts & listens for live updates from other devices
async function initDatabase() {
  const snapshot = await db.ref("pos_data").once("value");
  const data = snapshot.val() || {};

  memoryCache.users = data.users || [...DEFAULT_USERS];
  memoryCache.products = data.products || [...DEFAULT_PRODUCTS];
  memoryCache.returns = data.returns || [];
  memoryCache.sales = data.sales || [];
  memoryCache.sale_items = data.sale_items || [];
  memoryCache.expenses = data.expenses || [];
  memoryCache.customers = data.customers || [];
  memoryCache.invoices = data.invoices || [];
  memoryCache.delivery_notes = data.delivery_notes || [];
  memoryCache.suppliers = data.suppliers || [];
  memoryCache.commissions = data.commissions || [];
  memoryCache.mpesa_payments = data.mpesa_payments || {};

  // Save defaults to Firebase if this is the very first run
  if (!data.users) syncKey("users", memoryCache.users);
  if (!data.products) syncKey("products", memoryCache.products);

  // Keep memoryCache updated automatically when another device makes a sale or edit
  db.ref("pos_data").on("value", (liveSnap) => {
    const liveData = liveSnap.val() || {};
    memoryCache.users = liveData.users || [];
    memoryCache.products = liveData.products || [];
    memoryCache.returns = liveData.returns || [];
    memoryCache.sales = liveData.sales || [];
    memoryCache.sale_items = liveData.sale_items || [];
    memoryCache.expenses = liveData.expenses || [];
    memoryCache.customers = liveData.customers || [];
    memoryCache.invoices = liveData.invoices || [];
    memoryCache.delivery_notes = liveData.delivery_notes || [];
    memoryCache.commissions = liveData.commissions || [];
    memoryCache.suppliers = liveData.suppliers || [];
    memoryCache.mpesa_payments = liveData.mpesa_payments || {};

    if (typeof window.onDatabaseSync === "function") {
      window.onDatabaseSync();
    }
  });
}
