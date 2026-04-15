const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const propertyController = require('../controllers/propertyController');

// Routes publiques
router.get('/', propertyController.getProperties);
router.get('/slug/:slug', propertyController.getPropertyBySlug);
router.get('/:id', propertyController.getPropertyById);

// Routes protégées
router.get('/user/my-properties', protect, propertyController.getUserProperties);
router.post('/', protect, propertyController.createProperty);
router.put('/:id', protect, propertyController.updateProperty);
router.delete('/:id', protect, propertyController.deleteProperty);

module.exports = router;