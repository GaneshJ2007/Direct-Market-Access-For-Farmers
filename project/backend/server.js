const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

// Simple, minimal Express server using MongoDB (mongoose)
// Connects to: mongodb://localhost:27017/myDatabase (or set MONGO_URI env var)

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Simple request logger for debugging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  if (req.method !== 'GET') console.log('Body:', req.body);
  next();
});

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/myDatabase';

mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// After connecting, attempt to seed vendor items for local dev convenience
mongoose.connection.on('connected', () => {
  seedVendorItemsIfEmpty();
});

const userSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: String,
  email: { type: String, required: true, unique: true },
  password: String,
  role: String
}, { timestamps: true }); // adds createdAt and updatedAt

const orderSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: String,
  items: Array,
  total: Number,
  shippingInfo: Object,
  paymentInfo: Object
}, { timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' } });


const User = mongoose.model('User', userSchema);
const Order = mongoose.model('Order', orderSchema);
// Feedback model
const feedbackSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: String,
  rating: Number,
  comments: String
}, { timestamps: true });

// Vendor items (products) model for persistence
const vendorItemSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: String,
  price: Number,
  description: String,
  category: String,
  image: String,
  farmerId: String,
  stock: Number,
  unit: String
}, { timestamps: true });

const Feedback = mongoose.model('Feedback', feedbackSchema);
const VendorItem = mongoose.model('VendorItem', vendorItemSchema);
// Login events storage removed per request (no Login model)

// Register
app.post('/register', async (req, res) => {
  let { name, email, password, role, isFarmer, isCustomer } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password required' });

  // normalize role: accept role string (case-insensitive) or boolean flags
  if (role && typeof role === 'string') role = role.trim().toLowerCase();
  if (!role) {
    if (isFarmer) role = 'farmer';
    else if (isCustomer) role = 'customer';
  }

  if (!role || !['farmer', 'customer'].includes(role)) return res.status(400).json({ error: 'Invalid or missing role (use "farmer" or "customer")' });

  try {
    const existing = await User.findOne({ email }).exec();
    if (existing) {
      // If user already exists, return the existing user (without password) so client can treat as logged-in
      const existingObj = existing.toObject();
      delete existingObj.password;
      return res.status(200).json({ message: 'User already exists', user: existingObj });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = new User({ id: uuidv4(), name, email, password: hashed, role });
    await user.save();

    const userObj = user.toObject();
    delete userObj.password;
    res.status(201).json({ message: 'User registered', user: userObj });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Login
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  try {
    const user = await User.findOne({ email }).exec();
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    if (!await bcrypt.compare(password, user.password)) return res.status(401).json({ error: 'Invalid credentials' });

    const obj = user.toObject();
    delete obj.password;
    res.json({ user: obj });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create order
app.post('/orders', async (req, res) => {
  const { userId, items, total, shippingInfo, paymentInfo } = req.body;
  if (!userId || !items || !total || !shippingInfo) return res.status(400).json({ error: 'Missing fields' });

  try {
  const order = new Order({ id: uuidv4(), userId, items, total, shippingInfo, paymentInfo: paymentInfo ? { ...paymentInfo, cardNumber: '**** **** **** ****' } : null });
    await order.save();
    res.status(201).json({ message: 'Order placed', orderId: order.id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Debug endpoints (local dev only)
app.get('/debug/users', async (req, res) => {
  try {
    const users = await User.find({}, '-password -__v').lean().exec();
    res.json({ users });
  } catch (e) {
    console.error('Debug users error', e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/debug/orders', async (req, res) => {
  try {
    const orders = await Order.find({}, '-__v').lean().exec();
    res.json({ orders });
  } catch (e) {
    console.error('Debug orders error', e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Feedback endpoint
app.post('/feedback', async (req, res) => {
  const { userId, rating, comments } = req.body;
  if (typeof rating !== 'number' || rating < 0 || rating > 5) return res.status(400).json({ error: 'Rating must be a number between 0 and 5' });
  try {
    const fb = new Feedback({ id: uuidv4(), userId: userId || null, rating, comments: comments || '' });
    await fb.save();
    res.status(201).json({ message: 'Feedback saved' });
  } catch (e) {
    console.error('Feedback save error', e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Vendor items (products) CRUD
app.get('/vendoritems', async (req, res) => {
  try {
    const items = await VendorItem.find({}, '-__v').lean().exec();
    res.json({ items });
  } catch (e) {
    console.error('VendorItems get error', e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/vendoritems', async (req, res) => {
  const { name, price, description, category, image, farmerId, stock, unit } = req.body;
  if (!name || typeof price === 'undefined') return res.status(400).json({ error: 'Missing name or price' });
  try {
    const item = new VendorItem({ id: uuidv4(), name, price, description, category, image, farmerId, stock, unit });
    await item.save();
    res.status(201).json({ message: 'Vendor item created', itemId: item.id });
  } catch (e) {
    console.error('VendorItem create error', e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/vendoritems/:id', async (req, res) => {
  const id = req.params.id;
  try {
    const updated = await VendorItem.findOneAndUpdate({ id }, { $set: req.body }, { new: true }).lean().exec();
    if (!updated) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Vendor item updated', item: updated });
  } catch (e) {
    console.error('VendorItem update error', e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/vendoritems/:id', async (req, res) => {
  const id = req.params.id;
  try {
    const removed = await VendorItem.findOneAndDelete({ id }).lean().exec();
    if (!removed) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Vendor item deleted' });
  } catch (e) {
    console.error('VendorItem delete error', e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Seed vendor items if collection is empty (useful for local dev)
const defaultVendorItems = [
  {
    id: 'tomato-1',
    name: 'Tomato',
    price: 0.06,
    description: 'Fresh vine-ripened tomatoes, juicy and sweet.',
    category: 'Vegetables',
    image: 'https://images.pexels.com/photos/533280/pexels-photo-533280.jpeg',
    farmerId: '1',
    stock: 100,
    unit: 'kg'
  },
  {
    id: 'potato-1',
    name: 'Potato',
    price: 0.04,
    description: 'Starchy potatoes, great for roasting and mashing.',
    category: 'Vegetables',
    image: 'data:image/webp;base64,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
    farmerId: '1',
    stock: 200,
    unit: 'kg'
  },
 
  {
    id: 'carrot-1',
    name: 'Carrot',
    price: 0.05,
    description: 'Crunchy, sweet carrots full of vitamins.',
    category: 'Vegetables',
    image: 'https://th.bing.com/th/id/OIP.TJqnAHySJZmW6X8alK7yeAHaEK?w=290&h=180&c=7&r=0&o=7&cb=12&dpr=1.3&pid=1.7&rm=3',
    farmerId: '1',
    stock: 150,
    unit: 'kg'
  },
  {
    id: 'apple-1',
    name: 'Apple',
    price: 0.3,
    description: 'Crisp and juicy apples, perfect for snacking.',
    category: 'Fruits',
    image: 'https://images.pexels.com/photos/102104/pexels-photo-102104.jpeg',
    farmerId: '1',
    stock: 80,
    unit: 'kg'
  }
];

async function seedVendorItemsIfEmpty() {
  try {
    const count = await VendorItem.countDocuments().exec();
    if (count === 0) {
      await VendorItem.insertMany(defaultVendorItems);
      console.log(`Seeded ${defaultVendorItems.length} vendor items`);
    } else {
      console.log(`Vendor items already exist (${count} documents)`);
    }
  } catch (e) {
    console.error('Vendor items seed error:', e);
  }
}

// Expose an endpoint to trigger seeding manually
app.post('/seed/vendoritems', async (req, res) => {
  try {
    const count = await VendorItem.countDocuments().exec();
    if (count > 0) return res.json({ message: 'Already seeded', count });
    await VendorItem.insertMany(defaultVendorItems);
    res.json({ message: 'Seeded', count: defaultVendorItems.length });
  } catch (e) {
    console.error('Seed endpoint error', e);
    res.status(500).json({ error: 'Server error' });
  }
});

// /debug/logins endpoint removed per request

// Start server with automatic port fallback if the desired port is in use
const MAX_PORT_TRIES = 10;
function startServer(port, attemptsLeft = MAX_PORT_TRIES) {
  const server = app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      console.warn(`Port ${port} in use, trying ${port + 1}...`);
      setTimeout(() => startServer(port + 1, attemptsLeft - 1), 200);
    } else {
      console.error('Failed to start server:', err);
      process.exit(1);
    }
  });
}

startServer(Number(process.env.PORT) || PORT);
