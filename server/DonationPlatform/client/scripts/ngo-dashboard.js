(function () {
  const { apiRequest, requireAuth } = window.CharityFlow;
  if (!requireAuth("ngo")) return;

  const container = document.getElementById("donationsContainer");
  const emptyState = document.getElementById("emptyState");
  const viewToggle = document.getElementById("viewToggle");
  const filterBar = document.getElementById("filterBar");
  const filterCategory = document.getElementById("filterCategory");
  const filterLocation = document.getElementById("filterLocation");
  const filterTag = document.getElementById("filterTag");

  let currentView = "available";

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(iso) {
    if (!iso) return "";
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function donorBlock(donor) {
    if (!donor) return "";
    return `
      <p class="desc"><strong>Donor:</strong> ${escapeHtml(donor.name)}
      ${donor.phone ? ` &middot; ${escapeHtml(donor.phone)}` : ""}
      ${donor.email ? ` &middot; ${escapeHtml(donor.email)}` : ""}</p>
    `;
  }

  function actionsHtml(d, view) {
    if (view === "available") {
      return `
        <button class="btn btn--accent btn--small" data-action="accepted" data-id="${d._id}">Accept</button>
        <button class="btn btn--danger btn--small" data-action="rejected" data-id="${d._id}">Not a fit</button>
      `;
    }
    if (d.status === "accepted") {
      return `
        <button class="btn btn--accent btn--small" data-action="completed" data-id="${d._id}">Mark completed</button>
        <button class="btn btn--danger btn--small" data-action="rejected" data-id="${d._id}">Release</button>
      `;
    }
    return "";
  }

  function cardHtml(d, view) {
    const tags = (d.tags || [])
      .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
      .join("");
    const image = d.imageUrl
      ? `<img src="${escapeHtml(d.imageUrl)}" alt="${escapeHtml(d.name)}" />`
      : "";

    const actions = actionsHtml(d, view);
    return `
      <article class="donation-card">
        ${image}
        <div class="card-body">
          <h3>${escapeHtml(d.name)}</h3>
          <div class="donation-meta">
            <span class="badge ${escapeHtml(d.status)}">${escapeHtml(d.status)}</span>
            <span>${escapeHtml(d.category)}</span>
            <span class="dot">&middot;</span>
            <span>${escapeHtml(d.location)}</span>
            <span class="dot">&middot;</span>
            <span>${formatDate(d.createdAt)}</span>
          </div>
          <p class="desc">${escapeHtml(d.description)}</p>
          ${tags ? `<div class="donation-meta">${tags}</div>` : ""}
          ${donorBlock(d.donor)}
          ${actions ? `<div class="card-actions">${actions}</div>` : ""}
        </div>
      </article>
    `;
  }

  async function load() {
    let path;
    if (currentView === "available") {
      const params = new URLSearchParams();
      if (filterCategory.value) params.set("category", filterCategory.value);
      if (filterLocation.value) params.set("location", filterLocation.value);
      if (filterTag.value) params.set("tag", filterTag.value);
      const qs = params.toString();
      path = `/donations/available${qs ? `?${qs}` : ""}`;
      filterBar.style.display = "grid";
    } else {
      path = `/donations/ngo`;
      filterBar.style.display = "none";
    }

    container.innerHTML = `<div class="empty-state">Loading...</div>`;
    try {
      const items = await apiRequest(path, { auth: true });
      if (!Array.isArray(items) || items.length === 0) {
        container.innerHTML = "";
        emptyState.style.display = "block";
        return;
      }
      emptyState.style.display = "none";
      container.innerHTML = items.map((i) => cardHtml(i, currentView)).join("");

      container.querySelectorAll("[data-action]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.dataset.id;
          const status = btn.dataset.action;
          const confirmMsg =
            status === "rejected"
              ? "Release this donation back to the pool?"
              : status === "completed"
              ? "Mark this donation as completed?"
              : "Accept this donation?";
          if (!confirm(confirmMsg)) return;
          try {
            await apiRequest(`/donations/${id}/status`, {
              method: "PATCH",
              body: { status },
              auth: true,
            });
            await load();
          } catch (err) {
            alert(err.message);
          }
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="empty-state"><h3>Couldn't load</h3><p>${escapeHtml(
        err.message
      )}</p></div>`;
    }
  }

  viewToggle.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      viewToggle.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentView = btn.dataset.view;
      load();
    });
  });

  [filterCategory, filterLocation, filterTag].forEach((el) => {
    el.addEventListener("change", () => currentView === "available" && load());
    if (el.tagName === "INPUT") {
      let t;
      el.addEventListener("input", () => {
        clearTimeout(t);
        t = setTimeout(() => currentView === "available" && load(), 300);
      });
    }
  });

  load();
})();
