const Dispute = require('../models/Dispute');
const Violation = require('../models/Violation');

// @desc    Create a new dispute
// @route   POST /api/disputes
// @access  Private (User/Admin/Police)
const createDispute = async (req, res, next) => {
  try {
    const { violationId, reason } = req.body;

    if (!violationId || !reason) {
      res.status(400);
      throw new Error('Violation ID and reason are required');
    }

    // Check if violation exists
    const violation = await Violation.findById(violationId);
    if (!violation) {
      res.status(404);
      throw new Error('Violation not found');
    }

    // Check if dispute already exists for this violation
    const existingDispute = await Dispute.findOne({ violationId });
    if (existingDispute) {
      res.status(400);
      throw new Error('Dispute already exists for this violation');
    }

    const dispute = await Dispute.create({
      userId: req.user._id,
      violationId,
      reason,
      status: 'Pending'
    });

    res.status(201).json(dispute);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all disputes
// @route   GET /api/disputes
// @access  Private
const getDisputes = async (req, res, next) => {
  try {
    const filter = {};
    
    // Users can only see their own disputes
    if (req.user.role === 'User') {
      filter.userId = req.user._id;
    }

    const disputes = await Dispute.find(filter)
      .populate('userId', 'name email vehicleNumber')
      .populate('violationId')
      .sort('-createdAt');
      
    res.json(disputes);
  } catch (error) {
    next(error);
  }
};

// @desc    Update dispute status
// @route   PUT /api/disputes/:id
// @access  Private/Admin or Police
const updateDisputeStatus = async (req, res, next) => {
  try {
    const { status } = req.body; // 'Approved' or 'Rejected'

    if (!['Approved', 'Rejected'].includes(status)) {
      res.status(400);
      throw new Error('Invalid status. Must be Approved or Rejected');
    }

    const dispute = await Dispute.findById(req.params.id);

    if (!dispute) {
      res.status(404);
      throw new Error('Dispute not found');
    }

    dispute.status = status;
    const updatedDispute = await dispute.save();

    // If approved, cancel the violation
    if (status === 'Approved') {
      const violation = await Violation.findById(dispute.violationId);
      if (violation) {
        violation.status = 'Paid'; // Or 'Cancelled' if that was an option, let's say Paid or Cancelled? Original prompt said: "Update violation.status = 'Cancelled', set fineAmount = 0". Wait, Violation status enum is ['Pending', 'Paid']. Let's check Violation.js.
        // Wait, I should probably also update Violation enum if I set it to Cancelled, or I can just set it to 'Paid' and fineAmount = 0.
        // Actually, let me check the prompt: "violation.status = "Cancelled", set fineAmount = 0". I'll add "Cancelled" to Violation status enum in a moment, or just use 'Paid'. Let's add 'Cancelled' to the enum in Violation.js. For now I will set it to Cancelled.
        violation.status = 'Cancelled';
        violation.fineAmount = 0;
        await violation.save();
      }
    }

    res.json(updatedDispute);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createDispute,
  getDisputes,
  updateDisputeStatus
};
