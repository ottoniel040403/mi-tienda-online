export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD: string;
  ADMIN_SESSION_SECRET: string;
}

type MovementType =
  | "entry" | "exit" | "sale" | "return"
  | "damaged" | "expired" | "adjustment";

type OrderStatus =
  | "new" | "pending" | "preparing" | "ready"
  | "assigned" | "on_the_way" | "delivered"
  | "not_delivered" | "cancelled";

interface AdminSession {
  email: string;
  exp: number;
}

interface ProductRow {
  id: number;
  name: string;
  description: string | null;
  price_cents: number;
  cost_cents: number | null;
  category_id: number | null;
  stock: number;
  minimum_stock: number;
  image_url: string | null;
  featured: number;
  active: number;
  category?: string | null;
}

interface ProductInput {
  name: string;
  description: string | null;
  priceCents: number;
