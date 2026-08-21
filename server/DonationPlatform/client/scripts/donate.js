(function () {
  const { apiRequest, requireAuth, showMessage, auth } = window.CharityFlow;
  if (!requireAuth("user")) return;

  const form = document.getElementById("donationForm");
  const responseEl = document.getElementById("donationResponse");
  if (!form) return;

  // Prefill location from saved profile as a placeholder hint.
  const savedUser = auth.user;
  const locEl = document.getElementById("itemLocation");
  if (savedUser && savedUser.dropOffLocation && locEl) {
    locEl.placeholder = `Defaults to ${savedUser.dropOffLocation}`;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMessage(responseEl, "Submitting your donation...", "info");

    const formData = new FormData();
    formData.append("name", document.getElementById("itemName").value);
    formData.append("description", document.getElementById("itemDescription").value);
    formData.append("category", document.getElementById("itemCategory").value);
    formData.append("tags", document.getElementById("itemTags").value);
    const locValue = document.getElementById("itemLocation").value;
    if (locValue) formData.append("location", locValue);

    const file = document.getElementById("itemImage").files[0];
    if (file) formData.append("image", file);

    try {
      await apiRequest("/donations", {
        method: "POST",
        formData,
        auth: true,
      });
      showMessage(responseEl, "Donation submitted! Redirecting to your dashboard...", "success");
      form.reset();
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 900);
    } catch (err) {
      showMessage(responseEl, err.message, "error");
    }
  });
})();
