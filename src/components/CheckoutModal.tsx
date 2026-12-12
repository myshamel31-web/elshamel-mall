import {useState} from 'react';
import {CheckCircle2, MessageCircle, X} from 'lucide-react';
import type {StoreThemeTokens} from '../lib/themes.ts';
import type {Order, OrderItem, Store} from '../types/mall.ts';

interface CheckoutModalProps {
  open: boolean;
  store: Store;
  theme: StoreThemeTokens;
  items: OrderItem[];
  onClose: () => void;
  onOrderSuccess: (order: Order) => void;
}

export function CheckoutModal({
  open,
  store,
  theme,
  items,
  onClose,
  onOrderSuccess,
}: CheckoutModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!open) return null;

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  function buildWhatsAppUrl(order: Order): string {
    const lines = [
      `مرحباً، أود تأكيد الطلب رقم #${order.id} من *${store.name}*:`,
      '',
      `الاسم: ${order.customerName}`,
      `الهاتف: ${order.customerPhone}`,
      `العنوان: ${order.customerAddress}`,
    ];
    if (order.notes) {
      lines.push(`ملاحظات: ${order.notes}`);
    }
    lines.push('', 'المنتجات:');
    for (const item of order.items) {
      const sizeText = item.size ? ` (مقاس: ${item.size})` : '';
      lines.push(
        `- ${item.name}${sizeText} × ${item.quantity} = ${item.price * item.quantity} ج.م`,
      );
    }
    lines.push('', `الإجمالي: ${order.total} ج.م`);
    return `https://wa.me/${store.phone}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      setError('يرجى إدخال الاسم ورقم الهاتف والعنوان بالكامل.');
      return;
    }

    setSubmitting(true);
    try {
      const storageKey = 'elshamel_orders_data';
      let currentData: {orders: Order[]; nextId: number} = {
        orders: [],
        nextId: 1001,
      };

      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          const parsed = JSON.parse(saved) as {orders?: Order[]; nextId?: number};
          if (Array.isArray(parsed.orders)) {
            currentData.orders = parsed.orders;
          }
          if (typeof parsed.nextId === 'number') {
            currentData.nextId = parsed.nextId;
          }
        }
      } catch {
        // تجاهل أخطاء قراءة التخزين المحلي والبدء بقيم افتراضية
      }

      const total = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      );

      const newOrder: Order = {
        id: currentData.nextId,
        storeId: store.id,
        storeName: store.name,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        notes: notes.trim(),
        items,
        total,
        status: 'new',
        createdAt: new Date().toISOString(),
      };

      localStorage.setItem(
        storageKey,
        JSON.stringify({
          orders: [newOrder, ...currentData.orders],
          nextId: currentData.nextId + 1,
        }),
      );

      setConfirmedOrder(newOrder);
      onOrderSuccess(newOrder);
    } catch {
      setError('تعذّر تسجيل الطلب، حاول مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  }
  function handleCloseAndReset() {
    setConfirmedOrder(null);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setNotes('');
    setError('');
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="إتمام الطلب"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {confirmedOrder ? 'تم تسجيل طلبك بنجاح' : 'بيانات التوصيل وتأكيد الطلب'}
          </h2>
          <button
            type="button"
            onClick={handleCloseAndReset}
            aria-label="إغلاق"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="mt-5">
            <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
              <CheckCircle2
                className="h-6 w-6 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <div>
                <p className="font-display text-base font-bold tabular-nums">
                  طلب رقم #{confirmedOrder.id} — قيد المراجعة
                </p>
                <p className="mt-0.5 text-sm text-emerald-800">
                  تم حفظ الطلب في {store.name}. أرسل تفاصيل الطلب عبر واتساب
                  لتسريع التوصيل.
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex justify-between text-slate-700">
                <span>العميل: {confirmedOrder.customerName}</span>
                <span className="tabular-nums">{confirmedOrder.customerPhone}</span>
              </div>
              <p className="mt-1 text-slate-600">
                العنوان: {confirmedOrder.customerAddress}
              </p>
              <div className="mt-3 border-t border-slate-200 pt-3 flex justify-between font-bold text-slate-900">
                <span>الإجمالي المستحق عند الاستلام</span>
                <span className="tabular-nums">{confirmedOrder.total} ج.م</span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a
                href={buildWhatsAppUrl(confirmedOrder)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#128C7E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#075E54] transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>إرسال الطلب عبر واتساب الآن</span>
              </a>
              <button
                type="button"
                onClick={handleCloseAndReset}
                className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                متابعة التسوق
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="custName"
                className="block text-sm font-semibold text-slate-800"
              >
                الاسم بالكامل
              </label>
              <input
                id="custName"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="مثال: أحمد محمد"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="custPhone"
                className="block text-sm font-semibold text-slate-800"
              >
                رقم الهاتف
              </label>
              <input
                id="custPhone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="مثال: 01012345678"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="custAddress"
                className="block text-sm font-semibold text-slate-800"
              >
                العنوان بالتفصيل
              </label>
              <textarea
                id="custAddress"
                rows={2}
                required
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                placeholder="المدينة - الشارع - رقم العقار والشقة"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="custNotes"
                className="block text-sm font-semibold text-slate-800"
              >
                ملاحظات إضافية (اختياري)
              </label>
              <input
                id="custNotes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: الاتصال قبل الوصول"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between">
              <span className="text-sm text-slate-600">
                الإجمالي ({items.reduce((s, i) => s + i.quantity, 0)} قطع)
              </span>
              <span className="font-display text-lg font-bold text-slate-900 tabular-nums">
                {total} ج.م
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleCloseAndReset}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`rounded-lg px-6 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer ${theme.primaryBg} ${theme.primaryHoverBg}`}
              >
                {submitting ? 'جاري حفظ الطلب...' : 'تأكيد الطلب'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
