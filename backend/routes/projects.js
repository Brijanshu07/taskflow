const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  try {
    const { status, priority, search, page = 1, limit = 20 } = req.query;
    let query;
    if (req.user.role === 'admin') {
      query = {};
    } else {
      query = {
        $or: [
          { owner: req.user._id },
          { 'members.user': req.user._id },
        ],
      };
    }
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (search) query.name = { $regex: search, $options: 'i' };
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [projects, total] = await Promise.all([
      Project.find(query)
        .populate('owner', 'name email')
        .populate('members.user', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Project.countDocuments(query),
    ]);
    const projectsWithCounts = await Promise.all(
      projects.map(async (project) => {
        const taskCounts = await Task.aggregate([
          { $match: { project: project._id } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]);
        const counts = { todo: 0, 'in-progress': 0, 'in-review': 0, done: 0, total: 0 };
        taskCounts.forEach(({ _id, count }) => {
          counts[_id] = count;
          counts.total += count;
        });
        return { ...project.toObject(), taskCounts: counts };
      })
    );
    res.json({ projects: projectsWithCounts, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching projects', error: error.message });
  }
});

router.post('/', protect, [
  body('name').trim().isLength({ min: 3, max: 100 }).withMessage('Project name must be 3-100 characters'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
  body('status').optional().isIn(['active', 'on-hold', 'completed', 'archived']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg });
  }
  try {
    const { name, description, status, priority, dueDate, color, members } = req.body;
    const project = await Project.create({
      name,
      description,
      status,
      priority,
      dueDate,
      color: color || '#6366f1',
      owner: req.user._id,
      members: members ? members.map(id => ({ user: id, role: 'member' })) : [],
    });
    await project.populate('owner', 'name email');
    await project.populate('members.user', 'name email');
    res.status(201).json({ message: 'Project created successfully', project });
  } catch (error) {
    res.status(500).json({ message: 'Error creating project', error: error.message });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email role')
      .populate('members.user', 'name email role');
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (req.user.role !== 'admin') {
      const isMember = project.owner._id.toString() === req.user._id.toString() ||
        project.members.some(m => m.user._id.toString() === req.user._id.toString());
      if (!isMember) return res.status(403).json({ message: 'Access denied' });
    }
    const taskCounts = await Task.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const counts = { todo: 0, 'in-progress': 0, 'in-review': 0, done: 0, total: 0 };
    taskCounts.forEach(({ _id, count }) => {
      counts[_id] = count;
      counts.total += count;
    });
    res.json({ project: { ...project.toObject(), taskCounts: counts } });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching project' });
  }
});

router.put('/:id', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    const canEdit = req.user.role === 'admin' || project.owner.toString() === req.user._id.toString();
    if (!canEdit) return res.status(403).json({ message: 'Only project owner or admin can edit this project' });
    const { name, description, status, priority, dueDate, color } = req.body;
    if (name) project.name = name;
    if (description !== undefined) project.description = description;
    if (status) project.status = status;
    if (priority) project.priority = priority;
    if (dueDate !== undefined) project.dueDate = dueDate;
    if (color) project.color = color;
    await project.save();
    await project.populate('owner', 'name email');
    await project.populate('members.user', 'name email');
    res.json({ message: 'Project updated successfully', project });
  } catch (error) {
    res.status(500).json({ message: 'Error updating project' });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    const canDelete = req.user.role === 'admin' || project.owner.toString() === req.user._id.toString();
    if (!canDelete) return res.status(403).json({ message: 'Only project owner or admin can delete this project' });
    await Task.deleteMany({ project: project._id });
    await Project.findByIdAndDelete(req.params.id);
    res.json({ message: 'Project and all its tasks deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting project' });
  }
});

router.post('/:id/members', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    const canManage = req.user.role === 'admin' || project.owner.toString() === req.user._id.toString();
    if (!canManage) return res.status(403).json({ message: 'Only project owner or admin can manage members' });
    const { userId, role = 'member' } = req.body;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const alreadyMember = project.members.some(m => m.user.toString() === userId);
    if (alreadyMember) return res.status(400).json({ message: 'User is already a member of this project' });
    if (project.owner.toString() === userId) {
      return res.status(400).json({ message: 'Owner is already part of the project' });
    }
    project.members.push({ user: userId, role });
    await project.save();
    await project.populate('members.user', 'name email');
    res.json({ message: 'Member added successfully', project });
  } catch (error) {
    res.status(500).json({ message: 'Error adding member' });
  }
});

router.delete('/:id/members/:userId', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    const canManage = req.user.role === 'admin' || project.owner.toString() === req.user._id.toString();
    if (!canManage) return res.status(403).json({ message: 'Only project owner or admin can manage members' });
    project.members = project.members.filter(m => m.user.toString() !== req.params.userId);
    await project.save();
    res.json({ message: 'Member removed successfully', project });
  } catch (error) {
    res.status(500).json({ message: 'Error removing member' });
  }
});

module.exports = router;
