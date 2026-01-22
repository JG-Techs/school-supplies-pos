-- =============================================
-- School Supplies POS - Row Level Security Policies
-- =============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_logs ENABLE ROW LEVEL SECURITY;

-- =============================================
-- PROFILES POLICIES
-- =============================================

-- Users can read their own profile
CREATE POLICY "Users can read own profile"
ON profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

-- Admin can read all profiles
CREATE POLICY "Admin can read all profiles"
ON profiles FOR SELECT
TO authenticated
USING (get_user_role(auth.uid()) = 'admin');

-- Admin can insert profiles
CREATE POLICY "Admin can insert profiles"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (get_user_role(auth.uid()) = 'admin');

-- Admin can update profiles
CREATE POLICY "Admin can update profiles"
ON profiles FOR UPDATE
TO authenticated
USING (get_user_role(auth.uid()) = 'admin');

-- =============================================
-- CATEGORIES POLICIES
-- =============================================

-- All authenticated users can read categories
CREATE POLICY "Authenticated users can read categories"
ON categories FOR SELECT
TO authenticated
USING (true);

-- Only admin can insert categories
CREATE POLICY "Admin can insert categories"
ON categories FOR INSERT
TO authenticated
WITH CHECK (get_user_role(auth.uid()) = 'admin');

-- Only admin can update categories
CREATE POLICY "Admin can update categories"
ON categories FOR UPDATE
TO authenticated
USING (get_user_role(auth.uid()) = 'admin');

-- Only admin can delete categories
CREATE POLICY "Admin can delete categories"
ON categories FOR DELETE
TO authenticated
USING (get_user_role(auth.uid()) = 'admin');

-- =============================================
-- PRODUCTS POLICIES
-- =============================================

-- All authenticated users can read products
CREATE POLICY "Authenticated users can read products"
ON products FOR SELECT
TO authenticated
USING (true);

-- Only admin can insert products
CREATE POLICY "Admin can insert products"
ON products FOR INSERT
TO authenticated
WITH CHECK (get_user_role(auth.uid()) = 'admin');

-- Only admin can update products
CREATE POLICY "Admin can update products"
ON products FOR UPDATE
TO authenticated
USING (get_user_role(auth.uid()) = 'admin');

-- Only admin can delete products
CREATE POLICY "Admin can delete products"
ON products FOR DELETE
TO authenticated
USING (get_user_role(auth.uid()) = 'admin');

-- =============================================
-- SALES POLICIES
-- =============================================

-- Admin can read all sales
CREATE POLICY "Admin can read all sales"
ON sales FOR SELECT
TO authenticated
USING (get_user_role(auth.uid()) = 'admin');

-- Cashier can read own sales
CREATE POLICY "Cashier can read own sales"
ON sales FOR SELECT
TO authenticated
USING (cashier_id = auth.uid());

-- Authenticated users can insert sales (cashier or admin)
CREATE POLICY "Authenticated users can insert sales"
ON sales FOR INSERT
TO authenticated
WITH CHECK (true);

-- =============================================
-- SALE ITEMS POLICIES
-- =============================================

-- Admin can read all sale items
CREATE POLICY "Admin can read all sale items"
ON sale_items FOR SELECT
TO authenticated
USING (
    get_user_role(auth.uid()) = 'admin' OR
    EXISTS (
        SELECT 1 FROM sales 
        WHERE sales.id = sale_items.sale_id 
        AND sales.cashier_id = auth.uid()
    )
);

-- Authenticated users can insert sale items
CREATE POLICY "Authenticated users can insert sale items"
ON sale_items FOR INSERT
TO authenticated
WITH CHECK (true);

-- =============================================
-- INVENTORY LOGS POLICIES
-- =============================================

-- Only admin can read inventory logs
CREATE POLICY "Admin can read inventory logs"
ON inventory_logs FOR SELECT
TO authenticated
USING (get_user_role(auth.uid()) = 'admin');

-- System can insert inventory logs (via functions)
CREATE POLICY "System can insert inventory logs"
ON inventory_logs FOR INSERT
TO authenticated
WITH CHECK (true);
