const express = require('express');
const router = express.Router();
const { getUsers, getUserProfile, getUserByVehicle } = require('../controllers/userController');
const { protect, adminOnly, adminOrPolice } = require('../middleware/authMiddleware');

router.get('/profile', protect, getUserProfile);
router.get('/vehicle/:vehicleNumber', protect, adminOrPolice, getUserByVehicle);
router.get('/', protect, adminOnly, getUsers);

module.exports = router;
