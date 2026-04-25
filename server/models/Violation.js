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
  violationType: {
    type: String,
    required: true
  },
  fineAmount: {
    type: Number,
    required: true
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
    enum: ['Pending', 'Paid'],
    default: 'Pending'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Violation', violationSchema);
