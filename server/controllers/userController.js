const User = require('../models/User');
const Violation = require('../models/Violation');

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).select('-password');
    res.json(users);
  } catch (error) {
    next(error);
  }
};

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (user) {
      // SAFE DRIVER REWARD SYSTEM
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      
      // Check if user is eligible for reward (last reward was > 30 days ago)
      if (!user.lastRewardedAt || user.lastRewardedAt < thirtyDaysAgo) {
        // Check for violations in the last 30 days
        const recentViolations = await Violation.find({
          $or: [
            { userId: user._id },
            { vehicleNumber: user.vehicleNumber }
          ],
          createdAt: { $gte: thirtyDaysAgo }
        });

        if (recentViolations.length === 0) {
          // No violations in the last 30 days -> Reward +5 points
          user.driverScore = Math.min(100, user.driverScore + 5);
          user.lastRewardedAt = new Date();
          await user.save();
        }
      }

      res.json(user);
    } else {
      res.status(404);
      throw new Error('User not found');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get user by vehicle number (for auto-fill)
// @route   GET /api/users/vehicle/:vehicleNumber
// @access  Private/Police or Admin
const getUserByVehicle = async (req, res, next) => {
  try {
    const user = await User.findOne({ 
      vehicleNumber: { $regex: new RegExp(`^${req.params.vehicleNumber.trim()}$`, 'i') } 
    }).select('name vehicleNumber vehicleType');
    
    if (user) {
      res.json(user);
    } else {
      res.status(404);
      throw new Error('User not registered with this vehicle number');
    }
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, getUserProfile, getUserByVehicle };
