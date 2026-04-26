const Violation = require('../models/Violation');
const User = require('../models/User');

// Helper to auto-calculate fine
const calculateFine = (violationType) => {
  const fines = {
    'No Helmet': 500,
    'Signal Jump': 1000,
    'Overspeed': 1500,
    'Parking': 700,
    'Driving Without License': 5000,
    'Drunk Driving': 10000,
    'Wrong Way Driving': 2000,
    'Triple Riding': 1000,
    'Using Mobile Phone': 1500,
    'Defective Number Plate': 500,
    'No Seatbelt': 1000,
    'Tinted Glasses': 500
  };
  return fines[violationType] || 0;
};

// @desc    Get all violations
// @route   GET /api/violations
// @access  Private
const getViolations = async (req, res, next) => {
  try {
    const filter = {};
    
    // Users can only see their own violations
    if (req.user.role === 'User') {
      filter.$or = [
        { userId: req.user._id },
        { ownerName: req.user.name },
        { vehicleNumber: req.user.vehicleNumber }
      ];
    }

    const violations = await Violation.find(filter)
      .populate('createdBy', 'name email')
      .populate('userId', 'name email vehicleNumber')
      .sort('-createdAt');
    res.json(violations);
  } catch (error) {
    next(error);
  }
};

// @desc    Get violation by ID
// @route   GET /api/violations/:id
// @access  Private
const getViolationById = async (req, res, next) => {
  try {
    const violation = await Violation.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('userId', 'name email vehicleNumber');
    if (violation) {
      res.json(violation);
    } else {
      res.status(404);
      throw new Error('Violation not found');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Create a violation
// @route   POST /api/violations
// @access  Private/Police or Admin
const createViolation = async (req, res, next) => {
  try {
    if (!req.user) {
      res.status(401);
      throw new Error('Not authorized - user not found');
    }

    const { vehicleNumber, ownerName, vehicleType, violationType, location, imageUrl } = req.body;

    if (!vehicleNumber || !violationType || !location) {
      res.status(400);
      throw new Error('vehicleNumber, violationType, and location are required');
    }

    const fineAmount = calculateFine(violationType);
    console.log("Fine Calculated:", fineAmount);

    // Strict user lookup
    const user = await User.findOne({ 
      vehicleNumber: { $regex: new RegExp(`^${vehicleNumber.trim()}$`, 'i') } 
    });

    if (!user) {
      res.status(404);
      throw new Error('User not registered with this vehicle number');
    }

    const violation = await Violation.create({
      userId: user._id,
      vehicleNumber: vehicleNumber.trim(),
      ownerName: user.name, // Use registered name
      vehicleType: vehicleType || 'Other',
      violationType,
      fineAmount,
      location,
      imageUrl: imageUrl || '',
      createdBy: req.user._id
    });

    // Debug Logs (Requested)
    console.log("Linked User:", user._id);
    console.log("Violation Saved:", violation);

    // Deduct driving score
    const deduction = 10;
    user.driverScore = Math.max(0, user.driverScore - deduction);
    await user.save();

    res.status(201).json(violation);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a violation
// @route   PUT /api/violations/:id
// @access  Private/Police or Admin
const updateViolation = async (req, res, next) => {
  try {
    const { vehicleNumber, ownerName, vehicleType, violationType, location, imageUrl, status } = req.body;

    const violation = await Violation.findById(req.params.id);

    if (violation) {
      violation.vehicleNumber = vehicleNumber || violation.vehicleNumber;
      violation.ownerName = ownerName || violation.ownerName;
      violation.vehicleType = vehicleType || violation.vehicleType;
      if (violationType) {
        violation.violationType = violationType;
        violation.fineAmount = calculateFine(violationType);
      }
      violation.location = location || violation.location;
      violation.imageUrl = imageUrl || violation.imageUrl;
      violation.status = status || violation.status;

      const updatedViolation = await violation.save();
      res.json(updatedViolation);
    } else {
      res.status(404);
      throw new Error('Violation not found');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a violation
// @route   DELETE /api/violations/:id
// @access  Private/Police or Admin
const deleteViolation = async (req, res, next) => {
  try {
    const violation = await Violation.findById(req.params.id);

    if (violation) {
      await violation.deleteOne();
      res.json({ message: 'Violation removed' });
    } else {
      res.status(404);
      throw new Error('Violation not found');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get violations for a specific user (used by admin or by user themselves)
// @route   GET /api/violations/user/:userId
// @access  Private
const getUserViolations = async (req, res, next) => {
  try {
    // Only allow if Admin, Police, or the User themselves
    if (req.user.role !== 'Admin' && req.user.role !== 'Police' && req.user._id.toString() !== req.params.userId) {
      res.status(403);
      throw new Error('Not authorized to view these violations');
    }

    const violations = await Violation.find({ userId: req.params.userId })
      .populate('createdBy', 'name email')
      .populate('userId', 'name email vehicleNumber')
      .sort('-createdAt');
    res.json(violations);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getViolations,
  getViolationById,
  getUserViolations,
  createViolation,
  updateViolation,
  deleteViolation
};
