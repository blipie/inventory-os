// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json()); // Allows us to read JSON data sent from frontend

// --- CONFIGURATION ---
// Ideally, put these in a .env file, but for now we can paste them here
const SUPABASE_URL = 'https://eiybsseelbexlltemjjq.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpeWJzc2VlbGJleGxsdGVtampxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0OTMzMDEsImV4cCI6MjA4NDA2OTMwMX0.pVfq3mbRwW5VqgCCb2BmZKlQ-bJ1sXnc4_GSNEWdAqU';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// --- ROUTES ---

// 1. GET ALL PRODUCTS
// Usage: GET http://localhost:3000/products
app.get('/products', async (req, res) => {
    const { data, error } = await supabase
        .from('products')
        .select(`
            *,
            categories (name),
            suppliers (name)
        `); // This joins the tables to get category/supplier names!

    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
});

// 2. CREATE A NEW PRODUCT
// Usage: POST http://localhost:3000/products
app.post('/products', async (req, res) => {
    const { name, sku, price, category_id, supplier_id } = req.body;
    
    const { data, error } = await supabase
        .from('products')
        .insert([{ name, sku, price, category_id, supplier_id }])
        .select();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
});

// 3. HANDLE TRANSACTIONS (STOCK IN/OUT)
// Usage: POST http://localhost:3000/transactions
app.post('/transactions', async (req, res) => {
    const { product_id, type, quantity_changed, reason } = req.body;

    // VALIDATION: Don't allow negative numbers
    if (quantity_changed <= 0) {
        return res.status(400).json({ error: "Quantity must be positive" });
    }

    // INSERT Transaction
    // *NOTE*: We don't need to update product quantity here.
    // Your Supabase SQL Trigger handles that automatically!
    const { data, error } = await supabase
        .from('transactions')
        .insert([{ product_id, type, quantity_changed, reason }])
        .select();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ message: "Transaction recorded", transaction: data });
});

// --- NEW ROUTES FOR DROPDOWNS ---

// 4. GET CATEGORIES
app.get('/categories', async (req, res) => {
    const { data, error } = await supabase.from('categories').select('*');
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
});

// 5. GET SUPPLIERS
app.get('/suppliers', async (req, res) => {
    const { data, error } = await supabase.from('suppliers').select('*');
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
});

// --- START SERVER ---
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Inventory API running on http://localhost:${PORT}`);
});