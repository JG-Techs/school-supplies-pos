import { Database as SupabaseDatabase } from './supabase';

export type UserRole = 'admin' | 'cashier';
export type PaymentMethod = 'cash' | 'card' | 'gcash' | 'maya';
export type InventoryReason = 'sale' | 'restock' | 'adjustment';

// Re-export specific row types for convenience
export type Profile = SupabaseDatabase['public']['Tables']['profiles']['Row'];
export type Category = SupabaseDatabase['public']['Tables']['categories']['Row'];
export type Product = SupabaseDatabase['public']['Tables']['products']['Row'] & {
  category?: Category | null;
  is_vat?: boolean; // Added manually, pending DB gen
};
export type Sale = SupabaseDatabase['public']['Tables']['sales']['Row'] & {
  cashier?: Profile | null;
  sale_items?: SaleItem[];
};
export type SaleItem = SupabaseDatabase['public']['Tables']['sale_items']['Row'] & {
  product?: Product | null;
};
export type InventoryLog = SupabaseDatabase['public']['Tables']['inventory_logs']['Row'] & {
  product?: Product | null;
};
export type ShiftLog = SupabaseDatabase['public']['Tables']['shift_logs']['Row'] & {
  cashier?: Profile | null;
};

// Cart types for POS
export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Cart {
  items: CartItem[];
  total: number;
}

// Form types
export interface ProductFormData {
  name: string;
  sku: string;
  category_id: string | null;
  price: number;
  cost: number;
  stock: number;
  min_stock: number;
  is_active: boolean;
  is_vat: boolean;
}

export interface SaleFormData {
  items: {
    product_id: string;
    quantity: number;
  }[];
  payment_method: PaymentMethod;
}

// Use the generated Database type as the source of truth
export type Database = SupabaseDatabase;
