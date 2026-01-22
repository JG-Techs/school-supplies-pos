import { getProducts } from '@/app/actions/products';
import InventoryClient from './inventory-client';

export default async function InventoryPage() {
    const products = await getProducts();
    return <InventoryClient initialProducts={products || []} />;
}
