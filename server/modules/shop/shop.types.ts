export type ShopProductRaw = {
  id: number;
  group_id: number | null;
  category_id: number | null;
  commands: string[] | null;
  name: string;
  price: number;
  old_price: number | null;
  description: string | null;
  image: string | null;
  is_hidden: boolean;
};

export type SaleTarget = { id: number };
export type Sale = {
  id: number;
  name: string;
  sale: number;
  products: SaleTarget[];
};
export type Coupon = {
  code: string;
  sale: number;
  products: SaleTarget[];
};

export type PublicProduct = {
  cosmetics: string[];
  category_id: number | null;
  category_name: string | null;
  id: number;
  group_id: number | null;
  name: string;
  price: number;
  old_price?: number;
  discount?: number;
  promotion?: string;
  description: string;
  image: string | null;
};

export type CartLineInput = {
  product_id: number;
  expected_price: number;
};

export type CartInput = {
  items?: CartLineInput[];
  product_id?: number;
  expected_price?: number;
  promocode?: string;
};

export type OrderInput = CartInput & {
  username: string;
  email: string;
  expected_total?: number;
};

export type PromoResult = {
  total: number;
  savings: number;
  percent: number;
  count: number;
  combined: boolean;
};
