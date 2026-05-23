const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token provided' });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'User no longer exists' });
    }
    if (!user.isActive) {
      return res.status(401).json({ message: 'Account has been deactivated' });
    }
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Invalid token' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired, please login again' });
    }
    res.status(500).json({ message: 'Server error during authentication' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  res.status(403).json({ message: 'Access denied. Admin privileges required.' });
};

const projectAccess = (roles = []) => {
  return async (req, res, next) => {
    try {
      const Project = require('../models/Project');
      const project = await Project.findById(req.params.projectId || req.body.project);
      if (!project) {
        return res.status(404).json({ message: 'Project not found' });
      }
      if (req.user.role === 'admin' || project.owner.toString() === req.user._id.toString()) {
        req.project = project;
        return next();
      }
      const membership = project.members.find(
        m => m.user.toString() === req.user._id.toString()
      );
      if (!membership) {
        return res.status(403).json({ message: 'You are not a member of this project' });
      }
      if (roles.length > 0 && !roles.includes(membership.role)) {
        return res.status(403).json({ message: 'Insufficient project permissions' });
      }
      req.project = project;
      req.projectRole = membership.role;
      next();
    } catch (error) {
      res.status(500).json({ message: 'Error checking project access' });
    }
  };
};

module.exports = { protect, adminOnly, projectAccess };
