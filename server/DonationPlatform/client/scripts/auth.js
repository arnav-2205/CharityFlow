(function () {
  const { apiRequest, auth, showMessage } = window.CharityFlow;

  function redirectAfterAuth(role) {
    window.location.href = role === "ngo" ? "ngo-dashboard.html" : "dashboard.html";
  }

  // ----- Login -----
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    let selectedRole = "user";
    const toggle = document.getElementById("roleToggle");
    if (toggle) {
      toggle.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
          toggle
            .querySelectorAll("button")
            .forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          selectedRole = btn.dataset.role;
        });
      });
    }

    const responseEl = document.getElementById("response");
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      showMessage(responseEl, "Signing you in...", "info");
      try {
        const data = await apiRequest("/auth/login", {
          method: "POST",
          body: {
            email: document.getElementById("loginEmail").value,
            password: document.getElementById("loginPassword").value,
            role: selectedRole,
          },
        });
        auth.save(data);
        showMessage(responseEl, "Login successful!", "success");
        setTimeout(() => redirectAfterAuth(data.role), 400);
      } catch (err) {
        showMessage(responseEl, err.message, "error");
      }
    });
  }

  // ----- Donor registration -----
  const donorForm = document.getElementById("userRegisterForm");
  if (donorForm) {
    const responseEl = document.getElementById("response");
    donorForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      showMessage(responseEl, "Creating your account...", "info");
      try {
        const data = await apiRequest("/auth/register/user", {
          method: "POST",
          body: {
            name: document.getElementById("userName").value,
            email: document.getElementById("userEmail").value,
            phone: document.getElementById("userPhone").value,
            password: document.getElementById("userPassword").value,
            dropOffLocation: document.getElementById("userLocation").value,
          },
        });
        auth.save(data);
        showMessage(responseEl, "Account created!", "success");
        setTimeout(() => redirectAfterAuth(data.role), 400);
      } catch (err) {
        showMessage(responseEl, err.message, "error");
      }
    });
  }

  // ----- NGO registration -----
  const ngoForm = document.getElementById("ngoRegisterForm");
  if (ngoForm) {
    const responseEl = document.getElementById("response");
    ngoForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      showMessage(responseEl, "Creating your NGO account...", "info");
      try {
        const data = await apiRequest("/auth/register/ngo", {
          method: "POST",
          body: {
            organizationName: document.getElementById("ngoName").value,
            email: document.getElementById("ngoEmail").value,
            phone: document.getElementById("ngoPhone").value,
            password: document.getElementById("ngoPassword").value,
            address: document.getElementById("ngoAddress").value,
          },
        });
        auth.save(data);
        showMessage(responseEl, "NGO account created!", "success");
        setTimeout(() => redirectAfterAuth(data.role), 400);
      } catch (err) {
        showMessage(responseEl, err.message, "error");
      }
    });
  }
})();
