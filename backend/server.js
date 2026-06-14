const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.set('trust proxy', true);

// Middleware
app.use(cors());
app.use(express.json());

// ================= DATABASE CONNECTION (WITH FALLBACK) =================

async function connectDB() {
  const localUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/url_shortener';
  try {
    console.log(`Attempting database connection to ${localUri}...`);
    await mongoose.connect(localUri, { serverSelectionTimeoutMS: 2000 });
    console.log('MongoDB connected successfully to local instance.');
  } catch (err) {
    console.log('Local MongoDB connection failed. Initializing in-memory database fallback...');
    try {
      const mongoServer = await MongoMemoryServer.create();
      const memoryUri = mongoServer.getUri();
      console.log(`In-memory MongoDB started at: ${memoryUri}`);
      await mongoose.connect(memoryUri);
      console.log('Connected to in-memory MongoDB database successfully!');
    } catch (memErr) {
      console.error('Failed to initialize in-memory database:', memErr);
      process.exit(1);
    }
  }
}
connectDB();

// ================= DATABASE SCHEMAS & MODELS =================

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const UrlSchema = new mongoose.Schema({
  originalUrl: { type: String, required: true },
  shortCode: { type: String, required: true, unique: true },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  expiresAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

const AnalyticsSchema = new mongoose.Schema({
  urlId: { type: mongoose.Schema.Types.ObjectId, ref: 'Url', required: true },
  timestamp: { type: Date, default: Date.now },
  ip: { type: String },
  userAgent: { type: String },
  browser: { type: String },
  device: { type: String }
});

const User = mongoose.model('User', UserSchema);
const Url = mongoose.model('Url', UrlSchema);
const Analytics = mongoose.model('Analytics', AnalyticsSchema);

// ================= JWT AUTHENTICATION MIDDLEWARE =================

const auth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkey12345!');
    const user = await User.findById(decoded.id);
    if (!user) {
      throw new Error();
    }
    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Please log in to continue.' });
  }
};

// Helper: Custom Browser & Device Parser from User-Agent String
function parseUserAgent(uaString) {
  let browser = 'Other';
  let device = 'Desktop';
  if (!uaString) return { browser, device };

  if (uaString.includes('Firefox')) browser = 'Firefox';
  else if (uaString.includes('Chrome') && !uaString.includes('Chromium')) browser = 'Chrome';
  else if (uaString.includes('Safari') && !uaString.includes('Chrome')) browser = 'Safari';
  else if (uaString.includes('Edge')) browser = 'Edge';
  else if (uaString.includes('MSIE') || uaString.includes('Trident')) browser = 'IE';

  if (/Mobi|Android|iPhone|iPad|iPod/i.test(uaString)) {
    device = 'Mobile';
    if (/iPad|Tablet/i.test(uaString)) device = 'Tablet';
  }
  return { browser, device };
}

// ================= API ENDPOINTS =================

// Signup Route
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password || password.length < 6) {
      return res.status(400).json({ error: 'Please enter a valid email and a password of at least 6 characters.' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'This email is already in use.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ email, password: hashedPassword });
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'supersecretkey12345!', { expiresIn: '7d' });
    res.status(201).json({ token, email: user.email });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Error creating user account.' });
  }
});

// Login Route
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'Invalid login details.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid login details.' });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'supersecretkey12345!', { expiresIn: '7d' });
    res.json({ token, email: user.email });
  } catch (error) {
    res.status(500).json({ error: 'Login server error.' });
  }
});

// Check current user
app.get('/api/auth/me', auth, (req, res) => {
  res.json({ email: req.user.email });
});

// Shorten new URL
app.post('/api/urls', auth, async (req, res) => {
  try {
    const { originalUrl, customAlias, expiresAt } = req.body;

    // Validate Input URL format
    try {
      new URL(originalUrl);
    } catch (_) {
      return res.status(400).json({ error: 'Input must be a valid absolute URL (e.g., https://example.com).' });
    }

    let code;
    if (customAlias) {
      const cleanAlias = customAlias.trim().replace(/[^a-zA-Z0-9-_]/g, '');
      if (!cleanAlias) {
        return res.status(400).json({ error: 'Alias contains invalid characters.' });
      }
      const existing = await Url.findOne({ shortCode: cleanAlias });
      if (existing) {
        return res.status(400).json({ error: 'This custom alias is already taken.' });
      }
      code = cleanAlias;
    } else {
      let unique = false;
      while (!unique) {
        code = Math.random().toString(36).substring(2, 8);
        const check = await Url.findOne({ shortCode: code });
        if (!check) unique = true;
      }
    }

    const newUrl = new Url({
      originalUrl,
      shortCode: code,
      creator: req.user._id,
      expiresAt: expiresAt ? new Date(expiresAt) : null
    });

    await newUrl.save();
    res.status(201).json(newUrl);
  } catch (error) {
    res.status(500).json({ error: 'Could not create shortened URL.' });
  }
});

// Bulk URL Shortening
app.post('/api/urls/bulk', auth, async (req, res) => {
  try {
    const { urls } = req.body;
    if (!urls || !Array.isArray(urls)) {
      return res.status(400).json({ error: 'Payload must contain an array of url items.' });
    }

    const createdUrls = [];
    for (const item of urls) {
      const { originalUrl, customAlias, expiresAt } = item;
      
      // Skip invalid URLs
      try {
        new URL(originalUrl);
      } catch (_) {
        continue;
      }

      let code;
      if (customAlias) {
        const cleanAlias = customAlias.trim().replace(/[^a-zA-Z0-9-_]/g, '');
        const existing = await Url.findOne({ shortCode: cleanAlias });
        if (existing || !cleanAlias) {
          // Fallback to random if custom alias is taken
          let unique = false;
          while (!unique) {
            code = Math.random().toString(36).substring(2, 8);
            const check = await Url.findOne({ shortCode: code });
            if (!check) unique = true;
          }
        } else {
          code = cleanAlias;
        }
      } else {
        let unique = false;
        while (!unique) {
          code = Math.random().toString(36).substring(2, 8);
          const check = await Url.findOne({ shortCode: code });
          if (!check) unique = true;
        }
      }

      const newUrl = new Url({
        originalUrl,
        shortCode: code,
        creator: req.user._id,
        expiresAt: expiresAt ? new Date(expiresAt) : null
      });

      await newUrl.save();
      createdUrls.push(newUrl);
    }

    res.status(201).json({ count: createdUrls.length, urls: createdUrls });
  } catch (error) {
    res.status(500).json({ error: 'Failed to process bulk URL creation.' });
  }
});

// Fetch user's shortened URLs
app.get('/api/urls', auth, async (req, res) => {
  try {
    const urls = await Url.find({ creator: req.user._id }).sort({ createdAt: -1 });
    const urlsWithStats = await Promise.all(urls.map(async (url) => {
      const clickCount = await Analytics.countDocuments({ urlId: url._id });
      return {
        ...url.toObject(),
        clickCount
      };
    }));
    res.json(urlsWithStats);
  } catch (error) {
    res.status(500).json({ error: 'Could not load your links.' });
  }
});

// Edit destination URL
app.put('/api/urls/:id', auth, async (req, res) => {
  try {
    const { originalUrl } = req.body;
    try {
      new URL(originalUrl);
    } catch (_) {
      return res.status(400).json({ error: 'Please provide a valid destination URL.' });
    }

    const url = await Url.findOneAndUpdate(
      { _id: req.params.id, creator: req.user._id },
      { originalUrl },
      { new: true }
    );

    if (!url) {
      return res.status(404).json({ error: 'Link not found or unauthorized.' });
    }
    res.json(url);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update link.' });
  }
});

// Delete shortened URL
app.delete('/api/urls/:id', auth, async (req, res) => {
  try {
    const url = await Url.findOneAndDelete({ _id: req.params.id, creator: req.user._id });
    if (!url) {
      return res.status(404).json({ error: 'Link not found or unauthorized.' });
    }
    await Analytics.deleteMany({ urlId: url._id });
    res.json({ message: 'Deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete link.' });
  }
});

// Detailed stats for a short link
app.get('/api/urls/:id/stats', auth, async (req, res) => {
  try {
    const url = await Url.findOne({ _id: req.params.id, creator: req.user._id });
    if (!url) {
      return res.status(404).json({ error: 'Link not found.' });
    }

    const clickCount = await Analytics.countDocuments({ urlId: url._id });
    const lastVisitLog = await Analytics.findOne({ urlId: url._id }).sort({ timestamp: -1 });
    const recentVisits = await Analytics.find({ urlId: url._id }).sort({ timestamp: -1 }).limit(10);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const trendData = await Analytics.aggregate([
      {
        $match: {
          urlId: url._id,
          timestamp: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          clicks: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const dailyTrends = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toISOString().split('T')[0];
      const match = trendData.find(item => item._id === dateStr);
      dailyTrends.push({
        date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        clicks: match ? match.clicks : 0
      });
    }

    const browserStats = await Analytics.aggregate([
      { $match: { urlId: url._id } },
      { $group: { _id: '$browser', count: { $sum: 1 } } }
    ]);

    const deviceStats = await Analytics.aggregate([
      { $match: { urlId: url._id } },
      { $group: { _id: '$device', count: { $sum: 1 } } }
    ]);

    res.json({
      url,
      clickCount,
      lastVisited: lastVisitLog ? lastVisitLog.timestamp : null,
      recentVisits,
      dailyTrends,
      browserStats,
      deviceStats
    });
  } catch (error) {
    res.status(500).json({ error: 'Error generating analytics report.' });
  }
});

// ================= PUBLIC LINK STATS ROUTE =================

app.get('/api/public/urls/:code/stats', async (req, res) => {
  try {
    const url = await Url.findOne({ shortCode: req.params.code });
    if (!url) {
      return res.status(404).json({ error: 'Link not found.' });
    }

    const clickCount = await Analytics.countDocuments({ urlId: url._id });
    const lastVisitLog = await Analytics.findOne({ urlId: url._id }).sort({ timestamp: -1 });
    const recentVisits = await Analytics.find({ urlId: url._id }).sort({ timestamp: -1 }).limit(10);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const trendData = await Analytics.aggregate([
      {
        $match: {
          urlId: url._id,
          timestamp: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          clicks: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const dailyTrends = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toISOString().split('T')[0];
      const match = trendData.find(item => item._id === dateStr);
      dailyTrends.push({
        date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        clicks: match ? match.clicks : 0
      });
    }

    const browserStats = await Analytics.aggregate([
      { $match: { urlId: url._id } },
      { $group: { _id: '$browser', count: { $sum: 1 } } }
    ]);

    const deviceStats = await Analytics.aggregate([
      { $match: { urlId: url._id } },
      { $group: { _id: '$device', count: { $sum: 1 } } }
    ]);

    res.json({
      url: {
        originalUrl: url.originalUrl,
        shortCode: url.shortCode,
        createdAt: url.createdAt,
        expiresAt: url.expiresAt
      },
      clickCount,
      lastVisited: lastVisitLog ? lastVisitLog.timestamp : null,
      recentVisits,
      dailyTrends,
      browserStats,
      deviceStats
    });
  } catch (error) {
    res.status(500).json({ error: 'Error generating public stats.' });
  }
});

// ================= SERVER-SIDE LINK REDIRECT =================

app.get('/r/:code', async (req, res) => {
  try {
    const url = await Url.findOne({ shortCode: req.params.code });
    if (!url) {
      return res.status(404).send('<h1>Link Not Found</h1><p>The link does not exist or has been removed.</p>');
    }

    // Check expiration
    if (url.expiresAt && new Date() > new Date(url.expiresAt)) {
      return res.status(410).send('<h1>Link Expired</h1><p>This link has reached its expiration date.</p>');
    }

    // Log visit
    let ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
    if (Array.isArray(ip)) {
      ip = ip[0];
    }
    if (typeof ip === 'string') {
      if (ip.includes(',')) {
        ip = ip.split(',')[0].trim();
      }
      // Clean up IPv4-mapped IPv6 address prefix (e.g., ::ffff:127.0.0.1 -> 127.0.0.1)
      if (ip.startsWith('::ffff:')) {
        ip = ip.substring(7);
      }
      // Clean up loopback IPv6 notation for local testing (convert ::1 to 127.0.0.1)
      if (ip === '::1') {
        ip = '127.0.0.1';
      }
    } else {
      ip = '127.0.0.1';
    }

    const userAgentStr = req.headers['user-agent'] || '';
    const { browser, device } = parseUserAgent(userAgentStr);

    const log = new Analytics({
      urlId: url._id,
      ip,
      userAgent: userAgentStr,
      browser,
      device
    });
    log.save().catch(err => console.error('Error recording analytics log:', err));

    res.redirect(302, url.originalUrl);
  } catch (error) {
    res.status(500).send('<h1>Internal Server Error</h1>');
  }
});

app.listen(PORT, () => {
  console.log(`Backend server listening on port ${PORT}`);
});