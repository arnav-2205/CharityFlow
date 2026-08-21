(function () {
  const { apiRequest, requireAuth } = window.CharityFlow;
  if (!requireAuth("user")) return;

  const container = document.getElementById("donationsContainer");
  const emptyState = document.getElementById("emptyState");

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
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function cardHtml(d) {
    const tags = (d.tags || [])
      .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
      .join("");

    const ngoInfo = d.claimedBy
      ? `<p class="desc"><strong>Claimed by:</strong> ${escapeHtml(
          d.claimedBy.organizationName
        )} &mdash; ${escapeHtml(d.claimedBy.phone || "")}</p>`
      : "";

    const image = d.imageUrl
      ? `<img src="${escapeHtml(d.imageUrl)}" alt="${escapeHtml(d.name)}" />`
      : "";

    const deleteBtn =
      d.status === "pending"
        ? `<button class="btn btn--danger btn--small" data-delete="${d._id}">Delete</button>`
        : "";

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
          ${ngoInfo}
          ${deleteBtn ? `<div class="card-actions">${deleteBtn}</div>` : ""}
        </div>
      </article>
    `;
  }

  async function load() {
    try {
      const donations = await apiRequest("/donations/mine", { auth: true });
      if (!Array.isArray(donations) || donations.length === 0) {
        container.innerHTML = "";
        emptyState.style.display = "block";
        return;
      }
      emptyState.style.display = "none";
      container.innerHTML = donations.map(cardHtml).join("");

      container.querySelectorAll("[data-delete]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!confirm("Delete this donation?")) return;
          try {
            await apiRequest(`/donations/${btn.dataset.delete}`, {
              method: "DELETE",
              auth: true,
            });
            await load();
          } catch (err) {
            alert(err.message);
          }
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="empty-state"><h3>Couldn't load donations</h3><p>${escapeHtml(
        err.message
      )}</p></div>`;
    }
  }

  load();
})();
