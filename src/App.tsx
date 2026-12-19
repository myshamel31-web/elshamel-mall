import {useCallback, useEffect, useState} from 'react';
import {AdminDashboard} from './components/AdminDashboard.tsx';
import {MallHome} from './components/MallHome.tsx';
import {Navbar, type AppView} from './components/Navbar.tsx';
import {StoreFront} from './components/StoreFront.tsx';
import {getStoreTheme} from './lib/themes.ts';
import type {MallData, OrderItem, Product} from './types/mall.ts';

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

const loadMall = useCallback(async () => {
    try {
      setError('');
      const savedLocal = localStorage.getItem('elshamel_mall_data');
      const localData = savedLocal ? (JSON.parse(savedLocal) as MallData) : null;

      // قراءة الملف المحدث من public/mall.json أولاً للتحقق من رقم الإصدار
      const res = await fetch('/mall.json', { cache: 'no-store' });
      if (res.ok) {
        const remoteData = (await res.json()) as MallData;
        // إذا لم توجد بيانات محلية أو تغير رقم الإصدار، نعتمد النسخة الجديدة ونحدث التخزين
        if (!localData || (remoteData as any).dataVersion !== (localData as any).dataVersion) {
          localStorage.setItem('elshamel_mall_data', JSON.stringify(remoteData));
          setMall(remoteData);
          return;
        }
      }

      if (localData) {
        setMall(localData);
        return;
      }

      setError('تعذر العثور على ملف بيانات المول (public/mall.json).');
    } catch {
      setError('حدث خطأ أثناء تحميل بيانات المتاجر، يرجى تحديث الصفحة.');
    } finally {
      setLoading(false);
    }
  }, []);
      setMall(defaultMallData);
    } catch {
      setError('حدث خطأ أثناء تحميل بيانات المتاجر، يرجى تحديث الصفحة.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void loadMall();
  }, [loadMall]);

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

  if (error || !mall) {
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
          onMallUpdated={(nextMall) => setMall(nextMall)}
          onPreviewStore={navigateToStore}
        />
      )}
    </div>
  );
}
