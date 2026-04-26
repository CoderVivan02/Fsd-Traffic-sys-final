const mongoose = require('mongoose');

const violationSchema = new mongoose.Schema({
  vehicleNumber: {
    type: String,
    required: true
  },
  ownerName: {
    type: String,
    required: true
  },
  vehicleType: {
    type: String,
    enum: ['Two Wheeler', 'Four Wheeler', 'Heavy Vehicle', 'Other'],
    default: 'Other'
  },
  violationType: {
    type: String,
    required: true
  },
  fineAmount: {
    type: Number,
    required: true,
    default: 0
  },
  location: {
    type: String,
    required: true
  },
  imageUrl: {
    type: String
  },
  status: {
    type: String,
    enum: ['Pending', 'Paid', 'Cancelled'],
    default: 'Pending'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Violation', violationSchema);
