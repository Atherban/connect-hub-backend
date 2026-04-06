const toPublicUser = (user) => ({
    _id: user._id,
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    profilePicture: user.profilePicture,
    bio: user.bio,
    website: user.website
});

module.exports = { toPublicUser };
