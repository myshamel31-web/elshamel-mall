<<<<<<< HEAD
import { supabase } from './lib/supabase';
import {useCallback, useEffect, useState} from 'react';
=======
import {supabase} from './lib/supabase';
import {useCallback, useEffect, useRef, useState} from 'react';
>>>>>>> ffff4b5 (Merge mall_state on save and resync on focus)
import {AdminDashboard} from './components/AdminDashboard.tsx';
import {MallHome} from './components/MallHome.tsx';
import {Navbar, type AppView} from './components/Navbar.tsx';
import {StoreFront} from './components/StoreFront.tsx';
import {getStoreTheme} from './lib/themes.ts';
import type {MallData, OrderItem, Product} from './types/mall.ts';

type VersionedMallData = MallData & {
  dataVersion?: string;
};

const MALL_STORAGE_KEY = 'elshamel_mall_data';
const MALL_STATE_ID = 'elshamel';

function parseRouteFromUrl(): {
  view: AppView;
  storeId?: string;
} {
  const {pathname, search} = window.location;
  if (pathname === '/admin' || pathname === '/admin.html') {
    return {view: 'admin'};
  }
  if (pathname === '/store' || pathname === '/store.html') {
    const params = new URLSearchParams(search);
    const name = params.get('name') || 'hosam';
    return {view: 'store', storeId: name};
  }
  return {view: 'mall'};
}

const DEFAULT_MALL_DATA: VersionedMallData = {
  dataVersion: '2026-12-19-default',
  mallName: 'مول الشامل',
  mallTagline:
    'وجهة تسوّق عصرية تجمع متاجرك المفضلة في تجربة واحدة سريعة ومباشرة',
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

function writeLocalMallCache(data: VersionedMallData) {
  try {
    localStorage.setItem(MALL_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // تجاهل أخطاء التخزين المحلي إن وُجدت
  }
}

function readLocalMallCache(): VersionedMallData | null {
  try {
    const saved = localStorage.getItem(MALL_STORAGE_KEY);
    if (!saved) return null;
    return JSON.parse(saved) as VersionedMallData;
  } catch {
    try {
      localStorage.removeItem(MALL_STORAGE_KEY);
    } catch {
      // تجاهل
    }
    return null;
  }
}

export default function App() {
  const isAdmin =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('admin') === '1';

  const initialRoute = parseRouteFromUrl();
  const [view, setView] = useState<AppView>(initialRoute.view);
  const [activeStoreId, setActiveStoreId] = useState<string>(
    initialRoute.storeId || 'hosam',
  );
  const [openAddStoreOnAdmin, setOpenAddStoreOnAdmin] = useState(false);

  const [mall, setMall] = useState<MallData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Per-store shopping carts
  const [carts, setCarts] = useState<Record<string, OrderItem[]>>({});
  const [cartOpen, setCartOpen] = useState(false);
useEffect(() => {
    let isMounted = true;

<<<<<<< HEAD
    const loadMallFromSupabase = async () => {
      try {
        const { data, error: fetchError } = await supabase
          .from('mall_state')
          .select('data')
          .eq('id', 'elshamel')
          .maybeSingle();

        if (!fetchError && data?.data && isMounted) {
          setMall(data.data as MallData);
          localStorage.setItem('elshamel_mall_data', JSON.stringify(data.data));
          setLoading(false);
        }
      } catch (err) {
        console.error('Supabase initial load error:', err);
      }
    };

    loadMallFromSupabase();

    const channel = supabase
      .channel('mall-state-sync')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mall_state',
          filter: 'id=eq.elshamel',
        },
        (payload) => {
          const updated = (payload.new as { data?: MallData })?.data;
          if (updated && isMounted) {
            setMall(updated);
            localStorage.setItem('elshamel_mall_data', JSON.stringify(updated));
          }
        },
      )
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, []);
=======
  const isMountedRef = useRef(true);
  const latestVersionRef = useRef<string | undefined>(undefined);

  const applyMallSnapshot = useCallback((nextData: VersionedMallData) => {
    if (!isMountedRef.current) return;
    const incomingVersion = nextData.dataVersion;
    const currentVersion = latestVersionRef.current;

    // تجاهل لقطة أقدم من النسخة الحالية لتفادي رجوع البيانات للخلف
    if (
      currentVersion &&
      incomingVersion &&
      /^\d+$/.test(currentVersion) &&
      /^\d+$/.test(incomingVersion) &&
      Number(incomingVersion) < Number(currentVersion)
    ) {
      return;
    }

    if (incomingVersion) {
      latestVersionRef.current = incomingVersion;
    }
    writeLocalMallCache(nextData);
    setMall(nextData);
  }, []);

  const fetchSupabaseMallState = useCallback(async (): Promise<VersionedMallData | null> => {
    try {
      const {data, error: fetchError} = await supabase
        .from('mall_state')
        .select('data, data_version')
        .eq('id', MALL_STATE_ID)
        .maybeSingle();

      if (fetchError) {
        console.error('Supabase mall_state fetch error:', fetchError.message);
        return null;
      }

      const rawData = data?.data as VersionedMallData | null | undefined;
      if (!rawData || typeof rawData !== 'object' || !rawData.stores) {
        return null;
      }

      const version =
        (typeof data?.data_version === 'string' && data.data_version) ||
        rawData.dataVersion;

      return version ? {...rawData, dataVersion: version} : rawData;
    } catch (err) {
      console.error('Supabase mall_state network error:', err);
      return null;
    }
  }, []);

>>>>>>> ffff4b5 (Merge mall_state on save and resync on focus)
  const loadMall = useCallback(async () => {
    try {
      setError('');
      const localData = readLocalMallCache();
      if (localData?.stores && isMountedRef.current) {
        latestVersionRef.current = localData.dataVersion;
        setMall(localData);
      }

      // الأولوية لقاعدة البيانات السحابية حتى تبقى الإضافات من الموبايل/اللابتوب متطابقة
      const remoteSupabaseData = await fetchSupabaseMallState();
      if (remoteSupabaseData) {
        applyMallSnapshot(remoteSupabaseData);
        return;
      }

      const res = await fetch('/mall.json', {cache: 'no-store'});
      if (res.ok) {
        const jsonData = (await res.json()) as VersionedMallData;
        if (!localData) {
          applyMallSnapshot(jsonData);
          return;
        }
        if (
          jsonData.dataVersion &&
          localData.dataVersion &&
          jsonData.dataVersion !== localData.dataVersion &&
          !/^\d+$/.test(localData.dataVersion)
        ) {
          applyMallSnapshot(jsonData);
          return;
        }
      }

      if (!localData) {
        applyMallSnapshot(DEFAULT_MALL_DATA);
      }
    } catch (_err) {
      if (!readLocalMallCache()) {
        applyMallSnapshot(DEFAULT_MALL_DATA);
      }
      setError(
        'تعذر تحميل ملف البيانات المحدّث، تم عرض النسخة الاحتياطية مؤقتاً.',
      );
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [applyMallSnapshot, fetchSupabaseMallState]);

  useEffect(() => {
    isMountedRef.current = true;
    void loadMall();

    const channel = supabase
      .channel('mall-state-sync')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mall_state',
        },
        (payload) => {
          const row = payload.new as
            | {id?: string; data?: VersionedMallData; data_version?: string}
            | undefined;
          if (!row || row.id !== MALL_STATE_ID || !row.data?.stores) {
            return;
          }
          const version = row.data_version || row.data.dataVersion;
          applyMallSnapshot(
            version ? {...row.data, dataVersion: version} : row.data,
          );
        },
      )
      .subscribe();

    const handleSyncOnReturn = () => {
      if (document.visibilityState === 'visible') {
        void fetchSupabaseMallState().then((remote) => {
          if (remote) applyMallSnapshot(remote);
        });
      }
    };

    window.addEventListener('focus', handleSyncOnReturn);
    document.addEventListener('visibilitychange', handleSyncOnReturn);

    return () => {
      isMountedRef.current = false;
      window.removeEventListener('focus', handleSyncOnReturn);
      document.removeEventListener('visibilitychange', handleSyncOnReturn);
      void supabase.removeChannel(channel);
    };
  }, [applyMallSnapshot, fetchSupabaseMallState, loadMall]);

  useEffect(() => {
    const handlePopState = () => {
      const next = parseRouteFromUrl();
      setView(next.view);
      if (next.storeId) setActiveStoreId(next.storeId);
      setCartOpen(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  function navigateToMall(sectionId?: string) {
    setView('mall');
    setCartOpen(false);
    setOpenAddStoreOnAdmin(false);
    window.history.pushState({}, '', '/');
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({behavior: 'smooth'});
      }, 60);
    } else {
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  }

  function navigateToStore(storeId: string) {
    setActiveStoreId(storeId);
    setView('store');
    setCartOpen(false);
    setOpenAddStoreOnAdmin(false);
    window.history.pushState(
      {},
      '',
      `/store?name=${encodeURIComponent(storeId)}`,
    );
    window.scrollTo({top: 0, behavior: 'smooth'});
  }

  function navigateToAdmin(openAddStore = false) {
    setOpenAddStoreOnAdmin(openAddStore);
    setView('admin');
    setCartOpen(false);
    window.history.pushState({}, '', '/admin');
    window.scrollTo({top: 0, behavior: 'smooth'});
  }

  function handleAddToCart(product: Product, size: string | null) {
    setCarts((prev) => {
      const storeCart = prev[activeStoreId] || [];
      const existingIndex = storeCart.findIndex(
        (item) => item.id === product.id && (item.size || null) === size,
      );
      if (existingIndex !== -1) {
        const updated = [...storeCart];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1,
        };
        return {...prev, [activeStoreId]: updated};
      }
      return {
        ...prev,
        [activeStoreId]: [
          ...storeCart,
          {
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1,
            size,
          },
        ],
      };
    });
  }

  function handleUpdateCartQuantity(
    id: string,
    size: string | null | undefined,
    delta: number,
  ) {
    setCarts((prev) => {
      const storeCart = prev[activeStoreId] || [];
      const updated = storeCart
        .map((item) => {
          if (item.id === id && (item.size || null) === (size || null)) {
            return {...item, quantity: item.quantity + delta};
          }
          return item;
        })
        .filter((item) => item.quantity > 0);
      return {...prev, [activeStoreId]: updated};
    });
  }

  function handleRemoveCartItem(
    id: string,
    size: string | null | undefined,
  ) {
    setCarts((prev) => {
      const storeCart = prev[activeStoreId] || [];
      return {
        ...prev,
        [activeStoreId]: storeCart.filter(
          (item) =>
            !(item.id === id && (item.size || null) === (size || null)),
        ),
      };
    });
  }

  function handleClearCart() {
    setCarts((prev) => ({...prev, [activeStoreId]: []}));
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FA] text-slate-600">
        <p className="font-display text-base font-semibold">
          جاري تجهيز مول الشامل...
        </p>
      </div>
    );
  }

  if (!mall) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FA] p-6 text-center">
        <p className="text-base font-semibold text-slate-800">
          {error || 'تعذر تحميل بيانات المتاجر'}
        </p>
        <button
          type="button"
          onClick={() => void loadMall()}
          className="mt-4 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const activeStore = mall.stores[activeStoreId];
  const activeCart = carts[activeStoreId] || [];
  const activeCartCount = activeCart.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900">
      <Navbar
        mallName={mall.mallName}
        currentView={view}
        cartCount={activeCartCount}
        storeTheme={activeStore ? getStoreTheme(activeStore.theme) : undefined}
        isAdmin={isAdmin}
        onNavigateMall={navigateToMall}
        onNavigateAdmin={() => navigateToAdmin(false)}
        onOpenCart={() => setCartOpen(true)}
      />

      {error && (
        <div className="bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-800">
          {error}
        </div>
      )}

      {view === 'mall' && (
        <MallHome
          mall={mall}
          isAdmin={isAdmin}
          onOpenStore={navigateToStore}
          onOpenAdminAddStore={() => navigateToAdmin(true)}
        />
      )}

      {view === 'store' && activeStore && (
        <StoreFront
          store={activeStore}
          onBackToMall={() => navigateToMall()}
          cart={activeCart}
          onAddToCart={handleAddToCart}
          onUpdateCartQuantity={handleUpdateCartQuantity}
          onRemoveCartItem={handleRemoveCartItem}
          onClearCart={handleClearCart}
          cartOpen={cartOpen}
          onSetCartOpen={setCartOpen}
        />
      )}

      {view === 'store' && !activeStore && (
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            المتجر المطلوب غير موجود
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            ربما تم حذف المتجر أو تغيير رابطه. يمكنك تصفح باقي متاجر المول.
          </p>
          <button
            type="button"
            onClick={() => navigateToMall('stores')}
            className="mt-6 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            العودة إلى مول الشامل
          </button>
        </div>
      )}

      {view === 'admin' && (
        <AdminDashboard
          mall={mall}
          initialOpenAddStore={openAddStoreOnAdmin}
          onMallUpdated={(nextMall) => applyMallSnapshot(nextMall)}
          onPreviewStore={navigateToStore}
        />
      )}
    </div>
  );
}