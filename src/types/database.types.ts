export type UserRole = 'admin' | 'cashier';
export type PaymentMethod = 'cash' | 'card' | 'gcash' | 'maya';
export type InventoryReason = 'sale' | 'restock' | 'adjustment';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category_id: string | null;
  price: number;
  cost: number;
  stock: number;
  min_stock: number;
  is_active: boolean;
  created_at: string;
  // Joined fields
  category?: Category;
}

export interface Sale {
  id: string;
  cashier_id: string | null;
  total_amount: number;
  payment_method: PaymentMethod;
  created_at: string;
  // Joined fields
  cashier?: Profile;
  sale_items?: SaleItem[];
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string | null;
  quantity: number;
  price: number;
  // Joined fields
  product?: Product;
}

export interface InventoryLog {
  id: string;
  product_id: string;
  change: number;
  reason: InventoryReason;
  reference_id: string | null;
  created_at: string;
  // Joined fields
  product?: Product;
}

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
}

export interface SaleFormData {
  items: {
    product_id: string;
    quantity: number;
  }[];
  payment_method: PaymentMethod;
}

// Database types for Supabase
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, 'created_at'> & { created_at?: string };
        Update: Partial<Omit<Profile, 'id'>>;
      };
      categories: {
        Row: Category;
        Insert: Omit<Category, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<Category, 'id'>>;
      };
      products: {
        Row: Product;
        Insert: Omit<Product, 'id' | 'created_at' | 'category'> & { id?: string; created_at?: string };
        Update: Partial<Omit<Product, 'id' | 'category'>>;
      };
      sales: {
        Row: Sale;
        Insert: Omit<Sale, 'id' | 'created_at' | 'cashier' | 'sale_items'> & { id?: string; created_at?: string };
        Update: Partial<Omit<Sale, 'id' | 'cashier' | 'sale_items'>>;
      };
      sale_items: {
        Row: SaleItem;
        Insert: Omit<SaleItem, 'id' | 'product'> & { id?: string };
        Update: Partial<Omit<SaleItem, 'id' | 'product'>>;
      };
      inventory_logs: {
        Row: InventoryLog;
        Insert: Omit<InventoryLog, 'id' | 'created_at' | 'product'> & { id?: string; created_at?: string };
        Update: Partial<Omit<InventoryLog, 'id' | 'product'>>;
      };
    };
    Functions: {
      create_sale: {
        Args: {
          p_cashier_id: string;
          p_payment_method: string;
          p_items: object;
        };
        Returns: string;
      };
      adjust_inventory: {
        Args: {
          p_product_id: string;
          p_change: number;
          p_reason: string;
        };
        Returns: void;
      };
      get_user_role: {
        Args: {
          user_id: string;
        };
        Returns: string;
      };
    };
  };
}
