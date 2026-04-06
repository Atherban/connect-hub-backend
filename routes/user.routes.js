const router = require('express').Router();
const auth = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');
const {
    getProfile,
    updateProfile,
    updateAvatar,
    toggleFollow,
    getFollowers,
    getFollowing,
    getSuggestedUsers
} = require('../controllers/user.controller');

router.get('/suggested', auth, getSuggestedUsers);
router.get('/:username', auth, getProfile);
router.put('/profile', auth, updateProfile);
router.put('/avatar', auth, upload.single('avatar'), updateAvatar);
router.post('/:userId/follow', auth, toggleFollow);
router.get('/:userId/followers', auth, getFollowers);
router.get('/:userId/following', auth, getFollowing);

module.exports = router;
