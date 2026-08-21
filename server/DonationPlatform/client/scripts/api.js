// Shared API helpers for the CharityFlow frontend.
const API_BASE = `${window.location.origin}/api`;

const auth = {
  get token() {
    return localStorage.getItem("cf_token");
  },
  get role() {
    return localStorage.getItem("cf_role");
  },
  get user() {
    try {
      return JSON.parse(localStorage.getItem("cf_user") || "null");
    } catch {
      return null;
    }
  },
  save({ token, role, user }) {
    if (token) localStorage.setItem("cf_token", token);
    if (role) localStorage.setItem("cf_role", role);
    if (user) localStorage.setItem("cf_user", JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem("cf_token");
    localStorage.removeItem("cf_role");
    localStorage.removeItem("cf_user");
  },
  isLoggedIn() {
    return Boolean(this.token);
  },
};

async function apiRequest(path, { method = "GET", body, formData, auth: needsAuth = false } = {}) {
  const headers = {};
  if (needsAuth && auth.token) headers["Authorization"] = `Bearer ${auth.token}`;

  let fetchBody;
  if (formData) {
    fetchBody = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    fetchBody = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: fetchBody,
  });

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { msg: text };
    }
  }

  if (!res.ok) {
    const msg = (data && data.msg) || `Request failed (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function requireAuth(expectedRole) {
  if (!auth.isLoggedIn()) {
    window.location.href = "login.html";
    return false;
  }
  if (expectedRole && auth.role !== expectedRole) {
    alert(`This page is for ${expectedRole} accounts. Redirecting.`);
    window.location.href = auth.role === "ngo" ? "ngo-dashboard.html" : "dashboard.html";
    return false;
  }
  return true;
}

function showMessage(el, text, type = "info") {
  if (!el) return;
  el.textContent = text;
  el.classList.remove("success", "error", "info");
  el.classList.add(type);
}

window.CharityFlow = { API_BASE, auth, apiRequest, requireAuth, showMessage };
