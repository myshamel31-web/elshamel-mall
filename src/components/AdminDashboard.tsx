import {useEffect, useState} from 'react';
import {
  Check,
  Edit3,
  ExternalLink,
  FolderPlus,
  ImagePlus,
  PackagePlus,
  Plus,
  Store as StoreIcon,
  Trash2,
  X,
} from 'lucide-react';
import {supabase} from '../lib/supabase.ts';
import {STORE_THEMES, getStoreTheme} from '../lib/themes.ts';
import type {
  MallData,
  Order,
  OrderStatus,
  Product,
  Store,
  StoreImageKey,
  StoreThemeKey,
} from '../types/mall.ts';

interface AdminDashboardProps {
  mall: MallData;
  initialOpenAddStore?: boolean;
  onMallUpdated: (nextMall: MallData) => void;
  onPreviewStore: (storeId: string) => void;
}

type AdminSection = 'catalog' | 'orders';

type VersionedMallData = MallData & {
  dataVersion?: string;
};

type MovementType = 'in' | 'out' | 'adjust' | 'sale';

interface MallSyncOptions {
  replaceCategoriesForStoreId?: string;
  deletedStoreIds?: string[];
}

const EMOJI_OPTIONS = ['🏪', '🛒', '👗', '👟', '📱', '☕', '🎁', '💎', '📚', '🛋️'];

const STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'جديد',
  preparing: 'قيد التجهيز',
  delivered: 'تم التوصيل',
  cancelled: 'ملغي',
};

const MALL_STORAGE_KEY = 'elshamel_mall_data';
const ORDERS_STORAGE_KEY = 'elshamel_orders_data';
const MALL_STATE_ID = 'elshamel';
const STORAGE_BUCKET = 'product-images';
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB قبل الضغط

let mallStateWriteQueue: Promise<void> = Promise.resolve();

function computeProductStock(product: Product): number {
  if (product.hasSizes && product.sizes) {
    return Object.values(product.sizes).reduce(
      (sum, qty) => sum + (Number.isFinite(qty) ? Math.max(0, qty) : 0),
      0,
    );
  }
  return product.available ? 1 : 0;
}

async function compressImageToWebp(
  file: File,
  maxSize = 1200,
  quality = 0.8,
): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(maxSize / bitmap.width, maxSize / bitmap.height, 1);
  const width = Math.round(bitmap.width * ratio);
  const height = Math.round(bitmap.height * ratio);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('تعذر تهيئة Canvas لضغط الصورة');
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('فشل ضغط الصورة'));
          return;
        }
        resolve(blob);
      },
      'image/webp',
      quality,
    );
  });
}

async function uploadCompressedImage(
  file: File,
  folder: string,
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('يرجى اختيار ملف صورة صالح.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('حجم الصورة كبير جداً (الحد الأقصى 10MB قبل الضغط).');
  }

  const blob = await compressImageToWebp(file, 1200, 0.8);
  const filePath = `${folder}/${crypto.randomUUID()}.webp`;

  const {error: uploadError} = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, blob, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  const {data} = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}

function mergeMallData(
  latest: MallData | null,
  incoming: MallData,
  options?: MallSyncOptions,
): MallData {
  if (!latest) {
    return incoming;
  }

  const deletedStoreSet = new Set(options?.deletedStoreIds ?? []);
  const mergedStores: MallData['stores'] = {...latest.stores};

  for (const deletedId of deletedStoreSet) {
    delete mergedStores[deletedId];
  }

  for (const [storeId, incomingStore] of Object.entries(incoming.stores || {})) {
    if (deletedStoreSet.has(storeId)) {
      continue;
    }

    const existingStore = mergedStores[storeId];
    if (!existingStore) {
      mergedStores[storeId] = incomingStore;
      continue;
    }

    if (options?.replaceCategoriesForStoreId === storeId) {
      mergedStores[storeId] = {
        ...existingStore,
        ...incomingStore,
        categories: incomingStore.categories,
      };
      continue;
    }

    const mergedCategories: Store['categories'] = {
      ...(existingStore.categories || {}),
    };

    for (const [catId, incomingCat] of Object.entries(
      incomingStore.categories || {},
    )) {
      const existingCat = mergedCategories[catId];
      if (!existingCat) {
        mergedCategories[catId] = incomingCat;
        continue;
      }

      const productsById = new Map<string, Product>();
      for (const prod of existingCat.products || []) {
        productsById.set(prod.id, prod);
      }
      for (const prod of incomingCat.products || []) {
        productsById.set(prod.id, prod);
      }

      mergedCategories[catId] = {
        ...existingCat,
        ...incomingCat,
        products: Array.from(productsById.values()),
      };
    }

    mergedStores[storeId] = {
      ...existingStore,
      ...incomingStore,
      categories: mergedCategories,
    };
  }

  return {
    ...latest,
    ...incoming,
    stores: mergedStores,
  };
}

export function AdminDashboard({
  mall,
  initialOpenAddStore = false,
  onMallUpdated,
  onPreviewStore,
}: AdminDashboardProps) {
  const storeList = Object.values(mall.stores);
  const [section, setSection] = useState<AdminSection>('catalog');
  const [selectedStoreId, setSelectedStoreId] = useState<string>(
    storeList[0]?.id || '',
  );
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Store modal (add / edit)
  const [storeModalMode, setStoreModalMode] = useState<
    'closed' | 'add' | 'edit'
  >(initialOpenAddStore ? 'add' : 'closed');
  const [uploadingStoreImage, setUploadingStoreImage] = useState(false);
  const [storeForm, setStoreForm] = useState({
    name: '',
    emoji: '🏪',
    phone: '',
    tagline: '',
    description: '',
    theme: 'slate' as StoreThemeKey,
    imageKey: 'concept' as StoreImageKey,
    imageUrl: '',
    initialCategoryName: 'المنتجات الرئيسية',
    active: true,
  });

  // Delete store inline confirmation
  const [confirmDeleteStoreId, setConfirmDeleteStoreId] = useState<
    string | null
  >(null);

  // Add category inline form
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  // Confirm delete category / product
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(
    null,
  );
  const [confirmDeleteProductKey, setConfirmDeleteProductKey] = useState<
    string | null
  >(null);

  // Product modal
  const [uploadingProductImage, setUploadingProductImage] = useState(false);
  const [productModal, setProductModal] = useState<{
    open: boolean;
    mode: 'add' | 'edit';
    catId: string;
    productId?: string;
  }>({open: false, mode: 'add', catId: ''});
  const [productForm, setProductForm] = useState({
    name: '',
    price: '',
    desc: '',
    badge: '',
    imageUrl: '',
    available: true,
    hasSizes: false,
    sizesText: 'S:5, M:5, L:3',
  });

  // Orders state
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderStoreFilter, setOrderStoreFilter] = useState<string>('all');

  function writeLocalCache(nextMall: MallData) {
    try {
      localStorage.setItem(MALL_STORAGE_KEY, JSON.stringify(nextMall));
    } catch {
      // تجاهل أخطاء التخزين المحلي إن وُجدت
    }
  }

  async function syncMallToSupabase(
    nextMall: MallData,
    options?: MallSyncOptions,
  ): Promise<boolean> {
    const version = String(Date.now());
    const optimisticMall: VersionedMallData = {
      ...nextMall,
      dataVersion: version,
    };

    writeLocalCache(optimisticMall);
    onMallUpdated(optimisticMall);

    setSyncing(true);
    let syncedOk = false;

    mallStateWriteQueue = mallStateWriteQueue.then(async () => {
      try {
        const {data: currentRow, error: readError} = await supabase
          .from('mall_state')
          .select('data')
          .eq('id', MALL_STATE_ID)
          .maybeSingle();

        if (readError) {
          console.error('Supabase mall_state read error:', readError.message);
        }

        const latestMall = (currentRow?.data as MallData | null) ?? null;
        const mergedMall: VersionedMallData = {
          ...mergeMallData(latestMall, nextMall, options),
          dataVersion: version,
        };

        const {error} = await supabase.from('mall_state').upsert(
          {
            id: MALL_STATE_ID,
            data_version: version,
            data: mergedMall,
            updated_at: new Date().toISOString(),
          },
          {onConflict: 'id'},
        );

        if (error) {
          console.error('Supabase mall_state sync error:', error.message);
          syncedOk = false;
          return;
        }

        writeLocalCache(mergedMall);
        onMallUpdated(mergedMall);
        syncedOk = true;
      } catch (err) {
        console.error('Supabase mall_state network error:', err);
        syncedOk = false;
      }
    });

    try {
      await mallStateWriteQueue;
      return syncedOk;
    } finally {
      setSyncing(false);
    }
  }

  async function upsertProductRow(
    storeId: string,
    categoryKey: string,
    product: Product,
  ) {
    const rowId = `${storeId}_${product.id}`;
    const stock = computeProductStock(product);
    const {error} = await supabase.from('products').upsert(
      {
        id: rowId,
        store_id: storeId,
        category_key: categoryKey,
        barcode: product.id,
        name: product.name,
        price: Number(product.price) || 0,
        stock,
        available: Boolean(product.available),
        notes: product.desc || null,
        image_url: product.imageUrl || null,
        updated_at: new Date().toISOString(),
      },
      {onConflict: 'id'},
    );
    if (error) {
      console.error('Supabase products upsert error:', error.message);
    }
  }

  async function deleteProductRow(storeId: string, productId: string) {
    const rowId = `${storeId}_${productId}`;
    const {error} = await supabase.from('products').delete().eq('id', rowId);
    if (error) {
      console.error('Supabase products delete error:', error.message);
    }
  }

  async function recordStockMovement(params: {
    storeId: string;
    productId: string;
    movementType: MovementType;
    quantityDelta: number;
    balanceAfter: number;
    note: string;
  }) {
    const rowId = `${params.storeId}_${params.productId}`;
    const {error} = await supabase.from('stock_movements').insert({
      product_id: rowId,
      store_id: params.storeId,
      movement_type: params.movementType,
      quantity_delta: params.quantityDelta,
      balance_after: params.balanceAfter,
      note: params.note,
    });
    if (error) {
      console.error('Supabase stock_movements insert error:', error.message);
    }
  }

  function loadOrdersLocal(): Order[] {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as {orders?: Order[]};
      return Array.isArray(parsed.orders) ? parsed.orders : [];
    } catch {
      return [];
    }
  }

  function saveOrdersLocal(nextOrders: Order[]) {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      let nextId = 1001;
      if (raw) {
        const parsed = JSON.parse(raw) as {nextId?: number};
        if (typeof parsed.nextId === 'number') {
          nextId = parsed.nextId;
        }
      }
      localStorage.setItem(
        ORDERS_STORAGE_KEY,
        JSON.stringify({orders: nextOrders, nextId}),
      );
    } catch {
      // تجاهل أخطاء التخزين المحلي إن وُجدت
    }
  }

  useEffect(() => {
    if (!mall.stores[selectedStoreId] && storeList.length > 0) {
      setSelectedStoreId(storeList[0].id);
    }
  }, [mall, selectedStoreId, storeList]);

  useEffect(() => {
    if (section === 'orders') {
      void fetchOrders();
    }
  }, [section]);

  function showNotice(type: 'success' | 'error', text: string) {
    setNotice({type, text});
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 4000);
  }

  async function fetchOrders() {
    setOrdersLoading(true);
    try {
      setOrders(loadOrdersLocal());
    } catch {
      showNotice('error', 'تعذر تحميل سجل الطلبات.');
    } finally {
      setOrdersLoading(false);
    }
  }

  async function handleStoreImageUpload(
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingStoreImage(true);
    try {
      const folder =
        storeModalMode === 'edit' && currentStore
          ? `stores/${currentStore.id}`
          : 'stores';
      const publicUrl = await uploadCompressedImage(file, folder);
      setStoreForm((f) => ({...f, imageUrl: publicUrl}));
      showNotice('success', 'تم ضغط صورة المتجر ورفعها بنجاح.');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'تعذر رفع صورة المتجر.',
      );
    } finally {
      setUploadingStoreImage(false);
      e.target.value = '';
    }
  }

  async function handleProductImageUpload(
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    if (!file || !currentStore) return;

    setUploadingProductImage(true);
    try {
      const publicUrl = await uploadCompressedImage(
        file,
        `products/${currentStore.id}`,
      );
      setProductForm((f) => ({...f, imageUrl: publicUrl}));
      showNotice('success', 'تم ضغط صورة المنتج ورفعها بنجاح.');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'تعذر رفع صورة المنتج.',
      );
    } finally {
      setUploadingProductImage(false);
      e.target.value = '';
    }
  }

  function openAddStoreModal() {
    setStoreForm({
      name: '',
      emoji: '🏪',
      phone: '',
      tagline: '',
      description: '',
      theme: 'indigo',
      imageKey: 'concept',
      imageUrl: '',
      initialCategoryName: 'المنتجات الرئيسية',
      active: true,
    });
    setStoreModalMode('add');
  }

  function openEditStoreModal(store: Store) {
    setStoreForm({
      name: store.name,
      emoji: store.emoji,
      phone: store.phone,
      tagline: store.tagline,
      description: store.description || '',
      theme: store.theme,
      imageKey: store.imageKey,
      imageUrl: store.imageUrl || '',
      initialCategoryName: '',
      active: store.active,
    });
    setStoreModalMode('edit');
  }

  async function handleSaveStore(e: React.FormEvent) {
    e.preventDefault();
    if (!storeForm.name.trim() || !storeForm.phone.trim()) {
      showNotice('error', 'يرجى إدخال اسم المتجر ورقم واتساب.');
      return;
    }

    const cleanImageUrl = storeForm.imageUrl.trim() || undefined;

    try {
      if (storeModalMode === 'add') {
        const baseSlug = storeForm.name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        const uniqueId =
          baseSlug && !mall.stores[baseSlug]
            ? baseSlug
            : `store-${Date.now().toString(36)}`;

        const catId = `cat-${Date.now().toString(36)}`;
        const initialCatName = storeForm.initialCategoryName.trim();

        const newStore: Store = {
          id: uniqueId,
          name: storeForm.name.trim(),
          emoji: storeForm.emoji || '🏪',
          phone: storeForm.phone.trim(),
          tagline: storeForm.tagline.trim(),
          description: storeForm.description.trim(),
          theme: storeForm.theme,
          imageKey: storeForm.imageKey,
          imageUrl: cleanImageUrl,
          active: storeForm.active,
          categories: initialCatName
            ? {
                [catId]: {
                  name: initialCatName,
                  description: '',
                  products: [],
                },
              }
            : {},
        };

        const nextMall: MallData = {
          ...mall,
          stores: {
            ...mall.stores,
            [uniqueId]: newStore,
          },
        };

        const synced = await syncMallToSupabase(nextMall);
        setSelectedStoreId(uniqueId);
        setStoreModalMode('closed');
        showNotice(
          synced ? 'success' : 'error',
          synced
            ? `تمت إضافة متجر "${newStore.name}" ومزامنته مع السحابة.`
            : 'تم حفظ المتجر محلياً، لكن تعذر مزامنته مع Supabase.',
        );
      } else if (storeModalMode === 'edit' && currentStore) {
        const updatedStore: Store = {
          ...currentStore,
          name: storeForm.name.trim(),
          emoji: storeForm.emoji || currentStore.emoji,
          phone: storeForm.phone.trim(),
          tagline: storeForm.tagline.trim(),
          description: storeForm.description.trim(),
          theme: storeForm.theme,
          imageKey: storeForm.imageKey,
          imageUrl: cleanImageUrl,
          active: storeForm.active,
        };

        const nextMall: MallData = {
          ...mall,
          stores: {
            ...mall.stores,
            [currentStore.id]: updatedStore,
          },
        };

        const synced = await syncMallToSupabase(nextMall);
        setStoreModalMode('closed');
        showNotice(
          synced ? 'success' : 'error',
          synced
            ? 'تم تحديث بيانات المتجر ومزامنتها.'
            : 'تم التحديث محلياً، لكن تعذر مزامنته مع Supabase.',
        );
      }
    } catch {
      showNotice('error', 'تعذر حفظ بيانات المتجر.');
    }
  }

  async function handleDeleteStore(storeId: string) {
    try {
      const nextStores = {...mall.stores};
      delete nextStores[storeId];
      const nextMall: MallData = {
        ...mall,
        stores: nextStores,
      };
      const synced = await syncMallToSupabase(nextMall, {
        deletedStoreIds: [storeId],
      });
      setConfirmDeleteStoreId(null);
      const remaining = Object.keys(nextStores);
      setSelectedStoreId(remaining[0] || '');
      showNotice(
        synced ? 'success' : 'error',
        synced ? 'تم حذف المتجر ومزامنته.' : 'تم الحذف محلياً فقط.',
      );
    } catch {
      showNotice('error', 'حدث خطأ أثناء الحذف.');
    }
  }

  async function handleToggleStoreActive(store: Store) {
    try {
      const nextMall: MallData = {
        ...mall,
        stores: {
          ...mall.stores,
          [store.id]: {
            ...store,
            active: !store.active,
          },
        },
      };
      const synced = await syncMallToSupabase(nextMall);
      showNotice(
        synced ? 'success' : 'error',
        !store.active ? 'تم تفعيل ظهور المتجر.' : 'تم إخفاء المتجر مؤقتاً.',
      );
    } catch {
      showNotice('error', 'تعذر تحديث حالة المتجر.');
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!currentStore || !newCatName.trim()) return;
    setAddingCategory(true);
    try {
      const catId = `cat-${Date.now().toString(36)}`;
      const nextMall: MallData = {
        ...mall,
        stores: {
          ...mall.stores,
          [currentStore.id]: {
            ...currentStore,
            categories: {
              ...currentStore.categories,
              [catId]: {
                name: newCatName.trim(),
                description: newCatDesc.trim(),
                products: [],
              },
            },
          },
        },
      };
      const synced = await syncMallToSupabase(nextMall);
      setNewCatName('');
      setNewCatDesc('');
      showNotice(
        synced ? 'success' : 'error',
        synced
          ? 'تمت إضافة القسم ومزامنته مع جميع الأجهزة.'
          : 'تمت إضافة القسم محلياً، لكن تعذر مزامنته مع Supabase.',
      );
    } catch {
      showNotice('error', 'تعذر إضافة القسم.');
    } finally {
      setAddingCategory(false);
    }
  }

  async function handleDeleteCategory(catId: string) {
    if (!currentStore) return;
    try {
      const nextCategories = {...currentStore.categories};
      delete nextCategories[catId];
      const nextMall: MallData = {
        ...mall,
        stores: {
          ...mall.stores,
          [currentStore.id]: {
            ...currentStore,
            categories: nextCategories,
          },
        },
      };
      const synced = await syncMallToSupabase(nextMall, {
        replaceCategoriesForStoreId: currentStore.id,
      });
      setConfirmDeleteCatId(null);
      showNotice(
        synced ? 'success' : 'error',
        synced ? 'تم حذف القسم ومزامنته.' : 'تم حذف القسم محلياً فقط.',
      );
    } catch {
      showNotice('error', 'تعذر حذف القسم.');
    }
  }

  function openAddProductModal(catId: string) {
    setProductForm({
      name: '',
      price: '',
      desc: '',
      badge: '',
      imageUrl: '',
      available: true,
      hasSizes: false,
      sizesText: 'S:5, M:5, L:3',
    });
    setProductModal({open: true, mode: 'add', catId});
  }

  function openEditProductModal(catId: string, product: Product) {
    const sizesStr =
      product.hasSizes && product.sizes
        ? Object.entries(product.sizes)
            .map(([k, v]) => `${k}:${v}`)
            .join(', ')
        : 'S:5, M:5, L:3';

    setProductForm({
      name: product.name,
      price: String(product.price),
      desc: product.desc || '',
      badge: product.badge || '',
      imageUrl: product.imageUrl || '',
      available: product.available,
      hasSizes: product.hasSizes,
      sizesText: sizesStr,
    });
    setProductModal({
      open: true,
      mode: 'edit',
      catId,
      productId: product.id,
    });
  }

  function parseSizes(text: string): Record<string, number> {
    const out: Record<string, number> = {};
    text.split(',').forEach((part) => {
      const [k, v] = part.split(':');
      if (k && k.trim()) {
        const num = Number.parseInt((v || '0').trim(), 10);
        out[k.trim()] = Number.isNaN(num) ? 0 : Math.max(0, num);
      }
    });
    return out;
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!currentStore) return;
    const priceNum = Number.parseFloat(productForm.price);
    if (!productForm.name.trim() || Number.isNaN(priceNum) || priceNum < 0) {
      showNotice('error', 'يرجى إدخال اسم المنتج وسعر صالح.');
      return;
    }

    const cat = currentStore.categories[productModal.catId];
    if (!cat) {
      showNotice('error', 'القسم غير موجود.');
      return;
    }

    const sizesObj = productForm.hasSizes
      ? parseSizes(productForm.sizesText)
      : undefined;
    const cleanImageUrl = productForm.imageUrl.trim() || undefined;

    try {
      let nextProducts: Product[];
      let savedProduct: Product;
      let previousStock = 0;

      if (productModal.mode === 'add') {
        savedProduct = {
          id: `P-${Date.now().toString(36).toUpperCase()}`,
          name: productForm.name.trim(),
          price: priceNum,
          desc: productForm.desc.trim(),
          badge: productForm.badge.trim(),
          imageUrl: cleanImageUrl,
          available: productForm.available,
          hasSizes: productForm.hasSizes,
          sizes: sizesObj,
        };
        nextProducts = [...cat.products, savedProduct];
      } else {
        const existing = cat.products.find(
          (p) => p.id === productModal.productId,
        );
        previousStock = existing ? computeProductStock(existing) : 0;
        savedProduct = {
          ...(existing as Product),
          id: productModal.productId || `P-${Date.now().toString(36)}`,
          name: productForm.name.trim(),
          price: priceNum,
          desc: productForm.desc.trim(),
          badge: productForm.badge.trim(),
          imageUrl: cleanImageUrl,
          available: productForm.available,
          hasSizes: productForm.hasSizes,
          sizes: sizesObj,
        };
        nextProducts = cat.products.map((p) =>
          p.id === productModal.productId ? savedProduct : p,
        );
      }

      const nextMall: MallData = {
        ...mall,
        stores: {
          ...mall.stores,
          [currentStore.id]: {
            ...currentStore,
            categories: {
              ...currentStore.categories,
              [productModal.catId]: {
                ...cat,
                products: nextProducts,
              },
            },
          },
        },
      };

      const synced = await syncMallToSupabase(nextMall);
      await upsertProductRow(currentStore.id, productModal.catId, savedProduct);

      const nextStock = computeProductStock(savedProduct);
      if (productModal.mode === 'add') {
        await recordStockMovement({
          storeId: currentStore.id,
          productId: savedProduct.id,
          movementType: 'in',
          quantityDelta: nextStock,
          balanceAfter: nextStock,
          note: `إضافة منتج جديد: ${savedProduct.name}`,
        });
      } else if (nextStock !== previousStock) {
        const delta = nextStock - previousStock;
        await recordStockMovement({
          storeId: currentStore.id,
          productId: savedProduct.id,
          movementType: delta > 0 ? 'in' : 'adjust',
          quantityDelta: delta,
          balanceAfter: nextStock,
          note: `تعديل رصيد المنتج: ${savedProduct.name}`,
        });
      }

      setProductModal({open: false, mode: 'add', catId: ''});
      showNotice(
        synced ? 'success' : 'error',
        synced
          ? 'تم حفظ المنتج ومزامنته مع قاعدة البيانات.'
          : 'تم حفظ المنتج محلياً، لكن تعذر مزامنته مع Supabase.',
      );
    } catch {
      showNotice('error', 'تعذر حفظ المنتج.');
    }
  }

  async function handleToggleProductAvailable(
    catId: string,
    product: Product,
  ) {
    if (!currentStore) return;
    const cat = currentStore.categories[catId];
    if (!cat) return;

    try {
      const updatedProduct: Product = {...product, available: !product.available};
      const nextProducts = cat.products.map((p) =>
        p.id === product.id ? updatedProduct : p,
      );
      const nextMall: MallData = {
        ...mall,
        stores: {
          ...mall.stores,
          [currentStore.id]: {
            ...currentStore,
            categories: {
              ...currentStore.categories,
              [catId]: {
                ...cat,
                products: nextProducts,
              },
            },
          },
        },
      };
      const synced = await syncMallToSupabase(nextMall);
      await upsertProductRow(currentStore.id, catId, updatedProduct);
      await recordStockMovement({
        storeId: currentStore.id,
        productId: updatedProduct.id,
        movementType: 'adjust',
        quantityDelta: 0,
        balanceAfter: computeProductStock(updatedProduct),
        note: updatedProduct.available
          ? `تفعيل توفر: ${updatedProduct.name}`
          : `إيقاف توفر: ${updatedProduct.name}`,
      });
      if (!synced) {
        showNotice('error', 'تم التحديث محلياً، لكن تعذر مزامنته مع Supabase.');
      }
    } catch {
      showNotice('error', 'تعذر تحديث حالة المنتج.');
    }
  }

  async function handleDeleteProduct(catId: string, productId: string) {
    if (!currentStore) return;
    const cat = currentStore.categories[catId];
    if (!cat) return;

    try {
      const nextProducts = cat.products.filter((p) => p.id !== productId);
      const nextMall: MallData = {
        ...mall,
        stores: {
          ...mall.stores,
          [currentStore.id]: {
            ...currentStore,
            categories: {
              ...currentStore.categories,
              [catId]: {
                ...cat,
                products: nextProducts,
              },
            },
          },
        },
      };
      const synced = await syncMallToSupabase(nextMall);
      await deleteProductRow(currentStore.id, productId);
      setConfirmDeleteProductKey(null);
      showNotice(
        synced ? 'success' : 'error',
        synced ? 'تم حذف المنتج ومزامنته.' : 'تم حذف المنتج محلياً فقط.',
      );
    } catch {
      showNotice('error', 'تعذر حذف المنتج.');
    }
  }

  async function handleOrderStatusChange(orderId: number, status: OrderStatus) {
    try {
      setOrders((prev) => {
        const updated = prev.map((o) =>
          o.id === orderId ? {...o, status} : o,
        );
        saveOrdersLocal(updated);
        return updated;
      });
      showNotice('success', `تم تحديث حالة الطلب #${orderId}`);
    } catch {
      showNotice('error', 'تعذر تحديث حالة الطلب.');
    }
  }

  const currentStore = mall.stores[selectedStoreId];
  const currentTheme = getStoreTheme(currentStore?.theme);

  const filteredOrders =
    orderStoreFilter === 'all'
      ? orders
      : orders.filter((o) => o.storeId === orderStoreFilter);

  return (
    <main className="min-h-screen bg-[#F8F9FA] pb-16">
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        {/* Admin Header & Section Switcher */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              لوحة إدارة {mall.mallName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              إضافة متاجر جديدة، إدارة الأقسام والمنتجات والصور، ومزامنة المخزون مع Supabase
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {syncing && (
              <span className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800">
                جاري المزامنة...
              </span>
            )}

            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setSection('catalog')}
                className={`rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  section === 'catalog'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                المتاجر والمنتجات
              </button>
              <button
                type="button"
                onClick={() => setSection('orders')}
                className={`rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  section === 'orders'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                الطلبات الواردة
              </button>
            </div>

            <button
              type="button"
              onClick={openAddStoreModal}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>إضافة متجر جديد</span>
            </button>
          </div>
        </div>

        {/* Inline Toast Notification */}
        {notice && (
          <div
            role="status"
            className={`mt-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium ${
              notice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="إغلاق التنبيه"
              className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {section === 'catalog' ? (
          <div className="mt-6">
            {/* Store Switcher Tabs */}
            <div className="flex flex-wrap items-center gap-2">
              {storeList.map((store) => {
                const isSelected = store.id === selectedStoreId;
                const stTheme = getStoreTheme(store.theme);
                return (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => {
                      setSelectedStoreId(store.id);
                      setConfirmDeleteStoreId(null);
                    }}
                    className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? `${stTheme.primaryBg} border-transparent text-white`
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span aria-hidden="true">{store.emoji}</span>
                    <span>{store.name}</span>
                    {!store.active && (
                      <span className="text-xs opacity-80">(مخفي)</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Store Workspace */}
            {!currentStore ? (
              <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center">
                <StoreIcon
                  className="mx-auto h-10 w-10 text-slate-400"
                  aria-hidden="true"
                />
                <h2 className="mt-4 font-display text-lg font-bold text-slate-900">
                  لا توجد متاجر حالياً
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  ابدأ بإضافة أول متجر إلى مول الشامل.
                </p>
                <button
                  type="button"
                  onClick={openAddStoreModal}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>إضافة متجر جديد</span>
                </button>
              </div>
            ) : (
              <div className="mt-6 space-y-6">
                {/* Store Summary Card */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="flex items-start gap-4">
                      {currentStore.imageUrl && (
                        <img
                          src={currentStore.imageUrl}
                          alt={currentStore.name}
                          className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover"
                        />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>المعرّف: {currentStore.id}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            واتساب: {currentStore.phone}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>اللون: {currentTheme.label}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {currentStore.active ? 'ظاهر في المول' : 'مخفي'}
                          </span>
                        </div>
                        <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
                          {currentStore.emoji} {currentStore.name}
                        </h2>
                        <p className="mt-1 text-sm text-slate-600">
                          {currentStore.tagline}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onPreviewStore(currentStore.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>معاينة المتجر</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditStoreModal(currentStore)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>تعديل المتجر</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleStoreActive(currentStore)}
                        className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        {currentStore.active ? 'إخفاء مؤقت' : 'تفعيل الظهور'}
                      </button>

                      {confirmDeleteStoreId === currentStore.id ? (
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5">
                          <span className="text-xs font-semibold text-rose-800">
                            تأكيد الحذف؟
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteStore(currentStore.id)}
                            className="rounded bg-rose-700 px-2 py-1 text-xs font-semibold text-white hover:bg-rose-800 cursor-pointer"
                          >
                            نعم
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteStoreId(null)}
                            className="rounded bg-white px-2 py-1 text-xs font-semibold text-slate-700 border border-slate-200 cursor-pointer"
                          >
                            تراجع
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteStoreId(currentStore.id)
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>حذف المتجر</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Add Category Form */}
                <form
                  onSubmit={handleAddCategory}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-end">
                    <div className="flex-1">
                      <label
                        htmlFor="newCatName"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        إضافة قسم جديد داخل {currentStore.name}
                      </label>
                      <input
                        id="newCatName"
                        type="text"
                        required
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        placeholder="مثال: أحذية رياضية، مخبوزات طازجة..."
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div className="flex-1">
                      <label
                        htmlFor="newCatDesc"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        وصف مختصر للقسم (اختياري)
                      </label>
                      <input
                        id="newCatDesc"
                        type="text"
                        value={newCatDesc}
                        onChange={(e) => setNewCatDesc(e.target.value)}
                        placeholder="وصف يظهر للعملاء..."
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={addingCategory || syncing}
                      className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer ${currentTheme.primaryBg} ${currentTheme.primaryHoverBg}`}
                    >
                      <FolderPlus className="h-4 w-4" aria-hidden="true" />
                      <span>إضافة قسم</span>
                    </button>
                  </div>
                </form>

                {/* Categories & Products List */}
                {Object.entries(currentStore.categories).length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
                    لا توجد أقسام في هذا المتجر بعد. أضف قسماً من النموذج أعلاه
                    للبدء بإضافة المنتجات.
                  </div>
                ) : (
                  <div className="space-y-6">
                    {Object.entries(currentStore.categories).map(
                      ([catId, cat]) => (
                        <div
                          key={catId}
                          className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                        >
                          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center">
                            <div>
                              <h3 className="font-display text-lg font-bold text-slate-900">
                                {cat.name}
                              </h3>
                              <p className="text-xs text-slate-500 tabular-nums">
                                {cat.products.length} منتجات
                                {cat.description ? ` · ${cat.description}` : ''}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openAddProductModal(catId)}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white cursor-pointer ${currentTheme.primaryBg} ${currentTheme.primaryHoverBg}`}
                              >
                                <PackagePlus
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>إضافة منتج</span>
                              </button>

                              {confirmDeleteCatId === catId ? (
                                <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1">
                                  <span className="text-xs font-semibold text-rose-800">
                                    حذف القسم؟
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCategory(catId)}
                                    className="rounded bg-rose-700 px-2 py-0.5 text-xs text-white cursor-pointer"
                                  >
                                    نعم
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteCatId(null)}
                                    className="rounded bg-white px-2 py-0.5 text-xs text-slate-700 border border-slate-200 cursor-pointer"
                                  >
                                    إلغاء
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCatId(catId)}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                                >
                                  حذف القسم
                                </button>
                              )}
                            </div>
                          </div>

                          {cat.products.length === 0 ? (
                            <div className="p-8 text-center text-sm text-slate-500">
                              لا توجد منتجات في قسم "{cat.name}" حتى الآن.
                            </div>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="w-full text-right text-sm">
                                <thead>
                                  <tr className="border-b border-slate-200 bg-white text-xs font-semibold text-slate-500">
                                    <th className="px-6 py-3">المنتج</th>
                                    <th className="px-4 py-3">السعر</th>
                                    <th className="px-4 py-3">المقاسات</th>
                                    <th className="px-4 py-3">التوفر</th>
                                    <th className="px-6 py-3 text-left">
                                      إجراءات
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {cat.products.map((product) => {
                                    const prodConfirmKey = `${catId}__${product.id}`;
                                    const sizesStr =
                                      product.hasSizes && product.sizes
                                        ? Object.entries(product.sizes)
                                            .map(([s, c]) => `${s}:${c}`)
                                            .join(' · ')
                                        : '—';

                                    return (
                                      <tr
                                        key={product.id}
                                        className="hover:bg-slate-50/60"
                                      >
                                        <td className="px-6 py-3.5">
                                          <div className="flex items-center gap-3">
                                            {product.imageUrl && (
                                              <img
                                                src={product.imageUrl}
                                                alt={product.name}
                                                className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                                              />
                                            )}
                                            <div>
                                              <div className="font-semibold text-slate-900">
                                                {product.name}
                                              </div>
                                              {product.desc && (
                                                <div className="text-xs text-slate-500 line-clamp-1">
                                                  {product.desc}
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        </td>
                                        <td className="px-4 py-3.5 font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                                          {product.price} ج.م
                                        </td>
                                        <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums">
                                          {sizesStr}
                                        </td>
                                        <td className="px-4 py-3.5">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleToggleProductAvailable(
                                                catId,
                                                product,
                                              )
                                            }
                                            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                                              product.available
                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                                : 'border-slate-200 bg-slate-100 text-slate-600'
                                            }`}
                                          >
                                            {product.available
                                              ? 'متوفر'
                                              : 'غير متوفر'}
                                          </button>
                                        </td>
                                        <td className="px-6 py-3.5 text-left whitespace-nowrap">
                                          <div className="inline-flex items-center gap-2">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                openEditProductModal(
                                                  catId,
                                                  product,
                                                )
                                              }
                                              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                            >
                                              تعديل
                                            </button>

                                            {confirmDeleteProductKey ===
                                            prodConfirmKey ? (
                                              <div className="inline-flex items-center gap-1">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleDeleteProduct(
                                                      catId,
                                                      product.id,
                                                    )
                                                  }
                                                  className="rounded bg-rose-700 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                                                >
                                                  تأكيد
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setConfirmDeleteProductKey(
                                                      null,
                                                    )
                                                  }
                                                  className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 cursor-pointer"
                                                >
                                                  إلغاء
                                                </button>
                                              </div>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setConfirmDeleteProductKey(
                                                    prodConfirmKey,
                                                  )
                                                }
                                                className="rounded-md border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                                              >
                                                حذف
                                              </button>
                                            )}
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Orders Management Section */
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-medium text-slate-500">
                  إجمالي الطلبات
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {orders.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-medium text-slate-500">
                  طلبات جديدة بانتظار التنفيذ
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {orders.filter((o) => o.status === 'new').length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-medium text-slate-500">
                  إجمالي قيمة الطلبات
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {orders
                    .filter((o) => o.status !== 'cancelled')
                    .reduce((s, o) => s + o.total, 0)}{' '}
                  ج.م
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="orderFilter"
                  className="text-sm font-medium text-slate-700"
                >
                  تصفية حسب المتجر:
                </label>
                <select
                  id="orderFilter"
                  value={orderStoreFilter}
                  onChange={(e) => setOrderStoreFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="all">جميع المتاجر</option>
                  {storeList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => void fetchOrders()}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                تحديث القائمة
              </button>
            </div>

            {ordersLoading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
                جاري تحميل الطلبات...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600">
                لا توجد طلبات مسجلة حتى الآن.
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="px-5 py-3">رقم الطلب</th>
                        <th className="px-4 py-3">المتجر</th>
                        <th className="px-4 py-3">العميل</th>
                        <th className="px-4 py-3">المنتجات</th>
                        <th className="px-4 py-3">الإجمالي</th>
                        <th className="px-5 py-3">الحالة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrders.map((order) => (
                        <tr key={order.id} className="align-top">
                          <td className="px-5 py-4 font-display font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            #{order.id}
                          </td>
                          <td className="px-4 py-4 font-medium text-slate-800 whitespace-nowrap">
                            {order.storeName}
                          </td>
                          <td className="px-4 py-4">
                            <div className="font-semibold text-slate-900">
                              {order.customerName}
                            </div>
                            <div className="text-xs text-slate-500 tabular-nums">
                              {order.customerPhone}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-600 max-w-xs">
                              {order.customerAddress}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-xs text-slate-700">
                            <ul className="space-y-1">
                              {order.items.map((item, idx) => (
                                <li key={`${item.id}_${idx}`}>
                                  {item.name}
                                  {item.size ? ` (${item.size})` : ''} ×{' '}
                                  <span className="tabular-nums">
                                    {item.quantity}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td className="px-4 py-4 font-display font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {order.total} ج.م
                          </td>
                          <td className="px-5 py-4">
                            <select
                              aria-label={`حالة الطلب ${order.id}`}
                              value={order.status}
                              onChange={(e) =>
                                void handleOrderStatusChange(
                                  order.id,
                                  e.target.value as OrderStatus,
                                )
                              }
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                            >
                              {(
                                Object.entries(STATUS_LABELS) as Array<
                                  [OrderStatus, string]
                                >
                              ).map(([val, label]) => (
                                <option key={val} value={val}>
                                  {label}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Store Modal */}
      {storeModalMode !== 'closed' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={
            storeModalMode === 'add' ? 'إضافة متجر جديد' : 'تعديل بيانات المتجر'
          }
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="font-display text-xl font-bold text-slate-900">
                {storeModalMode === 'add'
                  ? 'إضافة متجر جديد إلى المول'
                  : 'تعديل بيانات المتجر'}
              </h2>
              <button
                type="button"
                onClick={() => setStoreModalMode('closed')}
                aria-label="إغلاق"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveStore} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="storeNameInput"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    اسم المتجر
                  </label>
                  <input
                    id="storeNameInput"
                    type="text"
                    required
                    value={storeForm.name}
                    onChange={(e) =>
                      setStoreForm((f) => ({...f, name: e.target.value}))
                    }
                    placeholder="مثال: كافيه روما، متجر النور للإلكترونيات"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="storeEmojiSelect"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    الأيقونة
                  </label>
                  <select
                    id="storeEmojiSelect"
                    value={storeForm.emoji}
                    onChange={(e) =>
                      setStoreForm((f) => ({...f, emoji: e.target.value}))
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    {EMOJI_OPTIONS.map((em) => (
                      <option key={em} value={em}>
                        {em}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="storePhoneInput"
                  className="block text-sm font-semibold text-slate-800"
                >
                  رقم واتساب لاستقبال الطلبات (بالكود الدولي بدون +)
                </label>
                <input
                  id="storePhoneInput"
                  type="tel"
                  required
                  value={storeForm.phone}
                  onChange={(e) =>
                    setStoreForm((f) => ({...f, phone: e.target.value}))
                  }
                  placeholder="مثال: 201012345678"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="storeTaglineInput"
                  className="block text-sm font-semibold text-slate-800"
                >
                  شعار المتجر (وصف مختصر)
                </label>
                <input
                  id="storeTaglineInput"
                  type="text"
                  value={storeForm.tagline}
                  onChange={(e) =>
                    setStoreForm((f) => ({...f, tagline: e.target.value}))
                  }
                  placeholder="مثال: تشكيلة عصرية بأفضل الأسعار وتوصيل سريع"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="storeDescInput"
                  className="block text-sm font-semibold text-slate-800"
                >
                  تفاصيل إضافية (اختياري)
                </label>
                <textarea
                  id="storeDescInput"
                  rows={2}
                  value={storeForm.description}
                  onChange={(e) =>
                    setStoreForm((f) => ({...f, description: e.target.value}))
                  }
                  placeholder="نبذة عن أقسام ومنتجات المتجر..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              {/* Optional Store Image Upload + URL */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>صورة المتجر (اختياري - تُضغط تلقائياً)</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingStoreImage}
                  onChange={handleStoreImageUpload}
                  className="block w-full text-xs text-slate-600 file:ml-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
                />
                {uploadingStoreImage && (
                  <p className="text-xs text-slate-500">
                    جاري ضغط ورفع صورة المتجر...
                  </p>
                )}
                <input
                  type="url"
                  value={storeForm.imageUrl}
                  onChange={(e) =>
                    setStoreForm((f) => ({...f, imageUrl: e.target.value}))
                  }
                  placeholder="أو الصق رابط صورة مباشر (اختياري)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                {storeForm.imageUrl && (
                  <div className="flex items-center gap-3 pt-1">
                    <img
                      src={storeForm.imageUrl}
                      alt="معاينة صورة المتجر"
                      className="h-16 w-16 rounded-lg border border-slate-200 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setStoreForm((f) => ({...f, imageUrl: ''}))
                      }
                      className="text-xs font-semibold text-rose-700 underline cursor-pointer"
                    >
                      إزالة الصورة
                    </button>
                  </div>
                )}
              </div>

              <div>
                <span className="block text-sm font-semibold text-slate-800 mb-2">
                  لون هوية المتجر
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {Object.values(STORE_THEMES).map((t) => {
                    const selected = storeForm.theme === t.key;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() =>
                          setStoreForm((f) => ({...f, theme: t.key}))
                        }
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                          selected
                            ? 'border-slate-900 bg-slate-50 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="h-3.5 w-3.5 rounded-full shrink-0"
                            style={{backgroundColor: t.swatchHex}}
                          />
                          <span>{t.label}</span>
                        </span>
                        {selected && (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="storeImagePreset"
                  className="block text-sm font-semibold text-slate-800"
                >
                  تصميم الواجهة الافتراضي (في حال عدم رفع صورة)
                </label>
                <select
                  id="storeImagePreset"
                  value={storeForm.imageKey}
                  onChange={(e) =>
                    setStoreForm((f) => ({
                      ...f,
                      imageKey: e.target.value as StoreImageKey,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                >
                  <option value="concept">متجر عصري (إكسسوارات ومنزل)</option>
                  <option value="hosam">سوبر ماركت وبقالة طازجة</option>
                  <option value="rose">بوتيك أزياء وملابس</option>
                </select>
              </div>

              {storeModalMode === 'add' && (
                <div>
                  <label
                    htmlFor="initialCatInput"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    اسم القسم الأول داخل المتجر
                  </label>
                  <input
                    id="initialCatInput"
                    type="text"
                    value={storeForm.initialCategoryName}
                    onChange={(e) =>
                      setStoreForm((f) => ({
                        ...f,
                        initialCategoryName: e.target.value,
                      }))
                    }
                    placeholder="مثال: الأكثر مبيعاً"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setStoreModalMode('closed')}
                  className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={syncing || uploadingStoreImage}
                  className="rounded-lg bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  {storeModalMode === 'add' ? 'إنشاء المتجر' : 'حفظ التعديلات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {productModal.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={
            productModal.mode === 'add' ? 'إضافة منتج جديد' : 'تعديل المنتج'
          }
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="font-display text-xl font-bold text-slate-900">
                {productModal.mode === 'add' ? 'إضافة منتج جديد' : 'تعديل المنتج'}
              </h2>
              <button
                type="button"
                onClick={() =>
                  setProductModal({open: false, mode: 'add', catId: ''})
                }
                aria-label="إغلاق"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="prodName"
                  className="block text-sm font-semibold text-slate-800"
                >
                  اسم المنتج
                </label>
                <input
                  id="prodName"
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) =>
                    setProductForm((f) => ({...f, name: e.target.value}))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="prodPrice"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    السعر (ج.م)
                  </label>
                  <input
                    id="prodPrice"
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm((f) => ({...f, price: e.target.value}))
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prodBadge"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    وسم مختصر (اختياري)
                  </label>
                  <input
                    id="prodBadge"
                    type="text"
                    value={productForm.badge}
                    onChange={(e) =>
                      setProductForm((f) => ({...f, badge: e.target.value}))
                    }
                    placeholder="مثال: جديد، الأكثر طلباً"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="prodDesc"
                  className="block text-sm font-semibold text-slate-800"
                >
                  الوصف
                </label>
                <textarea
                  id="prodDesc"
                  rows={2}
                  value={productForm.desc}
                  onChange={(e) =>
                    setProductForm((f) => ({...f, desc: e.target.value}))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              {/* Optional Product Image Upload + URL */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>صورة المنتج (اختياري - تُضغط تلقائياً)</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingProductImage}
                  onChange={handleProductImageUpload}
                  className="block w-full text-xs text-slate-600 file:ml-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
                />
                {uploadingProductImage && (
                  <p className="text-xs text-slate-500">
                    جاري ضغط ورفع صورة المنتج...
                  </p>
                )}
                <input
                  type="url"
                  value={productForm.imageUrl}
                  onChange={(e) =>
                    setProductForm((f) => ({...f, imageUrl: e.target.value}))
                  }
                  placeholder="أو الصق رابط صورة مباشر (اختياري)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                {productForm.imageUrl && (
                  <div className="flex items-center gap-3 pt-1">
                    <img
                      src={productForm.imageUrl}
                      alt="معاينة صورة المنتج"
                      className="h-16 w-16 rounded-lg border border-slate-200 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setProductForm((f) => ({...f, imageUrl: ''}))
                      }
                      className="text-xs font-semibold text-rose-700 underline cursor-pointer"
                    >
                      إزالة الصورة
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="prodAvail"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    حالة التوفر
                  </label>
                  <select
                    id="prodAvail"
                    value={String(productForm.available)}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        available: e.target.value === 'true',
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                  >
                    <option value="true">متوفر</option>
                    <option value="false">غير متوفر</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="prodHasSizes"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    هل للمنتج مقاسات؟
                  </label>
                  <select
                    id="prodHasSizes"
                    value={String(productForm.hasSizes)}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        hasSizes: e.target.value === 'true',
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                  >
                    <option value="false">لا</option>
                    <option value="true">نعم</option>
                  </select>
                </div>
              </div>

              {productForm.hasSizes && (
                <div>
                  <label
                    htmlFor="prodSizes"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    المقاسات والكميات (الصيغة: S:5, M:3, L:2)
                  </label>
                  <input
                    id="prodSizes"
                    type="text"
                    value={productForm.sizesText}
                    onChange={(e) =>
                      setProductForm((f) => ({...f, sizesText: e.target.value}))
                    }
                    placeholder="S:5, M:3, L:2"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    setProductModal({open: false, mode: 'add', catId: ''})
                  }
                  className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={syncing || uploadingProductImage}
                  className="rounded-lg bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  حفظ المنتج
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}