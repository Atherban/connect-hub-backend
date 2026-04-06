const router = require('express').Router();
const auth = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');
const { createPost, getFeed, getPost, deletePost, toggleLike, getUserPosts } = require('../controllers/post.controller');
const { addComment, deleteComment } = require('../controllers/comment.controller');

router.get('/feed', auth, getFeed);
router.post('/', auth, upload.single('image'), createPost);
router.get('/user/:username', auth, getUserPosts);
router.get('/:postId', auth, getPost);
router.delete('/:postId', auth, deletePost);
router.post('/:postId/like', auth, toggleLike);
router.post('/:postId/comments', auth, addComment);
router.delete('/comments/:commentId', auth, deleteComment);

module.exports = router;
