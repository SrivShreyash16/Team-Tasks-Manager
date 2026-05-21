const mongoose = require("mongoose");
const Task = require("../models/Task");
const Project = require("../models/Project");
const asyncHandler = require("../middleware/asyncHandler");

const validateObjectId = (id, message) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const error = new Error(message);
    error.statusCode = 400;
    throw error;
  }
};

const allowedStatuses = ["pending", "in-progress", "completed"];
const allowedPriorities = ["low", "medium", "high"];

const isValidDate = (value) => !Number.isNaN(new Date(value).getTime());

const ensureProjectAccess = async (projectId, user) => {
  const project = await Project.findById(projectId);

  if (!project) {
    const error = new Error("Project not found");
    error.statusCode = 404;
    throw error;
  }

  const isAllowed =
    user.role === "admin" ||
    project.createdBy.toString() === user._id.toString() ||
    project.members.map(String).includes(user._id.toString());

  if (!isAllowed) {
    const error = new Error("Access denied for this project");
    error.statusCode = 403;
    throw error;
  }

  return project;
};

const hasTaskAccess = (task, user, project) =>
  user.role === "admin" ||
  task.assignedTo.toString() === user._id.toString() ||
  project.createdBy.toString() === user._id.toString() ||
  project.members.map(String).includes(user._id.toString());

const createTask = asyncHandler(async (req, res) => {
  const { title, description, status, priority, assignedTo, projectId, dueDate } = req.body;
  const cleanTitle = String(title || "").trim();
  const cleanDescription = String(description || "").trim();
  const cleanStatus = status || "pending";
  const cleanPriority = priority || "medium";

  if (!cleanTitle || !cleanDescription || !assignedTo || !projectId || !dueDate) {
    res.status(400);
    throw new Error("Title, description, assigned user, project, and due date are required");
  }

  if (!allowedStatuses.includes(cleanStatus)) {
    res.status(400);
    throw new Error("Invalid task status");
  }

  if (!allowedPriorities.includes(cleanPriority)) {
    res.status(400);
    throw new Error("Invalid task priority");
  }

  if (!isValidDate(dueDate)) {
    res.status(400);
    throw new Error("Invalid due date");
  }

  validateObjectId(assignedTo, "Invalid assigned user id");
  validateObjectId(projectId, "Invalid project id");

  const project = await ensureProjectAccess(projectId, req.user);

  if (!project.members.map(String).includes(String(assignedTo))) {
    res.status(400);
    throw new Error("Assigned user must be part of the project");
  }

  const task = await Task.create({
    title: cleanTitle,
    description: cleanDescription,
    status: cleanStatus,
    priority: cleanPriority,
    assignedTo,
    projectId,
    dueDate
  });

  const populatedTask = await Task.findById(task._id)
    .populate("assignedTo", "name email role")
    .populate("projectId", "title");

  res.status(201).json(populatedTask);
});

const getTasksByProject = asyncHandler(async (req, res) => {
  validateObjectId(req.params.projectId, "Invalid project id");
  await ensureProjectAccess(req.params.projectId, req.user);

  const filter = { projectId: req.params.projectId };

  if (req.user.role === "member") {
    filter.assignedTo = req.user._id;
  }

  const tasks = await Task.find(filter)
    .populate("assignedTo", "name email role")
    .populate("projectId", "title")
    .sort({ dueDate: 1, createdAt: -1 });

  res.json(tasks);
});

const updateTask = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id, "Invalid task id");

  const task = await Task.findById(req.params.id);

  if (!task) {
    res.status(404);
    throw new Error("Task not found");
  }

  const project = await ensureProjectAccess(task.projectId, req.user);

  if (!hasTaskAccess(task, req.user, project)) {
    return res.status(403).json({ message: "Access denied for this task" });
  }

  if (req.user.role === "member") {
    const isOwner = task.assignedTo.toString() === req.user._id.toString();

    if (!isOwner) {
      return res.status(403).json({ message: "You can only update tasks assigned to you" });
    }

    if (req.body.status && !allowedStatuses.includes(req.body.status)) {
      res.status(400);
      throw new Error("Invalid task status");
    }

    if (req.body.dueDate !== undefined && !isValidDate(req.body.dueDate)) {
      res.status(400);
      throw new Error("Invalid due date");
    }

    task.status = req.body.status || task.status;
  } else {
    const allowedFields = ["title", "description", "status", "priority", "assignedTo", "dueDate"];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        task[field] = req.body[field];
      }
    });

    if (task.title) task.title = String(task.title).trim();
    if (task.description) task.description = String(task.description).trim();

    if (task.status && !allowedStatuses.includes(task.status)) {
      res.status(400);
      throw new Error("Invalid task status");
    }

    if (task.priority && !allowedPriorities.includes(task.priority)) {
      res.status(400);
      throw new Error("Invalid task priority");
    }

    if (req.body.dueDate !== undefined && !isValidDate(req.body.dueDate)) {
      res.status(400);
      throw new Error("Invalid due date");
    }

    if (req.body.assignedTo !== undefined) {
      validateObjectId(req.body.assignedTo, "Invalid assigned user id");
      if (!project.members.map(String).includes(String(req.body.assignedTo))) {
        res.status(400);
        throw new Error("Assigned user must be part of the project");
      }
    }
  }

  await task.save();

  const updatedTask = await Task.findById(task._id)
    .populate("assignedTo", "name email role")
    .populate("projectId", "title");

  res.json(updatedTask);
});

const deleteTask = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id, "Invalid task id");

  const task = await Task.findById(req.params.id);

  if (!task) {
    res.status(404);
    throw new Error("Task not found");
  }

  const project = await ensureProjectAccess(task.projectId, req.user);

  if (!hasTaskAccess(task, req.user, project)) {
    return res.status(403).json({ message: "Access denied for this task" });
  }
  await task.deleteOne();

  res.json({ message: "Task deleted successfully" });
});

const getDashboardStats = asyncHandler(async (req, res) => {
  const baseFilter = req.user.role === "admin" ? {} : { assignedTo: req.user._id };
  const now = new Date();

  const [totalTasks, completedTasks, pendingTasks, overdueTasks, recentTasks] = await Promise.all([
    Task.countDocuments(baseFilter),
    Task.countDocuments({ ...baseFilter, status: "completed" }),
    Task.countDocuments({ ...baseFilter, status: "pending" }),
    Task.countDocuments({
      ...baseFilter,
      dueDate: { $lt: now },
      status: { $ne: "completed" }
    }),
    Task.find(baseFilter)
      .populate("assignedTo", "name email role")
      .populate("projectId", "title")
      .sort({ createdAt: -1 })
      .limit(5)
  ]);

  res.json({
    totalTasks,
    completedTasks,
    pendingTasks,
    overdueTasks,
    recentTasks
  });
});

module.exports = {
  createTask,
  getTasksByProject,
  updateTask,
  deleteTask,
  getDashboardStats
};
