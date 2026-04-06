const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const ApiError = require('../utils/api-error.util');
const { toPublicUser } = require('../utils/formatters.util');

const generateToken = (userId) => {
    return jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const sendAuthResponse = (res, statusCode, user) => {
    const token = generateToken(user._id);
    return res.status(statusCode).json({
        success: true,
        data: { token, user: toPublicUser(user) }
    });
};

exports.register = async (req, res, next) => {
    try {
        const { fullName, username, email, password } = req.body;

        if (!fullName || !username || !email || !password) {
            throw new ApiError(400, 'All fields are required');
        }

        if (password.length < 8) {
            throw new ApiError(400, 'Password must be at least 8 characters');
        }

        const existingUser = await User.findOne({ $or: [{ email }, { username: username.toLowerCase() }] });
        if (existingUser) {
            throw new ApiError(400, 'Email or username already taken');
        }

        const user = await User.create({ fullName, username, email, password });

        return sendAuthResponse(res, 201, user);
    } catch (err) {
        next(err);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            throw new ApiError(400, 'Email and password are required');
        }

        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            throw new ApiError(401, 'Invalid credentials');
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            throw new ApiError(401, 'Invalid credentials');
        }

        return sendAuthResponse(res, 200, user);
    } catch (err) {
        next(err);
    }
};

exports.getMe = async (req, res) => {
    res.json({
        success: true,
        data: { user: req.user }
    });
};
