const express = require('express');
const { 
  register, 
  login, 
  getMe, 
  updateProfile,
  logout 
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { registerValidation, loginValidation } = require('../middleware/validation');

const router = express.Router();

router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);
router.post('/logout', protect, logout);  // ← Ajouter cette route
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

module.exports = router;