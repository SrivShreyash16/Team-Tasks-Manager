const express = require("express");
const {
  createTask,
  getTasksByProject,
  updateTask,
  deleteTask,
  getDashboardStats
} = require("../controllers/taskController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/dashboard/stats", protect, getDashboardStats);
router.post("/", protect, authorize("admin"), createTask);
router.get("/project/:projectId", protect, getTasksByProject);
router.put("/:id", protect, updateTask);
router.delete("/:id", protect, authorize("admin"), deleteTask);

module.exports = router;
