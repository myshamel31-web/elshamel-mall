import {useMemo, useState} from 'react';
import {
  ArrowRight,
  Check,
  MessageCircle,
  Search,
  ShoppingBag,
} from 'lucide-react';
import {getStoreImage, getStoreTheme} from '../lib/themes.ts';
import type {Order, OrderItem, Product, Store} from '../types/mall.ts';
import {CartDrawer} from './CartDrawer.tsx';
import {CheckoutModal} from './CheckoutModal.tsx';

interface StoreFrontProps {
  store: Store;
  onBackToMall: () => void;
  cart: OrderItem[];
  onAddToCart: (product: Product, size: string | null) => void;
  onUpdateCartQuantity: (
    id: string,
    size: string | null | undefined,
    delta: number,
  ) => void;
  onRemoveCartItem: (id: string, size: string | null | undefined) => void;
  onClearCart: () => void;
  cartOpen: boolean;
  onSetCartOpen: (open: boolean) => void;
}

export function StoreFront({
  store,
  onBackToMall,
  cart,
  onAddToCart,
  onUpdateCartQuantity,
  onRemoveCartItem,
  onClearCart,
  cartOpen,
  onSetCartOpen,
}: StoreFrontProps) {
  const theme = getStoreTheme(store.theme);
  const categoryEntries = Object.entries(store.categories);

  const [activeCatKey, setActiveCatKey] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [brokenProductImages, setBrokenProductImages] = useState<
    Record<string, boolean>
  >({});
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>(
    {},
  );
  const [justAddedKey, setJustAddedKey] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lastOrderReceipt, setLastOrderReceipt] = useState<Order | null>(null);

  const storeBannerSrc = store.imageUrl?.trim()
    ? store.imageUrl.trim()
    : getStoreImage(store.imageKey);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list: Array<{catKey: string; catName: string; product: Product}> =
      [];

    for (const [catKey, cat] of categoryEntries) {
      if (activeCatKey !== 'all' && activeCatKey !== catKey) continue;
      for (const product of cat.products) {
        if (
          q &&
          !product.name.toLowerCase().includes(q) &&
          !(product.desc || '').toLowerCase().includes(q)
        ) {
          continue;
        }
        list.push({catKey, catName: cat.name, product});
      }
    }
    return list;
  }, [categoryEntries, activeCatKey, searchQuery]);

  function getDefaultSize(product: Product): string | null {
    if (!product.hasSizes || !product.sizes) return null;
    if (selectedSizes[product.id]) return selectedSizes[product.id];
    const firstAvailable = Object.entries(product.sizes).find(
      ([, qty]) => qty > 0,
    );
    return firstAvailable ? firstAvailable[0] : null;
  }

  function handleAdd(product: Product) {
    const chosenSize = product.hasSizes ? getDefaultSize(product) : null;
    if (product.hasSizes && !chosenSize) return;
    onAddToCart(product, chosenSize);
    setJustAddedKey(product.id);
    window.setTimeout(() => {
      setJustAddedKey((curr) => (curr === product.id ? null : curr));
    }, 1100);
  }

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  return (
    <main className="min-h-screen pb-24 md:pb-16">
      {/* Store Header Banner */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBackToMall}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>العودة إلى مول الشامل</span>
          </button>

          <div className="mt-6 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <span>متجر معتمد في مول الشامل</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {categoryEntries.length} أقسام
                </span>
              </div>

              <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
                {store.name}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                {store.tagline}
              </p>
              {store.description && (
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
                  {store.description}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={`https://wa.me/${store.phone}?text=${encodeURIComponent(
                    `مرحباً، أود التسوق من ${store.name}`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>تواصل مباشر عبر واتساب</span>
                </a>
                {lastOrderReceipt && (
                  <span className="text-sm font-medium text-emerald-700">
                    تم حفظ طلبك رقم #{lastOrderReceipt.id}
                  </span>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                {!imgFailed ? (
                  <img
                    src={storeBannerSrc}
                    alt={`صورة متجر ${store.name}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    className={`flex h-full w-full items-center justify-center ${theme.softBg}`}
                  >
                    <span className="text-5xl" aria-hidden="true">
                      {store.emoji}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="mx-auto max-w-[1280px] px-4 pt-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-center">
          {/* Interactive category filter buttons */}
          <div
            role="tablist"
            aria-label="أقسام المتجر"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCatKey === 'all'}
              onClick={() => setActiveCatKey('all')}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeCatKey === 'all'
                  ? `${theme.primaryBg} text-white`
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              جميع الأقسام
            </button>
            {categoryEntries.map(([catKey, cat]) => (
              <button
                key={catKey}
                type="button"
                role="tab"
                aria-selected={activeCatKey === catKey}
                onClick={() => setActiveCatKey(catKey)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCatKey === catKey
                    ? `${theme.primaryBg} text-white`
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث داخل المتجر..."
              aria-label="ابحث داخل المتجر"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </div>

        {/* Products Grid */}
        {visibleProducts.length === 0 ? (
          <div className="mt-10 rounded-xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-base font-medium text-slate-700">
              لا توجد منتجات في هذا القسم حالياً.
            </p>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                مسح البحث
              </button>
            )}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProducts.map(({catName, product}) => {
              const sizeEntries =
                product.hasSizes && product.sizes
                  ? Object.entries(product.sizes)
                  : [];
              const availableSizes = sizeEntries.filter(([, qty]) => qty > 0);
              const currentSize = getDefaultSize(product);
              const outOfStockSizes =
                product.hasSizes && availableSizes.length === 0;
              const isAvailable =
                product.available &&
                !outOfStockSizes;
              const isJustAdded = justAddedKey === product.id;
              const productImageSrc = product.imageUrl?.trim();
              const showProductImage =
                Boolean(productImageSrc) && !brokenProductImages[product.id];

              if (!isAvailable) return null;

              return (
                <article
                  key={product.id}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white p-6 transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <div>
                    {showProductImage && (
                      <div className="mb-4 aspect-[4/3] w-full overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                        <img
                          src={productImageSrc}
                          alt={product.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenProductImages((prev) => ({
                              ...prev,
                              [product.id]: true,
                            }))
                          }
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}

                    {/* Unboxed metadata line */}
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>{catName}</span>
                      <span>
                        {isAvailable
                          ? product.badge || 'متوفر'
                          : 'غير متوفر حالياً'}
                      </span>
                    </div>

                    <h3 className="mt-2.5 font-display text-lg font-bold text-slate-900">
                      {product.name}
                    </h3>

                    {product.desc && (
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600 line-clamp-2">
                        {product.desc}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <div className="flex items-baseline justify-between">
                      <span className="font-display text-xl font-bold text-slate-900 tabular-nums">
                        {product.price} ج.م
                      </span>
                      {product.hasSizes && currentSize && (
                        <span className="text-xs text-slate-500 tabular-nums">
                          متاح {product.sizes?.[currentSize] ?? 0} قطعة
                        </span>
                      )}
                    </div>

                    {product.hasSizes && sizeEntries.length > 0 && (
                      <div className="mt-3">
                        <span className="block text-xs font-medium text-slate-600 mb-1.5">
                          اختر المقاس:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {sizeEntries.map(([sizeName, qty]) => {
                            const disabled = qty <= 0;
                            const selected = currentSize === sizeName;
                            return (
                              <button
                                key={sizeName}
                                type="button"
                                disabled={disabled}
                                onClick={() =>
                                  setSelectedSizes((prev) => ({
                                    ...prev,
                                    [product.id]: sizeName,
                                  }))
                                }
                                className={`min-w-[2.5rem] rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                                  selected
                                    ? `${theme.primaryBg} border-transparent text-white`
                                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                                }`}
                              >
                                {sizeName}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => handleAdd(product)}
                      className={`mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 ${
                        isAvailable
                          ? `${theme.primaryBg} ${theme.primaryHoverBg} text-white`
                          : ''
                      }`}
                    >
                      {isJustAdded ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>تمت الإضافة للسلة</span>
                        </>
                      ) : isAvailable ? (
                        <>
                          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                          <span>إضافة إلى السلة</span>
                        </>
                      ) : (
                        <span>غير متوفر حالياً</span>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Mobile Compact Bottom Cart Bar (<= 15% mobile viewport height) */}
      {cartItemCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white px-4 py-3 shadow-lg md:hidden">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500 tabular-nums">
                {cartItemCount} منتجات في السلة
              </div>
              <div className="font-display text-base font-bold text-slate-900 tabular-nums">
                {cartTotal} ج.م
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSetCartOpen(true)}
              className={`rounded-lg px-5 py-2.5 text-sm font-semibold text-white cursor-pointer ${theme.primaryBg}`}
            >
              عرض السلة وإتمام الطلب
            </button>
          </div>
        </div>
      )}

      {/* Slide-over Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        storeName={store.name}
        theme={theme}
        items={cart}
        onClose={() => onSetCartOpen(false)}
        onUpdateQuantity={onUpdateCartQuantity}
        onRemoveItem={onRemoveCartItem}
        onCheckout={() => {
          onSetCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        open={checkoutOpen}
        store={store}
        theme={theme}
        items={cart}
        onClose={() => setCheckoutOpen(false)}
        onOrderSuccess={(order) => {
          setLastOrderReceipt(order);
          onClearCart();
        }}
      />
    </main>
  );
}