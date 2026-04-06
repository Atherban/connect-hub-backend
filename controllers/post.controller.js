const Post = require('../models/post.model');
const User = require('../models/user.model');
const Follow = require('../models/follow.model');
const Comment = require('../models/comment.model');
const Notification = require('../models/notification.model');
const ApiError = require('../utils/api-error.util');

exports.createPost = async (req, res, next) => {
    try {
        if (!req.file) {
            throw new ApiError(400, 'Image is required');
        }

        const imageUrl = `/uploads/${req.file.filename}`;
        const post = await Post.create({
            author: req.user._id,
            imageUrl,
            caption: req.body.caption || ''
        });

        await post.populate('author', 'fullName username profilePicture');

        res.status(201).json({ success: true, data: { post } });
    } catch (err) {
        next(err);
    }
};

exports.getFeed = async (req, res, next) => {
    try {
        const { cursor, limit = 10 } = req.query;
        const parsedLimit = parseInt(limit);

        const followingIds = await Follow.find({ follower: req.user._id }).distinct('following');
        const authorIds = [...followingIds, req.user._id];

        const query = { author: { $in: authorIds } };
        if (cursor) {
            query.createdAt = { $lt: new Date(cursor) };
        }

        let posts = await Post.find(query)
            .sort({ createdAt: -1 })
            .limit(parsedLimit + 1)
            .populate('author', 'fullName username profilePicture');

        // Fallback for new users: show global posts if follow feed is empty.
        if (!cursor && posts.length === 0) {
            posts = await Post.find({})
                .sort({ createdAt: -1 })
                .limit(parsedLimit + 1)
                .populate('author', 'fullName username profilePicture');
        }

        const hasMore = posts.length > parsedLimit;
        if (hasMore) posts.pop();

        const nextCursor = posts.length > 0 ? posts[posts.length - 1].createdAt.toISOString() : null;

        res.json({
            success: true,
            data: { posts, nextCursor, hasMore }
        });
    } catch (err) {
        next(err);
    }
};

exports.getPost = async (req, res, next) => {
    try {
        const post = await Post.findById(req.params.postId)
            .populate('author', 'fullName username profilePicture')
            .populate({
                path: 'comments',
                populate: { path: 'author', select: 'fullName username profilePicture' },
                options: { sort: { createdAt: 1 } }
            });

        if (!post) {
            throw new ApiError(404, 'Post not found');
        }

        res.json({ success: true, data: { post } });
    } catch (err) {
        next(err);
    }
};

exports.deletePost = async (req, res, next) => {
    try {
        const post = await Post.findById(req.params.postId);
        if (!post) {
            throw new ApiError(404, 'Post not found');
        }

        if (post.author.toString() !== req.user._id.toString()) {
            throw new ApiError(403, 'Not authorized to delete this post');
        }

        await Comment.deleteMany({ post: post._id });
        await Notification.deleteMany({ post: post._id });
        await Post.deleteOne({ _id: post._id });

        res.json({ success: true, message: 'Post deleted' });
    } catch (err) {
        next(err);
    }
};

exports.toggleLike = async (req, res, next) => {
    try {
        const post = await Post.findById(req.params.postId);
        if (!post) {
            throw new ApiError(404, 'Post not found');
        }

        const userId = req.user._id;
        const alreadyLiked = post.likes.includes(userId);

        if (alreadyLiked) {
            post.likes.pull(userId);
        } else {
            post.likes.push(userId);

            if (post.author.toString() !== userId.toString()) {
                await Notification.create({
                    recipient: post.author,
                    sender: userId,
                    type: 'LIKE',
                    post: post._id
                });
            }
        }

        await post.save();

        res.json({
            success: true,
            data: { liked: !alreadyLiked, likeCount: post.likes.length }
        });
    } catch (err) {
        next(err);
    }
};

exports.getUserPosts = async (req, res, next) => {
    try {
        const user = await User.findOne({ username: req.params.username });
        if (!user) {
            throw new ApiError(404, 'User not found');
        }

        const posts = await Post.find({ author: user._id })
            .sort({ createdAt: -1 })
            .populate('author', 'fullName username profilePicture');

        res.json({ success: true, data: { posts } });
    } catch (err) {
        next(err);
    }
};
