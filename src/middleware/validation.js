const { body, validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

const registerValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('fullName').optional().isString().trim(),
  body('phone').optional().isString(),
  validate,
];

const loginValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  validate,
];

const propertyValidation = [
  body('title').notEmpty().trim().isLength({ min: 5 }),
  body('description').notEmpty().trim().isLength({ min: 20 }),
  body('price').isFloat({ min: 0 }),
  body('type').isIn(['apartment', 'house', 'land', 'commercial', 'villa', 'studio']),
  body('offerType').isIn(['sale', 'rent']),
  body('surface').isFloat({ min: 0 }),
  body('rooms').isInt({ min: 0 }),
  body('bedrooms').isInt({ min: 0 }),
  body('bathrooms').isInt({ min: 0 }),
  body('address').notEmpty(),
  body('city').notEmpty(),
  body('postalCode').notEmpty(),
  validate,
];

module.exports = {
  registerValidation,
  loginValidation,
  propertyValidation,
};