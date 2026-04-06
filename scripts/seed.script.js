require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db.config');
const User = require('../models/user.model');
const Post = require('../models/post.model');
const Follow = require('../models/follow.model');
const Comment = require('../models/comment.model');
const Notification = require('../models/notification.model');

const USERS = [
  {
    fullName: 'Ava Mitchell',
    username: 'avam',
    email: 'ava.demo@connecthub.local',
    password: 'DemoPass123!',
    bio: 'Street photography and city stories.',
    website: 'https://example.com/ava',
    profilePicture: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80'
  },
  {
    fullName: 'Noah Carter',
    username: 'noahc',
    email: 'noah.demo@connecthub.local',
    password: 'DemoPass123!',
    bio: 'Coffee, code, and weekend hikes.',
    website: 'https://example.com/noah',
    profilePicture: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80'
  },
  {
    fullName: 'Mia Rodriguez',
    username: 'miar',
    email: 'mia.demo@connecthub.local',
    password: 'DemoPass123!',
    bio: 'Designer sharing daily experiments.',
    website: 'https://example.com/mia',
    profilePicture: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80'
  },
  {
    fullName: 'Liam Patel',
    username: 'liamp',
    email: 'liam.demo@connecthub.local',
    password: 'DemoPass123!',
    bio: 'Product builder and runner.',
    website: 'https://example.com/liam',
    profilePicture: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'
  }
];

const POST_TEMPLATES = [
  {
    user: 'avam',
    caption: 'Golden hour hits different downtown.',
    imageUrl: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=1200&q=80'
  },
  {
    user: 'noahc',
    caption: 'Early morning trail before standup.',
    imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80'
  },
  {
    user: 'miar',
    caption: 'Packaging concept from today\'s sprint.',
    imageUrl: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80'
  },
  {
    user: 'liamp',
    caption: 'Desk setup refresh for a focused week.',
    imageUrl: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80'
  },
  {
    user: 'avam',
    caption: 'Rainy day reflections.',
    imageUrl: 'https://images.unsplash.com/photo-1519904981063-b0cf448d479e?auto=format&fit=crop&w=1200&q=80'
  },
  {
    user: 'miar',
    caption: 'Color studies for the new brand page.',
    imageUrl: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1200&q=80'
  }
];

const FOLLOW_RELATIONS = [
  ['avam', 'noahc'],
  ['avam', 'miar'],
  ['noahc', 'avam'],
  ['noahc', 'liamp'],
  ['miar', 'avam'],
  ['liamp', 'avam'],
  ['liamp', 'miar']
];

async function clearDemoData() {
  const demoEmails = USERS.map((user) => user.email);
  const demoUsers = await User.find({ email: { $in: demoEmails } }).select('_id');
  const demoUserIds = demoUsers.map((u) => u._id);

  if (demoUserIds.length === 0) return;

  const demoPosts = await Post.find({ author: { $in: demoUserIds } }).select('_id');
  const demoPostIds = demoPosts.map((p) => p._id);

  await Notification.deleteMany({
    $or: [
      { sender: { $in: demoUserIds } },
      { recipient: { $in: demoUserIds } },
      { post: { $in: demoPostIds } }
    ]
  });

  await Comment.deleteMany({
    $or: [
      { author: { $in: demoUserIds } },
      { post: { $in: demoPostIds } }
    ]
  });

  await Follow.deleteMany({
    $or: [
      { follower: { $in: demoUserIds } },
      { following: { $in: demoUserIds } }
    ]
  });

  await Post.deleteMany({ author: { $in: demoUserIds } });
  await User.deleteMany({ _id: { $in: demoUserIds } });
}

async function seed() {
  const reset = process.argv.includes('--reset');

  await connectDB();

  if (reset) {
    await clearDemoData();
  }

  const usersByUsername = {};

  for (const userData of USERS) {
    const existing = await User.findOne({ email: userData.email });
    const user = existing || (await User.create(userData));

    if (existing) {
      user.fullName = userData.fullName;
      user.username = userData.username;
      user.bio = userData.bio;
      user.website = userData.website;
      user.profilePicture = userData.profilePicture;
      await user.save();
    }

    usersByUsername[user.username] = user;
  }

  for (const [followerUsername, followingUsername] of FOLLOW_RELATIONS) {
    const follower = usersByUsername[followerUsername];
    const following = usersByUsername[followingUsername];

    if (!follower || !following) continue;

    await Follow.updateOne(
      { follower: follower._id, following: following._id },
      { $setOnInsert: { follower: follower._id, following: following._id } },
      { upsert: true }
    );
  }

  const posts = [];

  for (const template of POST_TEMPLATES) {
    const author = usersByUsername[template.user];
    if (!author) continue;

    let post = await Post.findOne({ author: author._id, caption: template.caption });

    if (!post) {
      post = await Post.create({
        author: author._id,
        caption: template.caption,
        imageUrl: template.imageUrl
      });
    } else {
      post.imageUrl = template.imageUrl;
      await post.save();
    }

    posts.push(post);
  }

  const [postA, postB, postC] = posts;

  if (postA && postB && postC) {
    postA.likes = [usersByUsername.noahc._id, usersByUsername.miar._id, usersByUsername.liamp._id];
    postB.likes = [usersByUsername.avam._id, usersByUsername.liamp._id];
    postC.likes = [usersByUsername.avam._id];

    await postA.save();
    await postB.save();
    await postC.save();

    const commentSpecs = [
      { post: postA, author: usersByUsername.noahc, text: 'Shot composition is clean.' },
      { post: postA, author: usersByUsername.miar, text: 'Love the mood and colors.' },
      { post: postB, author: usersByUsername.avam, text: 'This view is worth waking up for.' },
      { post: postC, author: usersByUsername.liamp, text: 'Great texture and contrast.' }
    ];

    for (const spec of commentSpecs) {
      const existingComment = await Comment.findOne({
        post: spec.post._id,
        author: spec.author._id,
        text: spec.text
      });

      if (!existingComment) {
        const comment = await Comment.create({
          post: spec.post._id,
          author: spec.author._id,
          text: spec.text
        });

        spec.post.comments.push(comment._id);
      }
    }

    await postA.save();
    await postB.save();
    await postC.save();

    await Notification.updateOne(
      {
        recipient: usersByUsername.avam._id,
        sender: usersByUsername.noahc._id,
        type: 'LIKE',
        post: postA._id
      },
      {
        $setOnInsert: {
          recipient: usersByUsername.avam._id,
          sender: usersByUsername.noahc._id,
          type: 'LIKE',
          post: postA._id,
          isRead: false
        }
      },
      { upsert: true }
    );

    await Notification.updateOne(
      {
        recipient: usersByUsername.noahc._id,
        sender: usersByUsername.avam._id,
        type: 'COMMENT',
        post: postB._id
      },
      {
        $setOnInsert: {
          recipient: usersByUsername.noahc._id,
          sender: usersByUsername.avam._id,
          type: 'COMMENT',
          post: postB._id,
          isRead: false
        }
      },
      { upsert: true }
    );

    await Notification.updateOne(
      {
        recipient: usersByUsername.miar._id,
        sender: usersByUsername.liamp._id,
        type: 'FOLLOW',
        post: null
      },
      {
        $setOnInsert: {
          recipient: usersByUsername.miar._id,
          sender: usersByUsername.liamp._id,
          type: 'FOLLOW',
          post: null,
          isRead: false
        }
      },
      { upsert: true }
    );
  }

  console.log('Demo seed complete.');
  console.log('Demo login password for all users: DemoPass123!');
  console.log('Users:', USERS.map((u) => u.email).join(', '));
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
