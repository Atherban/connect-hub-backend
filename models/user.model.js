const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    fullName: { type: String, required: true, trim: true, maxlength: 60 },
    username: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        match: /^[a-z0-9_]{3,20}$/
    },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, minlength: 8, select: false },
    profilePicture: { type: String, default: '' },
    bio: { type: String, maxlength: 150, default: '' },
    website: { type: String, default: '' }
}, { timestamps: true });

userSchema.index({ username: 1 });
userSchema.index({ email: 1 });

userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
