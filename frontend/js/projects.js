let projectMembers = [];

document.addEventListener("DOMContentLoaded", async () => {
  const user = requireAuth();
  if (!user) return;

  setNavbar("projects");
  toggleAdminOnly(user.role === "admin");

  document.getElementById("openProjectModalBtn")?.addEventListener("click", () => toggleModal("projectModal", true));
  document.getElementById("closeProjectModalBtn")?.addEventListener("click", () => toggleModal("projectModal", false));
  document.getElementById("projectForm")?.addEventListener("submit", submitProjectForm);

  await Promise.all([loadProjects(), loadUsersIfAdmin(user.role)]);
});

const toggleAdminOnly = (isAdmin) => {
  const adminElements = document.querySelectorAll("[data-admin-only]");
  adminElements.forEach((el) => {
    if (!isAdmin) {
      el.classList.add("hide");
    }
  });
};

const toggleModal = (modalId, show) => {
  document.getElementById(modalId).classList.toggle("show", show);
};

const loadProjects = async () => {
  try {
    showMessage("projectsMessage", "Loading projects...");
    const { data } = await api.get("/projects");
    const listEl = document.getElementById("projectsList");

    listEl.innerHTML = data.length
      ? data
          .map(
            (project) => `
          <div class="project-item">
            <div class="project-top">
              <div>
                <p class="project-title">${project.title}</p>
                <div class="muted">${project.description}</div>
              </div>
              <a class="button-secondary" href="./project-details.html?id=${project._id}">Open</a>
            </div>
            <div class="meta-row">
              <span class="muted">Members: ${project.members.length}</span>
              <span class="muted">Created by: ${project.createdBy?.name || "N/A"}</span>
            </div>
          </div>
        `
          )
          .join("")
      : '<div class="empty-state">No projects found yet.</div>';

    clearMessage("projectsMessage");
  } catch (error) {
    showMessage("projectsMessage", error.response?.data?.message || "Unable to load projects", "error");
  }
};

const loadUsersIfAdmin = async (role) => {
  if (role !== "admin") return;

  try {
    const { data } = await api.get("/users");
    projectMembers = data;

    document.getElementById("projectMembers").innerHTML = data
      .map(
        (user) => `
        <label class="checkbox-item">
          <input type="checkbox" name="members" value="${user._id}" />
          <span>${user.name} (${user.role})</span>
        </label>
      `
      )
      .join("");
  } catch (error) {
    showMessage("projectsMessage", error.response?.data?.message || "Unable to load team members", "error");
  }
};

const submitProjectForm = async (event) => {
  event.preventDefault();
  const submitBtn = document.getElementById("saveProjectBtn");
  clearMessage("projectFormMessage");
  setButtonLoading(submitBtn, true, "Create Project");

  try {
    const form = document.getElementById("projectForm");
    const formData = new FormData(form);
    const members = formData.getAll("members");
    const payload = {
      title: formData.get("title"),
      description: formData.get("description"),
      members
    };

    await api.post("/projects", payload);
    form.reset();
    toggleModal("projectModal", false);
    showMessage("projectsMessage", "Project created successfully", "success");
    await loadProjects();
  } catch (error) {
    showMessage("projectFormMessage", error.response?.data?.message || "Failed to create project", "error");
  } finally {
    setButtonLoading(submitBtn, false, "Create Project");
  }
};
