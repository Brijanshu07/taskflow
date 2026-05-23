const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect } = require('../middleware/auth');

const canAccessProject = async (userId, userRole, projectId) => {
  if (userRole === 'admin') return true;
  const project = await Project.findById(projectId);
  if (!project) return false;
  return project.owner.toString() === userId.toString() ||
    project.members.some(m => m.user.toString() === userId.toString());
};

router.get('/', protect, async (req, res) => {
  try {
    const { project, status, priority, assignee, overdue, search, page = 1, limit = 50 } = req.query;
    let projectFilter = {};
    if (project) {
      const hasAccess = await canAccessProject(req.user._id, req.user.role, project);
      if (!hasAccess) return res.status(403).json({ message: 'Access denied to this project' });
      projectFilter = { project };
    } else if (req.user.role !== 'admin') {
      const userProjects = await Project.find({
        $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
      }).select('_id');
      projectFilter = { project: { $in: userProjects.map(p => p._id) } };
    }
    const query = { ...projectFilter };
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (assignee) query.assignee = assignee === 'me' ? req.user._id : assignee;
    if (overdue === 'true') {
      query.dueDate = { $lt: new Date() };
      query.status = { $ne: 'done' };
    }
    if (search) query.title = { $regex: search, $options: 'i' };
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [tasks, total] = await Promise.all([
      Task.find(query)
        .populate('assignee', 'name email')
        .populate('reporter', 'name email')
        .populate('project', 'name color')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Task.countDocuments(query),
    ]);
    res.json({ tasks, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching tasks', error: error.message });
  }
});

router.post('/', protect, [
  body('title').trim().isLength({ min: 3, max: 200 }).withMessage('Title must be 3-200 characters'),
  body('project').notEmpty().withMessage('Project is required'),
  body('status').optional().isIn(['todo', 'in-progress', 'in-review', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
  body('description').optional().trim().isLength({ max: 2000 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg });
  }
  try {
    const hasAccess = await canAccessProject(req.user._id, req.user.role, req.body.project);
    if (!hasAccess) return res.status(403).json({ message: 'Access denied to this project' });
    const { title, description, status, priority, project, assignee, dueDate, tags, estimatedHours } = req.body;
    const task = await Task.create({
      title,
      description,
      status,
      priority,
      project,
      assignee: assignee || null,
      reporter: req.user._id,
      dueDate,
      tags: tags || [],
      estimatedHours,
    });
    await task.populate('assignee', 'name email');
    await task.populate('reporter', 'name email');
    await task.populate('project', 'name color');
    res.status(201).json({ message: 'Task created successfully', task });
  } catch (error) {
    res.status(500).json({ message: 'Error creating task', error: error.message });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignee', 'name email')
      .populate('reporter', 'name email')
      .populate('project', 'name color owner members')
      .populate('comments.author', 'name email');
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const hasAccess = await canAccessProject(req.user._id, req.user.role, task.project._id);
    if (!hasAccess) return res.status(403).json({ message: 'Access denied' });
    res.json({ task });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching task' });
  }
});

router.put('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const hasAccess = await canAccessProject(req.user._id, req.user.role, task.project);
    if (!hasAccess) return res.status(403).json({ message: 'Access denied' });
    const { title, description, status, priority, assignee, dueDate, tags, estimatedHours, loggedHours } = req.body;
    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (status) task.status = status;
    if (priority) task.priority = priority;
    if (assignee !== undefined) task.assignee = assignee || null;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (tags) task.tags = tags;
    if (estimatedHours !== undefined) task.estimatedHours = estimatedHours;
    if (loggedHours !== undefined) task.loggedHours = loggedHours;
    await task.save();
    await task.populate('assignee', 'name email');
    await task.populate('reporter', 'name email');
    await task.populate('project', 'name color');
    res.json({ message: 'Task updated successfully', task });
  } catch (error) {
    res.status(500).json({ message: 'Error updating task', error: error.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).populate('project', 'owner members');
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const project = task.project;
    const canDelete = req.user.role === 'admin' ||
      project.owner.toString() === req.user._id.toString() ||
      task.reporter.toString() === req.user._id.toString();
    if (!canDelete) return res.status(403).json({ message: 'Only task reporter, project owner, or admin can delete tasks' });
    await Task.findByIdAndDelete(req.params.id);
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting task' });
  }
});

router.post('/:id/comments', protect, [
  body('text').trim().isLength({ min: 1, max: 1000 }).withMessage('Comment must be 1-1000 characters'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg });
  }
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const hasAccess = await canAccessProject(req.user._id, req.user.role, task.project);
    if (!hasAccess) return res.status(403).json({ message: 'Access denied' });
    task.comments.push({ author: req.user._id, text: req.body.text });
    await task.save();
    await task.populate('comments.author', 'name email');
    res.status(201).json({ message: 'Comment added', comments: task.comments });
  } catch (error) {
    res.status(500).json({ message: 'Error adding comment' });
  }
});

router.delete('/:id/comments/:commentId', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const comment = task.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only delete your own comments' });
    }
    task.comments.pull(req.params.commentId);
    await task.save();
    res.json({ message: 'Comment deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting comment' });
  }
});

module.exports = router;
