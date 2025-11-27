// server.js
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// =====================
// MongoDB Connect
// =====================
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
    console.error('Error: MONGO_URI is not defined in .env');
    process.exit(1);
}

mongoose
    .connect(MONGO_URI, { dbName: 'shopmini_db' })
    .then(() => console.log('MongoDB connected'))
    .catch((err) => console.error('MongoDB connection error:', err));

// =====================
// Product Schema & Model
// =====================
const productSchema = new mongoose.Schema(
    {
        title: { type: String, required: true },
        short: String,
        desc: String,
        price: Number,
        img: String,
        products_priority: { type: String, default: 'medium' },
    },
    { timestamps: true }
);

const Product = mongoose.model('Product', productSchema, 'products');

// =====================
// Routes
// =====================

// GET all products
app.get('/products', async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });
        res.json(products);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET product by ID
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

// POST add new product
app.post('/products', async (req, res) => {
    try {
        const { title, short, desc, price, img, products_priority } = req.body;
        const product = new Product({
            title,
            short,
            desc,
            price,
            img,
            products_priority,
        });
        const saved = await product.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE product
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

// =====================
// Start Server
// =====================
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
