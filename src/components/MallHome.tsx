import {useState} from 'react';
import {
  ArrowLeft,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Store as StoreIcon,
  Truck,
} from 'lucide-react';
import {
  getStoreImage,
  getStoreTheme,
  MALL_HERO_IMAGE,
} from '../lib/themes.ts';
import type {MallData, Store} from '../types/mall.ts';

interface MallHomeProps {
  mall: MallData;
  isAdmin?: boolean;
  onOpenStore: (storeId: string) => void;
  onOpenAdminAddStore: () => void;
}

export function MallHome({
  mall,
  isAdmin = false,
  onOpenStore,
  onOpenAdminAddStore,
}: MallHomeProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [failedStoreImages, setFailedStoreImages] = useState<
    Record<string, boolean>
  >({});
  const [searchQuery, setSearchQuery] = useState('');

  const allStores = Object.values(mall.stores).filter((s) => s.active);
  const filteredStores = allStores.filter((store) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const catNames = Object.values(store.categories)
      .map((c) => c.name)
      .join(' ');
    return (
      store.name.toLowerCase().includes(q) ||
      store.tagline.toLowerCase().includes(q) ||
      catNames.toLowerCase().includes(q)
    );
  });

  const totalProducts = allStores.reduce((sum, store) => {
    return (
      sum +
      Object.values(store.categories).reduce(
        (catSum, cat) => catSum + cat.products.length,
        0,
      )
    );
  }, 0);

  const totalCategories = allStores.reduce(
    (sum, store) => sum + Object.keys(store.categories).length,
    0,
  );

  return (
    <main className="min-h-screen">
      {/* Section 1: Architectural Split Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-6 lg:py-4">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  {mall.mallName} · تجربة تسوّق متكاملة
                </p>
                <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl [text-wrap:balance]">
                  تسوّق من متاجرك المفضلة بتجربة عصرية ومباشرة
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  {mall.mallTagline}. تصفّح الأقسام، أضف منتجاتك إلى السلة،
                  وأرسل طلبك مباشرة عبر واتساب في ثوانٍ.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#stores"
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                  >
                    <span>استكشف المتاجر</span>
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </a>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={onOpenAdminAddStore}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>إضافة متجر للمول</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-80 lg:h-full lg:min-h-[380px]">
                {!heroImgError ? (
                  <img
                    src={MALL_HERO_IMAGE}
                    alt="ردهة مول الشامل الحديثة"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-8 text-center">
                    <StoreIcon
                      className="h-12 w-12 text-slate-500"
                      aria-hidden="true"
                    />
                    <span className="mt-3 font-display text-lg font-bold text-slate-800">
                      {mall.mallName}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-column Mall Summary Strip */}
          <div className="mt-12 grid grid-cols-2 gap-4 border-t border-slate-200 pt-8 md:grid-cols-4">
            <div>
              <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                {allStores.length}
              </div>
              <div className="mt-1 text-sm text-slate-600">
                متاجر نشطة حالياً
              </div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                {totalCategories}
              </div>
              <div className="mt-1 text-sm text-slate-600">
                أقسام تسوّق متنوعة
              </div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                {totalProducts}
              </div>
              <div className="mt-1 text-sm text-slate-600">
                منتجات متوفرة للطلب
              </div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-slate-900">
                واتساب مباشر
              </div>
              <div className="mt-1 text-sm text-slate-600">
                تأكيد فوري للطلب دون تسجيل
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Mall Stores Directory */}
      <section
        id="stores"
        className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              متاجر المول
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              {isAdmin
                ? 'اختر المتجر الذي ترغب بالتسوّق منه، أو أضف متجراً جديداً عبر لوحة التحكم'
                : 'اختر المتجر الذي ترغب بالتسوّق منه وتصفّح أقسامه ومنتجاته'}
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن متجر أو قسم..."
              aria-label="ابحث عن متجر أو قسم"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </div>

        {filteredStores.length === 0 ? (
          <div className="mt-10 rounded-xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-base font-medium text-slate-700">
              لا توجد متاجر مطابقة لبحثك حالياً.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              إظهار كل المتاجر
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredStores.map((store) => (
              <StoreCard
                key={store.id}
                store={store}
                imgFailed={Boolean(failedStoreImages[store.id])}
                onImgError={() =>
                  setFailedStoreImages((prev) => ({...prev, [store.id]: true}))
                }
                onOpen={() => onOpenStore(store.id)}
              />
            ))}

            {/* Add Store Card CTA (Admin Only) */}
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdminAddStore}
                className="group flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center transition-colors hover:border-slate-900 hover:bg-slate-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors group-hover:bg-slate-900 group-hover:text-white">
                  <Plus className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
                  أضف متجراً جديداً
                </h3>
                <p className="mt-2 max-w-xs text-sm text-slate-600">
                  وسّع مول الشامل بإضافة متجر جديد بأقسامه ومنتجاته ورقم واتساب
                  الخاص به
                </p>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Section 3: Mall Features */}
      <section
        id="features"
        className="border-t border-slate-200 bg-white py-14"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              لماذا التسوّق من {mall.mallName}؟
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              تصميم موحّد يجمع المتاجر المتنوعة مع سهولة التصفح والطلب السريع
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-[#F8F9FA] p-6">
              <MessageCircle
                className="h-5 w-5 text-slate-800"
                aria-hidden="true"
              />
              <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                طلب مباشر عبر واتساب
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                تجهّز السلة الفاتورة كاملة وتُرسل مباشرة لرقم المتجر دون الحاجة
                لإنشاء حساب.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8F9FA] p-6">
              <StoreIcon
                className="h-5 w-5 text-slate-800"
                aria-hidden="true"
              />
              <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                توسّع مرن للمتاجر
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                إمكانية إضافة متاجر جديدة وتخصيص ألوانها وأقسامها من لوحة
                التحكم فوراً.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8F9FA] p-6">
              <Truck className="h-5 w-5 text-slate-800" aria-hidden="true" />
              <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                توصيل سريع ومنظم
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                حفظ تلقائي لكل طلب برقم مرجعي وعنوان التوصيل لمتابعة التنفيذ
                بدقة.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8F9FA] p-6">
              <ShieldCheck
                className="h-5 w-5 text-slate-800"
                aria-hidden="true"
              />
              <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                مخزون ومقاسات دقيقة
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                عرض المقاسات المتاحة وتحديث حالة التوفر والأسعار بشكل لحظي.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        id="contact"
        className="border-t border-slate-200 bg-[#F8F9FA] py-12"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                {mall.mallName}
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-600">
                منصة متاجر عصرية تتيح التصفح السريع والطلب المباشر عبر الويب
                وواتساب.
              </p>
            </div>

            <div>
              <h4 className="font-display text-sm font-bold text-slate-900">
                المتاجر المتاحة
              </h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {allStores.map((store) => (
                  <li key={store.id}>
                    <button
                      type="button"
                      onClick={() => onOpenStore(store.id)}
                      className="hover:text-slate-900 hover:underline underline-offset-4 cursor-pointer"
                    >
                      {store.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-display text-sm font-bold text-slate-900">
                الدعم {isAdmin ? 'والإدارة' : 'والتواصل'}
              </h4>
              <p className="mt-3 text-sm text-slate-600">
                خدمة العملاء متاحة يومياً عبر واتساب الخاص بكل متجر.
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdminAddStore}
                  className="mt-3 text-sm font-semibold text-slate-900 hover:underline underline-offset-4 cursor-pointer"
                >
                  فتح لوحة تحكم المول
                </button>
              )}
            </div>
          </div>

          <div className="mt-10 border-t border-slate-200 pt-6 text-xs text-slate-500">
            © {new Date().getFullYear()} {mall.mallName} — جميع الحقوق محفوظة.
          </div>
        </div>
      </footer>
    </main>
  );
}

interface StoreCardProps {
  store: Store;
  imgFailed: boolean;
  onImgError: () => void;
  onOpen: () => void;
}

function StoreCard({store, imgFailed, onImgError, onOpen}: StoreCardProps) {
  const theme = getStoreTheme(store.theme);
  const categories = Object.values(store.categories);
  const productCount = categories.reduce(
    (sum, c) => sum + c.products.length,
    0,
  );
  const categoriesSummary = categories.map((c) => c.name).slice(0, 3).join(' · ');

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {!imgFailed ? (
          <img
            src={getStoreImage(store.imageKey)}
            alt={`واجهة متجر ${store.name}`}
            referrerPolicy="no-referrer"
            onError={onImgError}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            className={`flex h-full w-full flex-col items-center justify-center ${theme.softBg}`}
          >
            <span className="text-4xl" aria-hidden="true">
              {store.emoji}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          {/* Unboxed clean metadata line with middot separators */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="tabular-nums">{categories.length} أقسام</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{productCount} منتج</span>
          </div>

          <h3 className="mt-2 font-display text-xl font-bold text-slate-900">
            {store.name}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {store.tagline}
          </p>

          {categoriesSummary && (
            <p className="mt-3 text-xs text-slate-500 line-clamp-1">
              {categoriesSummary}
            </p>
          )}
        </div>

        <div className="mt-6 flex items-center gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onOpen}
            className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${theme.primaryBg} ${theme.primaryHoverBg} ${theme.ringClass}`}
          >
            <span>تسوّق من المتجر</span>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <a
            href={`https://wa.me/${store.phone}?text=${encodeURIComponent(
              `مرحباً، أود الاستفسار والتسوق من ${store.name}`,
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`مراسلة ${store.name} عبر واتساب`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}
