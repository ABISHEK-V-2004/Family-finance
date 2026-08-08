import { get, post, put } from "./apiClient";

export const authApi = {
  login: (payload) => post("/api/auth/login", payload),
  register: (payload) => post("/api/auth/register", payload),
};

export const familyApi = {
  list: () => get("/api/family/members"),
  create: (payload) => post("/api/family/members", payload),
  update: (id, payload) => put(`/api/family/members/${id}`, payload),
};

export const transactionApi = {
  listIncome: () => get("/api/transactions/income"),
  listExpense: () => get("/api/transactions/expense"),
  addIncome: (payload) => post("/api/transactions/income", payload),
  addExpense: (payload) => post("/api/transactions/expense", payload),
};

export const financeApi = {
  addSaving: (payload) => post("/api/finance/saving", payload),
  addPawnGold: (payload) => post("/api/finance/pawn-gold", payload),
  listSavings: (familyId) => get("/api/finance/saving", { familyId }),
  listPawnGold: (familyId) => get("/api/finance/pawn-gold", { familyId }),
  summary: (familyId) => get("/api/finance/summary", { familyId }),
};

export const loanApi = {
  create: (payload) => post("/api/loans", payload),
  list: (familyId) => get("/api/loans", { familyId }),
  get: (id) => get(`/api/loans/${id}`),
  pay: (id, amount) => post(`/api/loans/${id}/payments`, { amount }),
  payments: (id) => get(`/api/loans/${id}/payments`),
  summary: (familyId) => get("/api/loans/summary", { familyId }),
};

export const reportApi = {
  dashboard: (familyId) => get("/api/reports/dashboard", { familyId }),
  monthlyReport: (familyId) => get("/api/reports/monthly", { familyId }),
};
