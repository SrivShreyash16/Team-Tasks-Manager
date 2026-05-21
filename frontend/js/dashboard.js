document.addEventListener("DOMContentLoaded", async () => {
  const user = requireAuth();
  if (!user) return;

  setNavbar("dashboard");

  try {
    showMessage("dashboardMessage", "Loading dashboard...");
    const { data } = await api.get("/tasks/dashboard/stats");

    document.getElementById("totalTasks").textContent = data.totalTasks;
    document.getElementById("completedTasks").textContent = data.completedTasks;
    document.getElementById("pendingTasks").textContent = data.pendingTasks;
    document.getElementById("overdueTasks").textContent = data.overdueTasks;

    const recentTasksEl = document.getElementById("recentTasks");
    recentTasksEl.innerHTML = data.recentTasks.length
      ? data.recentTasks.map((task) => renderTaskCard(task, user.role)).join("")
      : '<div class="empty-state">No recent tasks yet.</div>';

    attachMemberStatusHandlers();
    clearMessage("dashboardMessage");
  } catch (error) {
    showMessage("dashboardMessage", error.response?.data?.message || "Unable to load dashboard", "error");
  }
});

const attachMemberStatusHandlers = () => {
  document.querySelectorAll("[data-save-status]").forEach((button) => {
    button.addEventListener("click", async () => {
      const taskId = button.dataset.saveStatus;
      const statusInput = document.querySelector(`[data-task-status="${taskId}"]`);

      try {
        button.disabled = true;
        await api.put(`/tasks/${taskId}`, { status: statusInput.value });
        showMessage("dashboardMessage", "Task status updated", "success");
      } catch (error) {
        showMessage("dashboardMessage", error.response?.data?.message || "Failed to update status", "error");
      } finally {
        button.disabled = false;
      }
    });
  });
};
