document.addEventListener("DOMContentLoaded", () => {
  const existingUser = getCurrentUser();
  if (existingUser) {
    redirectAfterAuth();
    return;
  }

  const form = document.getElementById("signupForm");
  const submitBtn = document.getElementById("signupBtn");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearMessage("formMessage");
    setButtonLoading(submitBtn, true, "Create Account");

    try {
      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
      const { data } = await api.post("/auth/signup", payload);
      saveSession(data);
      redirectAfterAuth();
    } catch (error) {
      showMessage("formMessage", error.response?.data?.message || "Signup failed", "error");
    } finally {
      setButtonLoading(submitBtn, false, "Create Account");
    }
  });
});
