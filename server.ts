import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import type {
  MallData,
  Order,
  OrderStatus,
  OrdersData,
  Product,
  Store,
  StoreImageKey,
  StoreThemeKey,
} from './src/types/mall.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

const VALID_THEMES: StoreThemeKey[] = [
  'emerald',
  'rose',
  'slate',
  'amber',
  'indigo',
  'teal',
];

const VALID_IMAGE_KEYS: StoreImageKey[] = [
  'hosam',
  'rose',
  'concept',
  'rose_lingerie',
];

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'new',
  'preparing',
  'delivered',
  'cancelled',
];

function createDefaultMallData(): MallData {
  return {
    mallName: 'مول الشامل',
    mallTagline: 'وجهة تسوّق عصرية تجمع متاجرك المفضلة في تجربة واحدة سريعة ومباشرة',
    stores: {
      hosam: {
        id: 'hosam',
        name: 'حسام ماركت',
        emoji: '🛒',
        phone: '201014008998',
        tagline: 'كل احتياجات المنزل الطازجة بأسعار تنافسية',
        description:
          'بقالة وعطارة يومية، ألبان طازجة، عصائر طبيعية، منظفات منزلية، وباقات عروض اقتصادية.',
        theme: 'emerald',
        imageKey: 'hosam',
        active: true,
        categories: {
          food: {
            name: 'بقالة وعطارة',
            description: 'أساسيات المطبخ والحبوب والزيوت والتوابل الطازجة',
            products: [
              {
                id: 'H001',
                name: 'أرز مصري فاخر 1 كجم',
                price: 35,
                desc: 'حبة قصيرة منتقاة بعناية سريعة الطهي',
                available: true,
                hasSizes: false,
                badge: 'الأكثر طلباً',
              },
              {
                id: 'H002',
                name: 'زيت ذرة نقي 1 لتر',
                price: 95,
                desc: 'زيت نباتي خفيف مثالي للطبخ اليومي',
                available: true,
                hasSizes: false,
              },
              {
                id: 'H003',
                name: 'مكرونة قلم إيطالية 400 جم',
                price: 18,
                desc: 'قمح صلب عالي الجودة',
                available: true,
                hasSizes: false,
              },
              {
                id: 'H004',
                name: 'بهارات وتوابل مشكلة 200 جم',
                price: 45,
                desc: 'خلطة عطارة طازجة مطحونة يومياً',
                available: true,
                hasSizes: false,
              },
            ],
          },
          dairy: {
            name: 'ألبان ومنتجاتها',
            description: 'أجبان وحليب وزبادي طازج يومياً',
            products: [
              {
                id: 'H101',
                name: 'حليب كامل الدسم 1 لتر',
                price: 42,
                desc: 'حليب طبيعي معبأ بعناية',
                available: true,
                hasSizes: false,
              },
              {
                id: 'H102',
                name: 'جبن أبيض طبيعي 500 جم',
                price: 85,
                desc: 'قوام كريمي وطعم غني قليل الملح',
                available: true,
                hasSizes: false,
                badge: 'طازج اليوم',
              },
              {
                id: 'H103',
                name: 'زبدة بلدي صافية 500 جم',
                price: 165,
                desc: 'نكهة أصلية للطبخ والحلويات',
                available: true,
                hasSizes: false,
              },
            ],
          },
          juices: {
            name: 'عصائر ومشروبات',
            description: 'عصائر طبيعية ومشروبات منعشة',
            products: [
              {
                id: 'H201',
                name: 'عصير مانجو طبيعي 1 لتر',
                price: 48,
                desc: 'بدون ألوان صناعية بنكهة المانجو الطبيعية',
                available: true,
                hasSizes: false,
              },
              {
                id: 'H202',
                name: 'عصير برتقال طازج 1 لتر',
                price: 40,
                desc: 'غني بفيتامين سي ومنعش',
                available: true,
                hasSizes: false,
              },
            ],
          },
          cleaning: {
            name: 'منظفات وأدواتها',
            description: 'كل مستلزمات النظافة والعناية بالمنزل',
            products: [
              {
                id: 'H301',
                name: 'مسحوق غسيل أوتوماتيك 3 كجم',
                price: 190,
                desc: 'قوة تنظيف عالية وعطر يدوم طويلاً',
                available: true,
                hasSizes: false,
              },
              {
                id: 'H302',
                name: 'سائل جلي بالليمون 1 لتر',
                price: 52,
                desc: 'تركيبة مركزة لإزالة الدهون بلطف',
                available: true,
                hasSizes: false,
              },
            ],
          },
          offers: {
            name: 'قسم العروض',
            description: 'باقات توفير أسبوعية ومختارات مميزة',
            products: [
              {
                id: 'H401',
                name: 'باقة التوفير العائلية',
                price: 340,
                desc: 'أرز + زيت + سكر + مكرونة + صلصة بسعر خاص',
                available: true,
                hasSizes: false,
                badge: 'وفر 15%',
              },
            ],
          },
        },
      },
      rose: {
        id: 'rose',
        name: 'روز للسيدات',
        emoji: '👗',
        phone: '201222944137',
        tagline: 'أناقتك وراحتك تبدأ من هنا',
        description:
          'تشكيلة منتقاة من الحجاب والإكسسوارات، الملابس البيتية القطنية، واللانجري الفاخر بمقاسات متنوعة.',
        theme: 'rose',
        imageKey: 'rose',
        active: true,
        categories: {
          hijab: {
            name: 'حجاب وإكسسوارات',
            description: 'طرح شيفون وقطن وإكسسوارات أنيقة',
            products: [
              {
                id: 'R001',
                name: 'طرحة شيفون ليزر ناعمة',
                price: 120,
                desc: 'خامة انسيابية خفيفة مناسبة للإطلالات اليومية والمناسبات',
                available: true,
                hasSizes: false,
                badge: 'جديد الموسم',
              },
              {
                id: 'R002',
                name: 'طرحة قطن مودال مريحة',
                price: 95,
                desc: 'ثبات مثالي وتهوية مريحة طوال اليوم',
                available: true,
                hasSizes: false,
              },
              {
                id: 'R003',
                name: 'طقم دبابيس مغناطيسية (3 قطع)',
                price: 65,
                desc: 'تصميم أنيق يحافظ على القماش بدون خدش',
                available: true,
                hasSizes: false,
              },
            ],
          },
          homewear: {
            name: 'ملابس بيتي',
            description: 'خامات قطنية ناعمة وتصميمات عصرية مريحة',
            products: [
              {
                id: 'R101',
                name: 'بيجامة قطن مصري 100%',
                price: 380,
                desc: 'تصميم مريح بخامة قطنية ناعمة مثالية لكل الفصول',
                available: true,
                hasSizes: true,
                sizes: {S: 4, M: 6, L: 5, XL: 2},
                badge: 'الأكثر طلباً',
              },
              {
                id: 'R102',
                name: 'طقم صيفي كاجوال قطعتين',
                price: 320,
                desc: 'قصّة عصرية وخامة باردة مريحة للحركة',
                available: true,
                hasSizes: true,
                sizes: {S: 3, M: 5, L: 4, XL: 0},
              },
              {
                id: 'R103',
                name: 'روب قطني ناعم بحزام',
                price: 420,
                desc: 'لمسة ناعمة بتفاصيل متقنة',
                available: true,
                hasSizes: true,
                sizes: {M: 4, L: 3, XL: 2},
              },
            ],
          },
          lingerie: {
            name: 'لانجري فاخر',
            description: 'تشكيلة راقية من الساتان والدانتيل الناعم',
            products: [
              {
                id: 'R201',
                name: 'قميص نوم حرير ساتان',
                price: 290,
                desc: 'خامة ساتان ناعمة بتفاصيل دانتيل دقيقة',
                available: true,
                hasSizes: true,
                sizes: {S: 3, M: 5, L: 4, XL: 2},
              },
              {
                id: 'R202',
                name: 'طقم دانتيل كلاسيك قطعتين',
                price: 350,
                desc: 'تصميم أنيق يجمع بين الراحة والفخامة',
                available: true,
                hasSizes: true,
                sizes: {S: 2, M: 4, L: 3},
                badge: 'إصدار محدود',
              },
            ],
          },
        },
      },
    },
  };
}

function normalizeStore(key: string, raw: Partial<Store>): Store {
  const theme: StoreThemeKey = VALID_THEMES.includes(raw.theme as StoreThemeKey)
    ? (raw.theme as StoreThemeKey)
    : key === 'hosam'
      ? 'emerald'
      : key === 'rose'
        ? 'rose'
        : 'slate';

  const imageKey: StoreImageKey = VALID_IMAGE_KEYS.includes(
    raw.imageKey as StoreImageKey,
  )
    ? (raw.imageKey as StoreImageKey)
    : key === 'hosam'
      ? 'hosam'
      : key === 'rose'
        ? 'rose'
        : 'concept';

  const defaultPhone =
    key === 'hosam'
      ? '201014008998'
      : key === 'rose'
        ? '201222944137'
        : '201000000000';

  return {
    id: raw.id || key,
    name: raw.name || 'متجر جديد',
    emoji: raw.emoji || '🏪',
    phone: raw.phone || defaultPhone,
    tagline: raw.tagline || 'منتجات منتقاة بعناية وتوصيل سريع',
    description: raw.description || '',
    theme,
    imageKey,
    active: raw.active !== undefined ? Boolean(raw.active) : true,
    categories: raw.categories || {},
  };
}

function readMallData(): MallData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }

  if (!fs.existsSync(PRODUCTS_FILE)) {
    const defaults = createDefaultMallData();
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(defaults, null, 2), 'utf8');
    return defaults;
  }

  try {
    const raw = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf8'));
    if (!raw || !raw.stores || Object.keys(raw.stores).length === 0) {
      const defaults = createDefaultMallData();
      fs.writeFileSync(
        PRODUCTS_FILE,
        JSON.stringify(defaults, null, 2),
        'utf8',
      );
      return defaults;
    }

    const normalizedStores: Record<string, Store> = {};
    for (const [key, store] of Object.entries(raw.stores)) {
      normalizedStores[key] = normalizeStore(key, store as Partial<Store>);
    }

    return {
      mallName: raw.mallName || 'مول الشامل',
      mallTagline:
        raw.mallTagline ||
        'وجهة تسوّق عصرية تجمع متاجرك المفضلة في تجربة واحدة سريعة ومباشرة',
      stores: normalizedStores,
    };
  } catch {
    const defaults = createDefaultMallData();
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(defaults, null, 2), 'utf8');
    return defaults;
  }
}

function writeMallData(data: MallData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function readOrdersData(): OrdersData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(ORDERS_FILE)) {
    const initial: OrdersData = {orders: [], nextId: 1001};
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      nextId: typeof parsed.nextId === 'number' ? parsed.nextId : 1001,
    };
  } catch {
    return {orders: [], nextId: 1001};
  }
}

function writeOrdersData(data: OrdersData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function slugifyId(input: string, fallbackPrefix: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (cleaned.length >= 2) return cleaned;
  return `${fallbackPrefix}_${Date.now().toString(36)}`;
}

// Initialize data on boot
readMallData();
readOrdersData();

async function startServer() {
  const app = express();
  app.use(express.json({limit: '2mb'}));

  // ==================== Mall & Store API ====================
  app.get('/api/mall', (_req, res) => {
    res.json(readMallData());
  });

  app.get('/api/products', (_req, res) => {
    res.json(readMallData());
  });

  app.post('/api/products', (req, res) => {
    try {
      const body = req.body as Partial<MallData>;
      if (!body || typeof body.stores !== 'object') {
        res.status(400).json({error: 'صيغة البيانات غير صالحة'});
        return;
      }
      const current = readMallData();
      const next: MallData = {
        mallName: body.mallName || current.mallName,
        mallTagline: body.mallTagline || current.mallTagline,
        stores: {},
      };
      for (const [k, s] of Object.entries(body.stores)) {
        next.stores[k] = normalizeStore(k, s);
      }
      writeMallData(next);
      res.json({success: true, data: next});
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  // Create a new store
  app.post('/api/stores', (req, res) => {
    const body = req.body as {
      id?: string;
      name?: string;
      emoji?: string;
      phone?: string;
      tagline?: string;
      description?: string;
      theme?: StoreThemeKey;
      imageKey?: StoreImageKey;
      initialCategoryName?: string;
    };

    const name = body.name?.trim();
    const phone = body.phone?.replace(/\s+/g, '').replace(/^\+/, '');
    if (!name || !phone) {
      res.status(400).json({error: 'اسم المتجر ورقم واتساب مطلوبان'});
      return;
    }

    const mall = readMallData();
    let storeId = slugifyId(body.id || name, 'store');
    if (mall.stores[storeId]) {
      storeId = `${storeId}_${Date.now().toString(36).slice(-4)}`;
    }

    const initialCatName = body.initialCategoryName?.trim() || 'المنتجات الرئيسية';
    const newStore: Store = normalizeStore(storeId, {
      id: storeId,
      name,
      emoji: body.emoji?.trim() || '🏪',
      phone,
      tagline: body.tagline?.trim() || 'منتجات مختارة وتوصيل سريع',
      description: body.description?.trim() || '',
      theme: body.theme || 'slate',
      imageKey: body.imageKey || 'concept',
      active: true,
      categories: {
        main: {
          name: initialCatName,
          description: 'قسم افتراضي يمكن تعديله وإضافة المنتجات إليه',
          products: [],
        },
      },
    });

    mall.stores[storeId] = newStore;
    writeMallData(mall);
    res.status(201).json({success: true, store: newStore, data: mall});
  });

  // Update an existing store
  app.put('/api/stores/:storeId', (req, res) => {
    const {storeId} = req.params;
    const mall = readMallData();
    const existing = mall.stores[storeId];
    if (!existing) {
      res.status(404).json({error: 'المتجر غير موجود'});
      return;
    }

    const body = req.body as Partial<Store>;
    const updated: Store = normalizeStore(storeId, {
      ...existing,
      name: body.name !== undefined ? body.name.trim() : existing.name,
      emoji: body.emoji !== undefined ? body.emoji.trim() : existing.emoji,
      phone:
        body.phone !== undefined
          ? body.phone.replace(/\s+/g, '').replace(/^\+/, '')
          : existing.phone,
      tagline:
        body.tagline !== undefined ? body.tagline.trim() : existing.tagline,
      description:
        body.description !== undefined
          ? body.description.trim()
          : existing.description,
      theme: body.theme || existing.theme,
      imageKey: body.imageKey || existing.imageKey,
      active: body.active !== undefined ? Boolean(body.active) : existing.active,
      categories: existing.categories,
    });

    mall.stores[storeId] = updated;
    writeMallData(mall);
    res.json({success: true, store: updated, data: mall});
  });

  // Delete a store
  app.delete('/api/stores/:storeId', (req, res) => {
    const {storeId} = req.params;
    const mall = readMallData();
    if (!mall.stores[storeId]) {
      res.status(404).json({error: 'المتجر غير موجود'});
      return;
    }
    delete mall.stores[storeId];
    writeMallData(mall);
    res.json({success: true, data: mall});
  });

  // Add a category to a store
  app.post('/api/stores/:storeId/categories', (req, res) => {
    const {storeId} = req.params;
    const {name, description} = req.body as {
      name?: string;
      description?: string;
    };
    const mall = readMallData();
    const store = mall.stores[storeId];
    if (!store) {
      res.status(404).json({error: 'المتجر غير موجود'});
      return;
    }
    if (!name || !name.trim()) {
      res.status(400).json({error: 'اسم القسم مطلوب'});
      return;
    }
    let catId = slugifyId(name, 'cat');
    if (store.categories[catId]) {
      catId = `${catId}_${Date.now().toString(36).slice(-4)}`;
    }
    store.categories[catId] = {
      name: name.trim(),
      description: description?.trim() || '',
      products: [],
    };
    writeMallData(mall);
    res.status(201).json({success: true, categoryId: catId, data: mall});
  });

  // Update category
  app.put('/api/stores/:storeId/categories/:catId', (req, res) => {
    const {storeId, catId} = req.params;
    const {name, description} = req.body as {
      name?: string;
      description?: string;
    };
    const mall = readMallData();
    const cat = mall.stores[storeId]?.categories[catId];
    if (!cat) {
      res.status(404).json({error: 'القسم غير موجود'});
      return;
    }
    if (name !== undefined && name.trim()) cat.name = name.trim();
    if (description !== undefined) cat.description = description.trim();
    writeMallData(mall);
    res.json({success: true, data: mall});
  });

  // Delete category
  app.delete('/api/stores/:storeId/categories/:catId', (req, res) => {
    const {storeId, catId} = req.params;
    const mall = readMallData();
    const store = mall.stores[storeId];
    if (!store || !store.categories[catId]) {
      res.status(404).json({error: 'القسم غير موجود'});
      return;
    }
    delete store.categories[catId];
    writeMallData(mall);
    res.json({success: true, data: mall});
  });

  // Add product
  app.post('/api/stores/:storeId/categories/:catId/products', (req, res) => {
    const {storeId, catId} = req.params;
    const mall = readMallData();
    const cat = mall.stores[storeId]?.categories[catId];
    if (!cat) {
      res.status(404).json({error: 'القسم غير موجود'});
      return;
    }
    const body = req.body as Partial<Product>;
    if (!body.name?.trim() || typeof body.price !== 'number' || body.price < 0) {
      res.status(400).json({error: 'بيانات المنتج غير مكتملة'});
      return;
    }

    const product: Product = {
      id: body.id || `P_${Date.now().toString(36).toUpperCase()}`,
      name: body.name.trim(),
      price: Number(body.price),
      desc: body.desc?.trim() || '',
      available: body.available !== undefined ? Boolean(body.available) : true,
      hasSizes: Boolean(body.hasSizes),
      sizes: body.hasSizes ? body.sizes || {} : undefined,
      badge: body.badge?.trim() || undefined,
    };

    cat.products.push(product);
    writeMallData(mall);
    res.status(201).json({success: true, product, data: mall});
  });

  // Update product
  app.put(
    '/api/stores/:storeId/categories/:catId/products/:productId',
    (req, res) => {
      const {storeId, catId, productId} = req.params;
      const mall = readMallData();
      const cat = mall.stores[storeId]?.categories[catId];
      if (!cat) {
        res.status(404).json({error: 'القسم غير موجود'});
        return;
      }
      const idx = cat.products.findIndex((p) => p.id === productId);
      if (idx === -1) {
        res.status(404).json({error: 'المنتج غير موجود'});
        return;
      }
      const body = req.body as Partial<Product>;
      const existing = cat.products[idx];
      const updated: Product = {
        ...existing,
        name: body.name !== undefined ? body.name.trim() : existing.name,
        price: body.price !== undefined ? Number(body.price) : existing.price,
        desc: body.desc !== undefined ? body.desc.trim() : existing.desc,
        available:
          body.available !== undefined
            ? Boolean(body.available)
            : existing.available,
        hasSizes:
          body.hasSizes !== undefined
            ? Boolean(body.hasSizes)
            : existing.hasSizes,
        sizes:
          body.hasSizes === false
            ? undefined
            : body.sizes !== undefined
              ? body.sizes
              : existing.sizes,
        badge:
          body.badge !== undefined
            ? body.badge.trim() || undefined
            : existing.badge,
      };
      cat.products[idx] = updated;
      writeMallData(mall);
      res.json({success: true, product: updated, data: mall});
    },
  );

  // Delete product
  app.delete(
    '/api/stores/:storeId/categories/:catId/products/:productId',
    (req, res) => {
      const {storeId, catId, productId} = req.params;
      const mall = readMallData();
      const cat = mall.stores[storeId]?.categories[catId];
      if (!cat) {
        res.status(404).json({error: 'القسم غير موجود'});
        return;
      }
      cat.products = cat.products.filter((p) => p.id !== productId);
      writeMallData(mall);
      res.json({success: true, data: mall});
    },
  );

  // ==================== Orders API ====================
  app.get('/api/orders', (_req, res) => {
    res.json(readOrdersData());
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body as {
      storeId?: string;
      customerName?: string;
      customerPhone?: string;
      customerAddress?: string;
      notes?: string;
      items?: Order['items'];
    };

    const mall = readMallData();
    const store = body.storeId ? mall.stores[body.storeId] : undefined;
    if (!store) {
      res.status(400).json({error: 'المتجر المطلوب غير موجود'});
      return;
    }

    const customerName = body.customerName?.trim();
    const customerPhone = body.customerPhone?.trim();
    const customerAddress = body.customerAddress?.trim();
    if (!customerName || !customerPhone || !customerAddress) {
      res.status(400).json({error: 'يرجى إدخال الاسم ورقم الهاتف والعنوان'});
      return;
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({error: 'سلة التسوق فارغة'});
      return;
    }

    const total = body.items.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity || 1),
      0,
    );

    const ordersData = readOrdersData();
    const newOrder: Order = {
      id: ordersData.nextId,
      storeId: store.id,
      storeName: store.name,
      customerName,
      customerPhone,
      customerAddress,
      notes: body.notes?.trim() || '',
      items: body.items.map((item) => ({
        id: item.id,
        name: item.name,
        price: Number(item.price),
        quantity: Number(item.quantity || 1),
        size: item.size || null,
      })),
      total,
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    ordersData.orders.unshift(newOrder);
    ordersData.nextId += 1;
    writeOrdersData(ordersData);
    res.status(201).json({success: true, order: newOrder});
  });

  app.patch('/api/orders/:orderId', (req, res) => {
    const orderId = Number(req.params.orderId);
    const {status} = req.body as {status?: OrderStatus};
    if (!status || !VALID_ORDER_STATUSES.includes(status)) {
      res.status(400).json({error: 'حالة الطلب غير صالحة'});
      return;
    }
    const ordersData = readOrdersData();
    const order = ordersData.orders.find((o) => o.id === orderId);
    if (!order) {
      res.status(404).json({error: 'الطلب غير موجود'});
      return;
    }
    order.status = status;
    writeOrdersData(ordersData);
    res.json({success: true, order});
  });

  // ==================== Frontend Vite / Static Hosting ====================
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Al-Shamel Mall server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
