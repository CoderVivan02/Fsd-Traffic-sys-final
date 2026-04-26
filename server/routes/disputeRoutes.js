const express = require('express');
const router = express.Router();
const {
  createDispute,
  getDisputes,
  updateDisputeStatus
} = require('../controllers/disputeController');
const { protect, adminOrPolice } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getDisputes)
  .post(protect, createDispute);

router.route('/:id')
  .put(protect, adminOrPolice, updateDisputeStatus);

module.exports = router;
