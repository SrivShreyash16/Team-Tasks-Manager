const getCurrentUser = () => {
  const rawUser = localStorage.getItem("ttm_user");
  return rawUser ? JSON.parse(rawUser) : null;
};

const requireAuth = () => {
  const token = localStorage.getItem("ttm_token");
  const user = getCurrentUser();

  if (!token || !user) {
    window.location.href = "./login.html";
    return null;
  }

  return user;
};

const logout = () => {
  localStorage.removeItem("ttm_token");
  localStorage.removeItem("ttm_user");
  window.location.href = "./login.html";
};

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });

const isOverdue = (task) => new Date(task.dueDate) < new Date() && task.status !== "completed";

const showMessage = (elementId, message, type = "") => {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.className = `message ${type}`.trim();
  el.textContent = message;
  el.classList.remove("hide");
};

const clearMessage = (elementId) => {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = "";
  el.className = "message hide";
};

const setButtonLoading = (button, loading, label = "Submit") => {
  if (!button) return;
  button.disabled = loading;
  button.textContent = loading ? "Please wait..." : label;
};

const setNavbar = (activePage) => {
  const user = requireAuth();
  if (!user) return;

  const navbar = document.getElementById("navbar");
  if (!navbar) return;

  navbar.innerHTML = `
    <div class="nav-links">
      <a class="brand" href="./dashboard.html">
        <span class="brand-badge">TT</span>
        <div>
          <strong>Team Task Manager</strong>
        </div>
      </a>
      <a class="nav-link ${activePage === "dashboard" ? "active" : ""}" href="./dashboard.html">Dashboard</a>
      <a class="nav-link ${activePage === "projects" ? "active" : ""}" href="./projects.html">Projects</a>
    </div>
    <div class="nav-actions">
      <span class="muted">${user.name} (${user.role})</span>
      <button id="logoutBtn" class="button-secondary">Logout</button>
    </div>
  `;

  document.getElementById("logoutBtn").addEventListener("click", logout);
};

const renderTaskCard = (task, userRole) => {
  const canUpdateStatus = userRole === "member";

  return `
    <div class="task-item">
      <div class="task-top">
        <div>
          <p class="task-title">${task.title}</p>
          <div class="muted">${task.description}</div>
        </div>
        <span class="badge ${task.status}">${task.status}</span>
      </div>
      <div class="meta-row">
        <span class="badge ${task.priority}">${task.priority} priority</span>
        <span class="muted">Project: ${task.projectId?.title || "N/A"}</span>
        <span class="muted">Assignee: ${task.assignedTo?.name || "Unassigned"}</span>
        <span class="muted">Due: ${formatDate(task.dueDate)}</span>
        ${isOverdue(task) ? '<span class="badge high">overdue</span>' : ""}
      </div>
      ${
        canUpdateStatus
          ? `
        <div class="actions-row">
          <select data-task-status="${task._id}">
            <option value="pending" ${task.status === "pending" ? "selected" : ""}>Pending</option>
            <option value="in-progress" ${task.status === "in-progress" ? "selected" : ""}>In Progress</option>
            <option value="completed" ${task.status === "completed" ? "selected" : ""}>Completed</option>
          </select>
          <button class="button" data-save-status="${task._id}">Update Status</button>
        </div>
      `
          : ""
      }
    </div>
  `;
};
