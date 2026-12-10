const express = require('express');
const fs = require('fs');
const path = require('path');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const DATA_DIR = path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

// إنشاء مجلد البيانات والملفات إذا لم تكن موجودة
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

function initializeData() {
    let data = { stores: {} };
    if (fs.existsSync(PRODUCTS_FILE)) {
        try { data = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf8')); } catch (e) { data = { stores: {} }; }
    }
    
    // إذا لم توجد متاجر، ننشئها ببيانات افتراضية
    if (!data.stores || Object.keys(data.stores).length === 0) {
        data = {
            "stores": {
                "hosam": {
                    "name": "حسام ماركت", "emoji": "🛒",
                    "categories": {
                        "food": { "name": "مواد غذائية", "products": [{ "id": "H001", "name": "أرز مصري", "price": 25, "available": true, "hasSizes": false }] }
                    }
                },
                "rose": {
                    "name": "روز للسيدات", "emoji": "👗",
                    "categories": {
                        "homewear": { "name": "ملابس بيتي", "products": [{ "id": "R001", "name": "بيجامة قطن", "price": 150, "available": true, "hasSizes": true, "sizes": {"S": 3, "M": 5} }] }
                    }
                }
            }
        };
        fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(data, null, 2));
    }
    if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, JSON.stringify({ "orders": [], "nextId": 1001 }, null, 2));
}
initializeData();

// ==================== مسارات الواجهات ====================
app.get('/store', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'store.html'));
});

// ==================== واجهات API ====================
// مسار جلب المنتجات (هذا ما كانت الصفحة الرئيسية تبحث عنه ولم تجده)
app.get('/api/products', (req, res) => {
    try {
        const data = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf8'));
        res.json(data);
    } catch (err) { 
        res.status(500).json({ error: 'خطأ في قراءة البيانات' }); 
    }
});

// مسار حفظ المنتجات من لوحة التحكم
app.post('/api/products', (req, res) => {
    try {
        fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(req.body, null, 2), 'utf8');
        res.json({ success: true });
    } catch (err) { 
        res.status(500).json({ error: err.message }); 
    }
});

// ==================== البوت ====================
const client = new Client({ 
    authStrategy: new LocalAuth(), 
    authTimeoutMs: 120000,
    puppeteer: { headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] } 
});
client.on('qr', qr => { qrcode.generate(qr, { small: true }); });
client.on('ready', () => { console.log('✅ البوت جاهز!'); });
client.initialize().catch(err => console.error(err));

// ==================== تشغيل الخادم ====================
const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🌐 الموقع: http://localhost:${PORT}`);
    console.log(`⚙️ لوحة التحكم: http://localhost:${PORT}/admin.html\n`);
});