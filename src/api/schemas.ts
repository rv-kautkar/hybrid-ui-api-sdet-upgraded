import { z } from 'zod';

export const UserSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
});

export const ProductSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  priceInr: z.number().int().positive(),
  stock: z.number().int().nonnegative(),
});

export const ProductListSchema = z.object({
  items: z.array(ProductSchema),
  total: z.number().int().nonnegative(),
});

export const OrderSchema = z.object({
  id: z.string().startsWith('ord_'),
  userId: z.string().min(1),
  productId: z.string().min(1),
  productName: z.string().min(1),
  quantity: z.number().int().min(1).max(10),
  totalInr: z.number().int().positive(),
  status: z.enum(['CONFIRMED', 'CANCELLED']),
  createdAt: z.string().datetime(),
});

export const OrderListSchema = z.object({
  items: z.array(OrderSchema),
  total: z.number().int().nonnegative(),
});

export type Product = z.infer<typeof ProductSchema>;
export type Order = z.infer<typeof OrderSchema>;
