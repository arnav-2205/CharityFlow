// Renders the shared top navigation on every page.
(function renderNav() {
  const { auth } = window.CharityFlow;
  const host = document.querySelector("[data-nav]");
  if (!host) return;

  const isLoggedIn = auth.isLoggedIn();
  const role = auth.role;
  const user = auth.user;

  const displayName = user
    ? role === "ngo"
      ? user.organizationName
      : user.name
    : "";

  const donorLinks = `
    <a href="donate.html">Donate</a>
    <a href="dashboard.html">My Donations</a>
  `;
  const ngoLinks = `
    <a href="ngo-dashboard.html">Find Donations</a>
  `;

  const authButtons = isLoggedIn
    ? `
      <span class="nav-user">Hi, ${escapeHtml(displayName || "there")}</span>
      <button type="button" class="nav-btn" id="cfLogoutBtn">Logout</button>
    `
    : `
      <a class="nav-btn nav-btn--ghost" href="login.html">Login</a>
      <a class="nav-btn" href="register.html">Register</a>
    `;

  host.innerHTML = `
    <div class="nav-inner">
      <a class="nav-brand" href="index.html">CharityFlow</a>
      <nav class="nav-links">
        <a href="index.html">Home</a>
        ${isLoggedIn ? (role === "ngo" ? ngoLinks : donorLinks) : ""}
        ${authButtons}
      </nav>
    </div>
  `;

  const logoutBtn = document.getElementById("cfLogoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      auth.clear();
      window.location.href = "index.html";
    });
  }
})();

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
