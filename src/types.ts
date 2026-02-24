export interface Product {
  id: number;
  name: string;
  brand: string;
  category: string;
  price: number;
  stock: number;
  size: string;
  color: string;
  image_url: string;
}

export interface Sale {
  id: number;
  product_id: number;
  product_name?: string;
  quantity: number;
  total_price: number;
  sale_date: string;
}

export interface Stats {
  revenue: number;
  productCount: number;
  lowStockCount: number;
}
