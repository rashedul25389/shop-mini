import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// ===== Middleware =====
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
    console.log(`📋 ${req.method} ${req.url}`);
    next();
});

// ===== MongoDB Connection =====
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
    console.error('Error: MONGO_URI is not defined in .env');
    process.exit(1);
}
mongoose
    .connect(MONGO_URI, { dbName: 'shopmini_db' })
    .then(() => console.log('✅ MongoDB connected'))
    .catch((err) => console.error('❌ MongoDB connection error:', err));

// ===== Schemas & Models =====
const productSchema = new mongoose.Schema(
    {
        title: { type: String, required: true },
        short_description: { type: String, required: true },
        full_description: { type: String, required: true },
        price: { type: Number, required: true },
        image: { type: String },
        products_priority: { type: String, default: 'medium' },
    },
    { versionKey: false, timestamps: false } // timestamps বন্ধ, __v বন্ধ
);

const Product = mongoose.model('Product', productSchema, 'products');

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        email: { type: String, unique: true, required: true },
        password: { type: String, required: true },
        role: { type: String, default: 'user' },
    },
    { versionKey: false, timestamps: true }
);

const User = mongoose.model('User', userSchema, 'users');

// ===== Routes =====
// --- Root ---
app.get('/', (req, res) => {
    res.send('🚀 ShopMini API is running...');
});

// --- Products ---
// Get all products
app.get('/products', async (req, res) => {
    try {
        const products = await Product.find().sort({ _id: -1 });
        res.json(products);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get product by ID
app.get('/products/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product)
            return res.status(404).json({ message: 'Product not found' });
        res.json(product);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create product
app.post('/products', async (req, res) => {
    try {
        const {
            title,
            short_description,
            full_description,
            price,
            image,
            products_priority,
        } = req.body;

        const product = new Product({
            title,
            short_description,
            full_description,
            price,
            image,
            products_priority,
        });

        const saved = await product.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete product
app.delete('/products/:id', async (req, res) => {
    try {
        const deleted = await Product.findByIdAndDelete(req.params.id);
        if (!deleted)
            return res.status(404).json({ message: 'Product not found' });
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ===== Users / Auth =====
// Register
app.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password)
            return res.status(400).json({ message: 'All fields are required' });

        const exists = await User.findOne({ email });
        if (exists)
            return res.status(409).json({ message: 'User already exists' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
        });

        res.status(201).json({ success: true, userId: user._id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Registration failed' });
    }
});

// Login
app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password)
            return res
                .status(400)
                .json({ message: 'Email and password required' });

        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: 'User not found' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch)
            return res.status(401).json({ message: 'Invalid credentials' });

        res.json({
            success: true,
            userId: user._id,
            name: user.name,
            email: user.email,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Login failed' });
    }
});

// ===== Start Server =====
app.listen(PORT, () => console.log(`🔥 Server running on port ${PORT}`));
