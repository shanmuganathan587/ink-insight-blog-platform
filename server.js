require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 50 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true }
}, { timestamps: true });

const commentSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: { type: String, required: true },
  text: { type: String, required: true, trim: true, maxlength: 1000 }
}, { timestamps: true });

const postSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  excerpt: { type: String, trim: true, maxlength: 240, default: '' },
  content: { type: String, required: true, trim: true, maxlength: 20000 },
  category: { type: String, trim: true, maxlength: 40, default: 'General' },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: { type: String, required: true },
  comments: [commentSchema]
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
const Post = mongoose.model('Post', postSchema);

function createToken(user) {
  return jwt.sign({ id: user._id.toString(), name: user.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ message: 'Please sign in to continue.' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Your session expired. Please sign in again.' });
  }
}

app.post('/api/auth/register', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (name.length < 2) return res.status(400).json({ message: 'Name must contain at least 2 characters.' });
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    if (await User.findOne({ email })) return res.status(409).json({ message: 'An account with this email already exists.' });
    const hash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: hash });
    res.status(201).json({ token: createToken(user), user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) { res.status(500).json({ message: 'Could not create account.' }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Email or password is incorrect.' });
    res.json({ token: createToken(user), user: { id: user._id, name: user.name, email: user.email } });
  } catch { res.status(500).json({ message: 'Could not sign in.' }); }
});

app.get('/api/auth/me', auth, async (req, res) => {
  const user = await User.findById(req.user.id).select('_id name email');
  if (!user) return res.status(404).json({ message: 'Account not found.' });
  res.json({ user: { id: user._id, name: user.name, email: user.email } });
});

app.get('/api/posts', async (req, res) => {
  try {
    const filter = {};
    if (req.query.search) {
      const term = String(req.query.search).slice(0, 80);
      filter.$or = [{ title: { $regex: term, $options: 'i' } }, { excerpt: { $regex: term, $options: 'i' } }, { content: { $regex: term, $options: 'i' } }, { category: { $regex: term, $options: 'i' } }];
    }
    if (req.query.category && req.query.category !== 'All') filter.category = req.query.category;
    const posts = await Post.find(filter).sort({ createdAt: -1 }).select('-comments').lean();
    res.json(posts.map(p => ({ ...p, commentCount: 0 })));
  } catch { res.status(500).json({ message: 'Could not load posts.' }); }
});

app.get('/api/posts/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid post ID.' });
    const post = await Post.findById(req.params.id).lean();
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    res.json(post);
  } catch { res.status(500).json({ message: 'Could not load this post.' }); }
});

app.post('/api/posts', auth, async (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    const content = String(req.body.content || '').trim();
    if (title.length < 4 || content.length < 20) return res.status(400).json({ message: 'Title needs 4 characters and article needs at least 20 characters.' });
    const post = await Post.create({ title, content, excerpt: String(req.body.excerpt || '').trim(), category: String(req.body.category || 'General').trim(), author: req.user.id, authorName: req.user.name });
    res.status(201).json(post);
  } catch { res.status(500).json({ message: 'Could not publish your post.' }); }
});

app.put('/api/posts/:id', auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid post ID.' });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    if (post.author.toString() !== req.user.id) return res.status(403).json({ message: 'You can only edit your own posts.' });
    const title = String(req.body.title || '').trim();
    const content = String(req.body.content || '').trim();
    if (title.length < 4 || content.length < 20) return res.status(400).json({ message: 'Title needs 4 characters and article needs at least 20 characters.' });
    post.title = title; post.content = content;
    post.excerpt = String(req.body.excerpt || '').trim();
    post.category = String(req.body.category || 'General').trim();
    await post.save();
    res.json(post);
  } catch { res.status(500).json({ message: 'Could not update your post.' }); }
});

app.delete('/api/posts/:id', auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid post ID.' });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    if (post.author.toString() !== req.user.id) return res.status(403).json({ message: 'You can only delete your own posts.' });
    await post.deleteOne();
    res.json({ message: 'Post deleted.' });
  } catch { res.status(500).json({ message: 'Could not delete your post.' }); }
});

app.post('/api/posts/:id/comments', auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid post ID.' });
    const text = String(req.body.text || '').trim();
    if (!text || text.length > 1000) return res.status(400).json({ message: 'Comment must be between 1 and 1000 characters.' });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    post.comments.push({ author: req.user.id, authorName: req.user.name, text });
    await post.save();
    res.status(201).json(post.comments[post.comments.length - 1]);
  } catch { res.status(500).json({ message: 'Could not add comment.' }); }
});

app.delete('/api/posts/:postId/comments/:commentId', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found.' });
    if (comment.author.toString() !== req.user.id && post.author.toString() !== req.user.id) return res.status(403).json({ message: 'You cannot delete this comment.' });
    comment.deleteOne(); await post.save();
    res.json({ message: 'Comment deleted.' });
  } catch { res.status(500).json({ message: 'Could not delete comment.' }); }
});

app.get('/api/health', (req, res) => res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const port = process.env.PORT || 3000;
if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
  console.error('Missing MONGODB_URI or JWT_SECRET. Copy .env.example to .env and fill in the values.');
  process.exit(1);
}
mongoose.connect(process.env.MONGODB_URI)
  .then(() => { console.log('MongoDB connected successfully.'); app.listen(port, () => console.log(`Blog Platform running at http://localhost:${port}`)); })
  .catch(err => { console.error('MongoDB connection failed:', err.message); process.exit(1); });
