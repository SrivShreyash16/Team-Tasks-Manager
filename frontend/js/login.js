document.addEventListener("DOMContentLoaded", () => {
  const existingUser = getCurrentUser();
  if (existingUser) {
    redirectAfterAuth();
    return;
  }

  const form = document.getElementById("loginForm");
  const submitBtn = document.getElementById("loginBtn");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearMessage("formMessage");
    setButtonLoading(submitBtn, true, "Login");

    try {
      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
      const { data } = await api.post("/auth/login", payload);
      saveSession(data);
      redirectAfterAuth();
    } catch (error) {
      showMessage("formMessage", error.response?.data?.message || "Login failed", "error");
    } finally {
      setButtonLoading(submitBtn, false, "Login");
    }
  });
});
