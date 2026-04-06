const User = require('../models/user.model');
const Post = require('../models/post.model');
const Follow = require('../models/follow.model');
const Notification = require('../models/notification.model');
const ApiError = require('../utils/api-error.util');
const { toPublicUser } = require('../utils/formatters.util');

exports.getProfile = async (req, res, next) => {
    try {
        const user = await User.findOne({ username: req.params.username });
        if (!user) {
            throw new ApiError(404, 'User not found');
        }

        const postCount = await Post.countDocuments({ author: user._id });
        const followerCount = await Follow.countDocuments({ following: user._id });
        const followingCount = await Follow.countDocuments({ follower: user._id });

        const isFollowing = req.user
            ? await Follow.exists({ follower: req.user._id, following: user._id })
            : false;

        res.json({
            success: true,
            data: {
                user: { ...toPublicUser(user), createdAt: user.createdAt },
                postCount,
                followerCount,
                followingCount,
                isFollowing: !!isFollowing
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.updateProfile = async (req, res, next) => {
    try {
        const { fullName, bio, website } = req.body;
        const user = await User.findByIdAndUpdate(
            req.user._id,
            { fullName, bio, website },
            { new: true, runValidators: true }
        );

        res.json({ success: true, data: { user } });
    } catch (err) {
        next(err);
    }
};

exports.updateAvatar = async (req, res, next) => {
    try {
        if (!req.file) {
            throw new ApiError(400, 'No image file provided');
        }

        const imageUrl = `/uploads/${req.file.filename}`;
        const user = await User.findByIdAndUpdate(
            req.user._id,
            { profilePicture: imageUrl },
            { new: true }
        );

        res.json({ success: true, data: { user } });
    } catch (err) {
        next(err);
    }
};

exports.toggleFollow = async (req, res, next) => {
    try {
        const targetUserId = req.params.userId;

        if (targetUserId === req.user._id.toString()) {
            throw new ApiError(400, 'Cannot follow yourself');
        }

        const targetUser = await User.findById(targetUserId);
        if (!targetUser) {
            throw new ApiError(404, 'User not found');
        }

        const existingFollow = await Follow.findOne({ follower: req.user._id, following: targetUserId });

        if (existingFollow) {
            await Follow.deleteOne({ _id: existingFollow._id });
            res.json({ success: true, data: { following: false } });
        } else {
            await Follow.create({ follower: req.user._id, following: targetUserId });

            await Notification.create({
                recipient: targetUserId,
                sender: req.user._id,
                type: 'FOLLOW'
            });

            res.json({ success: true, data: { following: true } });
        }
    } catch (err) {
        next(err);
    }
};

exports.getFollowers = async (req, res, next) => {
    try {
        const follows = await Follow.find({ following: req.params.userId })
            .populate('follower', 'fullName username profilePicture');

        const followers = follows.map(f => f.follower);
        res.json({ success: true, data: { followers } });
    } catch (err) {
        next(err);
    }
};

exports.getFollowing = async (req, res, next) => {
    try {
        const follows = await Follow.find({ follower: req.params.userId })
            .populate('following', 'fullName username profilePicture');

        const following = follows.map(f => f.following);
        res.json({ success: true, data: { following } });
    } catch (err) {
        next(err);
    }
};

exports.getSuggestedUsers = async (req, res, next) => {
    try {
        const followingIds = await Follow.find({ follower: req.user._id }).distinct('following');

        const users = await User.find({
            _id: { $nin: [...followingIds, req.user._id] }
        })
            .select('fullName username profilePicture bio')
            .limit(5);

        res.json({ success: true, data: { users } });
    } catch (err) {
        next(err);
    }
};
