const saveSession = (payload) => {
  localStorage.setItem("ttm_token", payload.token);
  localStorage.setItem("ttm_user", JSON.stringify(payload.user));
};

const redirectAfterAuth = () => {
  window.location.href = "./dashboard.html";
};
