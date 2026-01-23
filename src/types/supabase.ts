export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export interface Database {
    public: {
        Tables: {
            categories: {
                Row: {
                    created_at: string
                    id: string
                    name: string
                }
                Insert: {
                    created_at?: string
                    id?: string
                    name: string
                }
                Update: {
                    created_at?: string
                    id?: string
                    name?: string
                }
                Relationships: []
            }
            inventory_logs: {
                Row: {
                    change: number
                    created_at: string
                    id: string
                    product_id: string
                    reason: string
                    reference_id: string | null
                }
                Insert: {
                    change: number
                    created_at?: string
                    id?: string
                    product_id: string
                    reason: string
                    reference_id?: string | null
                }
                Update: {
                    change?: number
                    created_at?: string
                    id?: string
                    product_id?: string
                    reason?: string
                    reference_id?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "inventory_logs_product_id_fkey"
                        columns: ["product_id"]
                        referencedRelation: "products"
                        referencedColumns: ["id"]
                    }
                ]
            }
            products: {
                Row: {
                    category_id: string | null
                    cost: number
                    created_at: string
                    id: string
                    is_active: boolean
                    min_stock: number
                    name: string
                    price: number
                    sku: string
                    stock: number
                }
                Insert: {
                    category_id?: string | null
                    cost: number
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    min_stock?: number
                    name: string
                    price: number
                    sku: string
                    stock?: number
                }
                Update: {
                    category_id?: string | null
                    cost?: number
                    created_at?: string
                    id?: string
                    is_active?: boolean
                    min_stock?: number
                    name?: string
                    price?: number
                    sku?: string
                    stock?: number
                }
                Relationships: [
                    {
                        foreignKeyName: "products_category_id_fkey"
                        columns: ["category_id"]
                        referencedRelation: "categories"
                        referencedColumns: ["id"]
                    }
                ]
            }
            profiles: {
                Row: {
                    created_at: string
                    full_name: string
                    id: string
                    role: "admin" | "cashier"
                }
                Insert: {
                    created_at?: string
                    full_name: string
                    id: string
                    role: "admin" | "cashier"
                }
                Update: {
                    created_at?: string
                    full_name?: string
                    id?: string
                    role?: "admin" | "cashier"
                }
                Relationships: [
                    {
                        foreignKeyName: "profiles_id_fkey"
                        columns: ["id"]
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    }
                ]
            }
            sale_items: {
                Row: {
                    id: string
                    price: number
                    product_id: string | null
                    quantity: number
                    sale_id: string
                }
                Insert: {
                    id?: string
                    price: number
                    product_id?: string | null
                    quantity: number
                    sale_id: string
                }
                Update: {
                    id?: string
                    price?: number
                    product_id?: string | null
                    quantity?: number
                    sale_id?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "sale_items_product_id_fkey"
                        columns: ["product_id"]
                        referencedRelation: "products"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "sale_items_sale_id_fkey"
                        columns: ["sale_id"]
                        referencedRelation: "sales"
                        referencedColumns: ["id"]
                    }
                ]
            }
            sales: {
                Row: {
                    cashier_id: string | null
                    created_at: string
                    id: string
                    payment_method: string
                    total_amount: number
                }
                Insert: {
                    cashier_id?: string | null
                    created_at?: string
                    id?: string
                    payment_method: string
                    total_amount: number
                }
                Update: {
                    cashier_id?: string | null
                    created_at?: string
                    id?: string
                    payment_method?: string
                    total_amount?: number
                }
                Relationships: [
                    {
                        foreignKeyName: "sales_cashier_id_fkey"
                        columns: ["cashier_id"]
                        referencedRelation: "profiles"
                        referencedColumns: ["id"]
                    }
                ]
            }
            shift_logs: {
                Row: {
                    cashier_id: string
                    clock_in: string
                    clock_out: string | null
                    created_at: string
                    id: string
                    sales_count: number | null
                    total_collected: number | null
                }
                Insert: {
                    cashier_id: string
                    clock_in?: string
                    clock_out?: string | null
                    created_at?: string
                    id?: string
                    sales_count?: number | null
                    total_collected?: number | null
                }
                Update: {
                    cashier_id?: string
                    clock_in?: string
                    clock_out?: string | null
                    created_at?: string
                    id?: string
                    sales_count?: number | null
                    total_collected?: number | null
                }
                Relationships: [
                    {
                        foreignKeyName: "shift_logs_cashier_id_fkey"
                        columns: ["cashier_id"]
                        referencedRelation: "profiles"
                        referencedColumns: ["id"]
                    }
                ]
            }
        }
        Views: {
            [_ in never]: never
        }
        Functions: {
            adjust_inventory: {
                Args: {
                    p_product_id: string
                    p_change: number
                    p_reason: string
                }
                Returns: undefined
            }
            create_sale: {
                Args: {
                    p_cashier_id: string
                    p_payment_method: string
                    p_items: Json
                }
                Returns: string
            }
            get_user_role: {
                Args: {
                    user_id: string
                }
                Returns: string
            }
        }
        Enums: {
            [_ in never]: never
        }
        CompositeTypes: {
            [_ in never]: never
        }
    }
}