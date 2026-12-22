export type StoreThemeKey =
  | 'emerald'
  | 'rose'
  | 'slate'
  | 'amber'
  | 'indigo'
  | 'teal';

export type StoreImageKey = 'hosam' | 'rose' | 'concept' | 'rose_lingerie';

export interface Product {
  id: string;
  name: string;
  price: number;
  desc?: string;
  available: boolean;
  hasSizes: boolean;
  sizes?: Record<string, number>;
  badge?: string;
}

export interface Category {
  name: string;
  description?: string;
  products: Product[];
}

export interface Store {
  id: string;
  name: string;
  emoji: string;
  phone: string;
  tagline: string;
  description?: string;
  theme: StoreThemeKey;
  imageKey: StoreImageKey;
  active: boolean;
  categories: Record<string, Category>;
}

export interface MallData {
  mallName: string;
  mallTagline: string;
  stores: Record<string, Store>;
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  size?: string | null;
}

export type OrderStatus = 'new' | 'preparing' | 'delivered' | 'cancelled';

export interface Order {
  id: number;
  storeId: string;
  storeName: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  notes?: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: string;
}

export interface OrdersData {
  orders: Order[];
  nextId: number;
}
