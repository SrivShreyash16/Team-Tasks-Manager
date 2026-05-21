let currentUser;
let currentProjectId;
let projectMembers = [];

document.addEventListener("DOMContentLoaded", async () => {
  currentUser = requireAuth();
  if (!currentUser) return;

  setNavbar("projects");

  const params = new URLSearchParams(window.location.search);
  currentProjectId = params.get("id");

  if (!currentProjectId) {
    showMessage("projectMessage", "Project id is missing", "error");
    return;
  }

  document.getElementById("openTaskModalBtn")?.addEventListener("click", () => toggleTaskModal(true));
  document.getElementById("closeTaskModalBtn")?.addEventListener("click", () => toggleTaskModal(false));
  document.getElementById("taskForm")?.addEventListener("submit", submitTaskForm);

  if (currentUser.role !== "admin") {
    document.querySelectorAll("[data-admin-only]").forEach((el) => el.classList.add("hide"));
  }

  await loadProjectScreen();
});

const toggleTaskModal = (show) => {
  document.getElementById("taskModal").classList.toggle("show", show);
};

const loadProjectScreen = async () => {
  try {
    showMessage("projectMessage", "Loading project...");
    const [projectResponse, tasksResponse] = await Promise.all([
      api.get(`/projects/${currentProjectId}`),
      api.get(`/tasks/project/${currentProjectId}`)
    ]);

    const project = projectResponse.data;
    projectMembers = project.members || [];

    document.getElementById("projectTitle").textContent = project.title;
    document.getElementById("projectDescription").textContent = project.description;
    document.getElementById("projectMembersCount").textContent = project.members.length;
    document.getElementById("projectTaskCount").textContent = project.taskCount;
    document.getElementById("memberList").innerHTML = project.members
      .map((member) => `<div class="project-item">${member.name} <span class="muted">(${member.role})</span></div>`)
      .join("");

    const assigneeSelect = document.getElementById("assignedTo");
    assigneeSelect.innerHTML = projectMembers
      .map((member) => `<option value="${member._id}">${member.name} (${member.role})</option>`)
      .join("");

    renderTasks(tasksResponse.data);
    clearMessage("projectMessage");
  } catch (error) {
    showMessage("projectMessage", error.response?.data?.message || "Unable to load project", "error");
  }
};

const renderTasks = (tasks) => {
  const taskList = document.getElementById("tasksList");

  taskList.innerHTML = tasks.length
    ? tasks
        .map(
          (task) => `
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
            <span class="muted">Assignee: ${task.assignedTo?.name || "N/A"}</span>
            <span class="muted">Due: ${formatDate(task.dueDate)}</span>
            ${isOverdue(task) ? '<span class="badge high">overdue</span>' : ""}
          </div>
          ${
            currentUser.role === "admin"
              ? `
              <div class="actions-row">
                <button class="button-danger" data-delete-task="${task._id}">Delete</button>
              </div>
            `
              : `
              <div class="actions-row">
                <select data-task-status="${task._id}">
                  <option value="pending" ${task.status === "pending" ? "selected" : ""}>Pending</option>
                  <option value="in-progress" ${task.status === "in-progress" ? "selected" : ""}>In Progress</option>
                  <option value="completed" ${task.status === "completed" ? "selected" : ""}>Completed</option>
                </select>
                <button class="button" data-update-task="${task._id}">Save Status</button>
              </div>
            `
          }
        </div>
      `
        )
        .join("")
    : '<div class="empty-state">No tasks found for this project.</div>';

  bindTaskActions();
};

const bindTaskActions = () => {
  document.querySelectorAll("[data-delete-task]").forEach((button) => {
    button.addEventListener("click", async () => {
      const confirmed = window.confirm("Delete this task?");
      if (!confirmed) return;

      try {
        await api.delete(`/tasks/${button.dataset.deleteTask}`);
        showMessage("projectMessage", "Task deleted", "success");
        await loadProjectScreen();
      } catch (error) {
        showMessage("projectMessage", error.response?.data?.message || "Failed to delete task", "error");
      }
    });
  });

  document.querySelectorAll("[data-update-task]").forEach((button) => {
    button.addEventListener("click", async () => {
      const taskId = button.dataset.updateTask;
      const status = document.querySelector(`[data-task-status="${taskId}"]`).value;

      try {
        await api.put(`/tasks/${taskId}`, { status });
        showMessage("projectMessage", "Task status updated", "success");
        await loadProjectScreen();
      } catch (error) {
        showMessage("projectMessage", error.response?.data?.message || "Failed to update task status", "error");
      }
    });
  });
};

const submitTaskForm = async (event) => {
  event.preventDefault();
  const submitBtn = document.getElementById("saveTaskBtn");
  clearMessage("taskFormMessage");
  setButtonLoading(submitBtn, true, "Create Task");

  try {
    const form = document.getElementById("taskForm");
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    payload.projectId = currentProjectId;

    await api.post("/tasks", payload);
    form.reset();
    toggleTaskModal(false);
    showMessage("projectMessage", "Task created successfully", "success");
    await loadProjectScreen();
  } catch (error) {
    showMessage("taskFormMessage", error.response?.data?.message || "Failed to create task", "error");
  } finally {
    setButtonLoading(submitBtn, false, "Create Task");
  }
};
