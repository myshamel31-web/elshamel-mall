import {Minus, Plus, ShoppingBag, Trash2, X} from 'lucide-react';
import type {StoreThemeTokens} from '../lib/themes.ts';
import type {OrderItem} from '../types/mall.ts';

interface CartDrawerProps {
  open: boolean;
  storeName: string;
  theme: StoreThemeTokens;
  items: OrderItem[];
  onClose: () => void;
  onUpdateQuantity: (id: string, size: string | null | undefined, delta: number) => void;
  onRemoveItem: (id: string, size: string | null | undefined) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  storeName,
  theme,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="سلة التسوق"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              سلة التسوق
            </h2>
            <p className="text-xs text-slate-500">{storeName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق السلة"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag
                className="h-10 w-10 text-slate-300"
                aria-hidden="true"
              />
              <p className="mt-3 font-medium text-slate-700">
                سلة التسوق فارغة حالياً
              </p>
              <p className="mt-1 text-sm text-slate-500">
                أضف منتجات من المتجر للبدء في تجهيز طلبك.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {items.map((item) => {
                const key = `${item.id}__${item.size || 'nosize'}`;
                return (
                  <li key={key} className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          {item.name}
                        </h3>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                          <span className="tabular-nums">
                            {item.price} ج.م للقطعة
                          </span>
                          {item.size && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>المقاس: {item.size}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id, item.size)}
                        aria-label={`حذف ${item.name}`}
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(item.id, item.size, -1)
                          }
                          aria-label="تقليل الكمية"
                          className="inline-flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-200/70 rounded-r-lg cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="min-w-[2.25rem] text-center text-sm font-semibold text-slate-900 tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(item.id, item.size, 1)
                          }
                          aria-label="زيادة الكمية"
                          className="inline-flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-200/70 rounded-l-lg cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="font-display text-sm font-bold text-slate-900 tabular-nums">
                        {item.price * item.quantity} ج.م
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 px-6 py-5">
            <div className="flex items-center justify-between text-base">
              <span className="font-medium text-slate-700">الإجمالي</span>
              <span className="font-display text-xl font-bold text-slate-900 tabular-nums">
                {total} ج.م
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              الدفع عند الاستلام · تأكيد فوري عبر واتساب
            </p>
            <button
              type="button"
              onClick={onCheckout}
              className={`mt-4 w-full rounded-lg px-5 py-3 text-sm font-semibold text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${theme.primaryBg} ${theme.primaryHoverBg} ${theme.ringClass}`}
            >
              متابعة وإتمام الطلب
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
