const Comment = require('../models/comment.model');
const Post = require('../models/post.model');
const Notification = require('../models/notification.model');
const ApiError = require('../utils/api-error.util');

exports.addComment = async (req, res, next) => {
    try {
        const { text } = req.body;
        if (!text || text.trim().length === 0) {
            throw new ApiError(400, 'Comment text is required');
        }

        const post = await Post.findById(req.params.postId);
        if (!post) {
            throw new ApiError(404, 'Post not found');
        }

        const comment = await Comment.create({
            post: post._id,
            author: req.user._id,
            text: text.trim()
        });

        post.comments.push(comment._id);
        await post.save();

        if (post.author.toString() !== req.user._id.toString()) {
            await Notification.create({
                recipient: post.author,
                sender: req.user._id,
                type: 'COMMENT',
                post: post._id
            });
        }

        await comment.populate('author', 'fullName username profilePicture');

        res.status(201).json({ success: true, data: { comment } });
    } catch (err) {
        next(err);
    }
};

exports.deleteComment = async (req, res, next) => {
    try {
        const comment = await Comment.findById(req.params.commentId);
        if (!comment) {
            throw new ApiError(404, 'Comment not found');
        }

        const post = await Post.findById(comment.post);

        const isCommentAuthor = comment.author.toString() === req.user._id.toString();
        const isPostAuthor = post && post.author.toString() === req.user._id.toString();

        if (!isCommentAuthor && !isPostAuthor) {
            throw new ApiError(403, 'Not authorized to delete this comment');
        }

        if (post) {
            post.comments.pull(comment._id);
            await post.save();
        }

        await Comment.deleteOne({ _id: comment._id });

        res.json({ success: true, message: 'Comment deleted' });
    } catch (err) {
        next(err);
    }
};
