const User = require('../models/User');
const { asyncHandler } = require('../middleware/validation');

// @desc    Get all users
// @route   GET /api/users
// @access  Private (Admin)
const getUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, role, department, search, isActive } = req.query;

  // Build query
  const query = {};
  
  if (role) {
    query.role = role;
  }
  
  if (department) {
    query.department = department;
  }
  
  if (isActive !== undefined) {
    query.isActive = isActive === 'true';
  }
  
  if (search) {
    query.$or = [
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { employeeId: { $regex: search, $options: 'i' } }
    ];
  }

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { createdAt: -1 }
  };

  const users = await User.paginate(query, options);

  res.json({
    success: true,
    data: {
      users: users.docs,
      pagination: {
        currentPage: users.page,
        totalPages: users.totalPages,
        totalItems: users.totalDocs,
        hasNext: users.hasNextPage,
        hasPrev: users.hasPrevPage
      }
    }
  });
});

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private (Admin or Self)
const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Check permissions (admin or viewing own profile)
  if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to view this user'
    });
  }

  res.json({
    success: true,
    data: { user }
  });
});

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private (Admin)
const updateUser = asyncHandler(async (req, res) => {
  const fieldsToUpdate = {
    firstName: req.body.firstName,
    lastName: req.body.lastName,
    email: req.body.email,
    role: req.body.role,
    department: req.body.department,
    position: req.body.position,
    phoneNumber: req.body.phoneNumber,
    isActive: req.body.isActive,
    dateOfJoining: req.body.dateOfJoining
  };

  // Remove undefined fields
  Object.keys(fieldsToUpdate).forEach(key => {
    if (fieldsToUpdate[key] === undefined) {
      delete fieldsToUpdate[key];
    }
  });

  const user = await User.findByIdAndUpdate(
    req.params.id,
    fieldsToUpdate,
    {
      new: true,
      runValidators: true
    }
  );

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.json({
    success: true,
    message: 'User updated successfully',
    data: { user }
  });
});

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private (Admin)
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Don't allow deleting self
  if (req.user.id === req.params.id) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete your own account'
    });
  }

  // Soft delete by setting isActive to false instead of actual deletion
  user.isActive = false;
  await user.save();

  res.json({
    success: true,
    message: 'User deactivated successfully'
  });
});

// @desc    Get departments list
// @route   GET /api/users/departments
// @access  Private
const getDepartments = asyncHandler(async (req, res) => {
  const departments = await User.distinct('department', { isActive: true });
  
  res.json({
    success: true,
    data: { departments }
  });
});

// @desc    Get user statistics
// @route   GET /api/users/stats
// @access  Private (HR Manager, Executive, Admin)
const getUserStats = asyncHandler(async (req, res) => {
  const totalUsers = await User.countDocuments({ isActive: true });
  const totalInactiveUsers = await User.countDocuments({ isActive: false });
  
  const roleDistribution = await User.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: '$role',
        count: { $sum: 1 }
      }
    }
  ]);

  const departmentDistribution = await User.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: '$department',
        count: { $sum: 1 }
      }
    },
    { $sort: { count: -1 } }
  ]);

  const recentJoiners = await User.find({ isActive: true, dateOfJoining: { $exists: true } })
    .sort({ dateOfJoining: -1 })
    .limit(5)
    .select('firstName lastName email department dateOfJoining');

  res.json({
    success: true,
    data: {
      totalUsers,
      totalInactiveUsers,
      roleDistribution,
      departmentDistribution,
      recentJoiners
    }
  });
});

module.exports = {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  getDepartments,
  getUserStats
};