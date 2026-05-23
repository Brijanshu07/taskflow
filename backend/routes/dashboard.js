const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/stats', protect, async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';
    let projectQuery = {};
    let taskProjectFilter = {};
    if (!isAdmin) {
      const userProjects = await Project.find({
        $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
      }).select('_id');
      const projectIds = userProjects.map(p => p._id);
      projectQuery = { _id: { $in: projectIds } };
      taskProjectFilter = { project: { $in: projectIds } };
    }
    const [
      totalProjects,
      projectsByStatus,
      totalTasks,
      tasksByStatus,
      overdueTasks,
      myTasks,
      recentTasks,
      upcomingDeadlines,
    ] = await Promise.all([
      Project.countDocuments(projectQuery),
      Project.aggregate([
        { $match: projectQuery },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Task.countDocuments(taskProjectFilter),
      Task.aggregate([
        { $match: taskProjectFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Task.countDocuments({
        ...taskProjectFilter,
        dueDate: { $lt: new Date() },
        status: { $ne: 'done' },
      }),
      Task.countDocuments({
        ...taskProjectFilter,
        assignee: req.user._id,
        status: { $ne: 'done' },
      }),
      Task.find({ ...taskProjectFilter })
        .populate('assignee', 'name')
        .populate('project', 'name color')
        .sort({ createdAt: -1 })
        .limit(5),
      Task.find({
        ...taskProjectFilter,
        dueDate: { $gte: new Date(), $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
        status: { $ne: 'done' },
      })
        .populate('assignee', 'name')
        .populate('project', 'name color')
        .sort({ dueDate: 1 })
        .limit(5),
    ]);

    const taskStatusMap = { todo: 0, 'in-progress': 0, 'in-review': 0, done: 0 };
    tasksByStatus.forEach(({ _id, count }) => { taskStatusMap[_id] = count; });
    const projectStatusMap = { active: 0, 'on-hold': 0, completed: 0, archived: 0 };
    projectsByStatus.forEach(({ _id, count }) => { projectStatusMap[_id] = count; });

    let adminStats = {};
    if (isAdmin) {
      const [totalUsers, activeUsers] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ isActive: true }),
      ]);
      adminStats = { totalUsers, activeUsers };
    }

    res.json({
      totalProjects,
      projectsByStatus: projectStatusMap,
      totalTasks,
      tasksByStatus: taskStatusMap,
      overdueTasks,
      myTasks,
      recentTasks,
      upcomingDeadlines,
      completionRate: totalTasks > 0 ? Math.round((taskStatusMap.done / totalTasks) * 100) : 0,
      ...adminStats,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching dashboard stats', error: error.message });
  }
});

router.get('/activity', protect, async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';
    let taskProjectFilter = {};
    if (!isAdmin) {
      const userProjects = await Project.find({
        $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
      }).select('_id');
      taskProjectFilter = { project: { $in: userProjects.map(p => p._id) } };
    }
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const taskActivity = await Task.aggregate([
      {
        $match: {
          ...taskProjectFilter,
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    res.json({ taskActivity });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching activity' });
  }
});

module.exports = router;
