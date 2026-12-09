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
const STORAGE_KEY_PRODUCTS = "quickpos_products_v1";
const STORAGE_KEY_SALES = "quickpos_sales_v1";
const STORAGE_KEY_SALE_ITEMS = "quickpos_sale_items_v1";
const STORAGE_KEY_USERS = "quickpos_users_v1";

const DEFAULT_USERS = [
  { id: 1, name: "Admin", pin: "1234", role: "admin" },
  { id: 2, name: "Cashier 1", pin: "0000", role: "cashier" }
];

const DEFAULT_PRODUCTS = [
  { id: 1, barcode: "1001", name: "A4 Printing (B&W)", cost_price: 2, selling_price: 10, stock_quantity: 500 },
  { id: 2, barcode: "1002", name: "USB Flash Drive 16GB", cost_price: 450, selling_price: 750, stock_quantity: 15 }
];

const posStore = {
  getUsers() {
    const raw = localStorage.getItem(STORAGE_KEY_USERS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(DEFAULT_USERS));
      return [...DEFAULT_USERS];
    }
    return JSON.parse(raw);
  },
  saveUsers(list) {
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(list));
  },
  getProducts() {
    const raw = localStorage.getItem(STORAGE_KEY_PRODUCTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(DEFAULT_PRODUCTS));
      return [...DEFAULT_PRODUCTS];
    }
    return JSON.parse(raw);
  },
  saveProducts(list) {
    localStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(list));
  },
  getSales() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_SALES) || "[]");
  },
  saveSales(list) {
    localStorage.setItem(STORAGE_KEY_SALES, JSON.stringify(list));
  },
  getSaleItems() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_SALE_ITEMS) || "[]");
  },
  saveSaleItems(list) {
    localStorage.setItem(STORAGE_KEY_SALE_ITEMS, JSON.stringify(list));
  },
getExpenses() {
  return JSON.parse(localStorage.getItem("skylark_pos_expenses") || "[]");
},
saveExpenses(expenses) {
  localStorage.setItem("skylark_pos_expenses", JSON.stringify(expenses));
},
getCustomers() {
  return JSON.parse(localStorage.getItem("skylark_pos_customers") || "[]");
},
saveCustomers(customers) {
  localStorage.setItem("skylark_pos_customers", JSON.stringify(customers));
},
getInvoices() {
  return JSON.parse(localStorage.getItem("skylark_pos_invoices") || "[]");
},
saveInvoices(invoices) {
  localStorage.setItem("skylark_pos_invoices", JSON.stringify(invoices));
},
getCommissions() {
  return JSON.parse(localStorage.getItem("skylark_pos_commissions") || "[]");
},
saveCommissions(commissions) {
  localStorage.setItem("skylark_pos_commissions", JSON.stringify(commissions));
}
};

async function initDatabase() {
  posStore.getUsers();
  posStore.getProducts();
}
