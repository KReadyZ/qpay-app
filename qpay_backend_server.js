const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = 'qpay_data.json';

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

function loadData() {
    if (fs.existsSync(DATA_FILE)) {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    }
    return { users: [] };
}

function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

let data = loadData();

app.post('/api/register', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username dan password harus diisi' });
    }
    
    const existingUser = data.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (existingUser) {
        return res.status(400).json({ error: 'Username sudah terdaftar' });
    }
    
    const newUser = {
        username,
        password,
        balance: 0,
        transactions: []
    };
    
    data.users.push(newUser);
    saveData(data);
    
    res.json({ message: 'Registrasi berhasil', username: newUser.username });
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    
    const user = data.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) {
        return res.status(404).json({ error: 'Username tidak ditemukan' });
    }
    
    if (user.password !== password) {
        return res.status(401).json({ error: 'Password salah' });
    }
    
    res.json({
        message: 'Login berhasil',
        user: {
            username: user.username,
            balance: user.balance,
            transactions: user.transactions
        }
    });
});

app.get('/api/user/:username', (req, res) => {
    const user = data.users.find(u => u.username.toLowerCase() === req.params.username.toLowerCase());
    if (!user) {
        return res.status(404).json({ error: 'User tidak ditemukan' });
    }
    
    res.json({
        username: user.username,
        balance: user.balance,
        transactions: user.transactions
    });
});

app.post('/api/topup', (req, res) => {
    const { username, amount } = req.body;
    
    const user = data.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) {
        return res.status(404).json({ error: 'User tidak ditemukan' });
    }
    
    if (amount <= 0) {
        return res.status(400).json({ error: 'Jumlah harus positif' });
    }
    
    user.balance += amount;
    user.transactions.push({
        time: new Date().toLocaleString('id-ID'),
        type: 'Top-up',
        amount: amount,
        balance: user.balance
    });
    
    saveData(data);
    res.json({ message: 'Top-up berhasil', balance: user.balance });
});

app.post('/api/buy-token', (req, res) => {
    const { username, packageIndex, meterID } = req.body;
    const packages = [50000, 100000, 200000];
    const price = packages[packageIndex];
    
    const user = data.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) {
        return res.status(404).json({ error: 'User tidak ditemukan' });
    }
    
    if (user.balance < price) {
        return res.status(400).json({ error: 'Saldo tidak cukup' });
    }
    
    user.balance -= price;
    user.transactions.push({
        time: new Date().toLocaleString('id-ID'),
        type: 'Token Listrik',
        amount: -price,
        detail: meterID,
        balance: user.balance
    });
    
    saveData(data);
    res.json({ message: 'Pembelian token berhasil', balance: user.balance });
});

app.post('/api/buy-kuota', (req, res) => {
    const { username, packageIndex, phoneNumber } = req.body;
    const packages = [10000, 9000, 8000];
    const price = packages[packageIndex];
    
    const user = data.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) {
        return res.status(404).json({ error: 'User tidak ditemukan' });
    }
    
    if (user.balance < price) {
        return res.status(400).json({ error: 'Saldo tidak cukup' });
    }
    
    user.balance -= price;
    user.transactions.push({
        time: new Date().toLocaleString('id-ID'),
        type: 'Beli Kuota',
        amount: -price,
        detail: phoneNumber,
        balance: user.balance
    });
    
    saveData(data);
    res.json({ message: 'Pembelian kuota berhasil', balance: user.balance });
});

app.post('/api/transfer', (req, res) => {
    const { fromUsername, toUsername, amount } = req.body;
    
    const fromUser = data.users.find(u => u.username.toLowerCase() === fromUsername.toLowerCase());
    const toUser = data.users.find(u => u.username.toLowerCase() === toUsername.toLowerCase());
    
    if (!fromUser) {
        return res.status(404).json({ error: 'User pengirim tidak ditemukan' });
    }
    
    if (!toUser) {
        return res.status(404).json({ error: 'User tujuan tidak ditemukan' });
    }
    
    if (fromUser.balance < amount) {
        return res.status(400).json({ error: 'Saldo tidak cukup' });
    }
    
    fromUser.balance -= amount;
    toUser.balance += amount;
    
    fromUser.transactions.push({
        time: new Date().toLocaleString('id-ID'),
        type: 'Transfer Out',
        amount: -amount,
        to: toUser.username,
        balance: fromUser.balance
    });
    
    toUser.transactions.push({
        time: new Date().toLocaleString('id-ID'),
        type: 'Transfer In',
        amount: amount,
        from: fromUser.username,
        balance: toUser.balance
    });
    
    saveData(data);
    res.json({ message: 'Transfer berhasil', balance: fromUser.balance });
});

app.listen(PORT, () => {
    console.log(`🚀 QPay Server running on port ${PORT}`);
    console.log(`📁 Data saved in: ${DATA_FILE}`);
});
