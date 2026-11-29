const express = require('express');
const router = express.Router();
const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  toggleUserStatus
} = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, getUsers);
router.get('/:id', authenticate, getUserById);
router.post('/', authenticate, authorize('admin'), createUser);
router.put('/:id', authenticate, updateUser);
router.patch('/:id/status', authenticate, authorize('admin'), toggleUserStatus);

module.exports = router;
