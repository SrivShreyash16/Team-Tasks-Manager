const express = require("express");
const { getProjects, createProject, getProjectById } = require("../controllers/projectController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

router.route("/").get(protect, getProjects).post(protect, authorize("admin"), createProject);
router.get("/:id", protect, getProjectById);

module.exports = router;
