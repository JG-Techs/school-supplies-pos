import { getProducts, getLastRestockDates } from '@/app/actions/products';
import InventoryClient from './inventory-client';

export default async function InventoryPage() {
    const products = await getProducts();
    const restockDates = await getLastRestockDates();
    return <InventoryClient initialProducts={products || []} restockDates={restockDates} />;
}
