const mongoose = require("mongoose");
const Project = require("../models/Project");
const Task = require("../models/Task");
const asyncHandler = require("../middleware/asyncHandler");

const validateObjectId = (id, message) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const error = new Error(message);
    error.statusCode = 400;
    throw error;
  }
};

const normalizeMembers = (members) =>
  [...new Set((Array.isArray(members) ? members : []).filter(Boolean).map(String))];

const getProjects = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === "admin"
      ? {}
      : {
          $or: [{ members: req.user._id }, { createdBy: req.user._id }]
        };

  const projects = await Project.find(filter)
    .populate("createdBy", "name email role")
    .populate("members", "name email role")
    .sort({ createdAt: -1 });

  res.json(projects);
});

const createProject = asyncHandler(async (req, res) => {
  const { title, description, members = [] } = req.body;
  const cleanTitle = String(title || "").trim();
  const cleanDescription = String(description || "").trim();

  if (!cleanTitle || !cleanDescription) {
    res.status(400);
    throw new Error("Project title and description are required");
  }

  const invalidMember = members.find((member) => !mongoose.Types.ObjectId.isValid(member));
  if (invalidMember) {
    res.status(400);
    throw new Error("One or more project members are invalid");
  }

  const uniqueMembers = normalizeMembers([req.user._id.toString(), ...members]);

  const project = await Project.create({
    title: cleanTitle,
    description: cleanDescription,
    createdBy: req.user._id,
    members: uniqueMembers
  });

  const populatedProject = await Project.findById(project._id)
    .populate("createdBy", "name email role")
    .populate("members", "name email role");

  res.status(201).json(populatedProject);
});

const getProjectById = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id, "Invalid project id");

  const project = await Project.findById(req.params.id)
    .populate("createdBy", "name email role")
    .populate("members", "name email role");

  if (!project) {
    res.status(404);
    throw new Error("Project not found");
  }

  const isAllowed =
    req.user.role === "admin" ||
    project.createdBy._id.toString() === req.user._id.toString() ||
    project.members.some((member) => member._id.toString() === req.user._id.toString());

  if (!isAllowed) {
    return res.status(403).json({ message: "Access denied for this project" });
  }

  const taskFilter =
    req.user.role === "admin"
      ? { projectId: project._id }
      : { projectId: project._id, assignedTo: req.user._id };

  const taskCount = await Task.countDocuments(taskFilter);

  res.json({
    ...project.toObject(),
    taskCount
  });
});

module.exports = { getProjects, createProject, getProjectById };
