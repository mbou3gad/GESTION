
export type Role = 'admin' | 'user';

export interface User {
  id: string;
  user: string;
  pass: string;
  role: Role;
}

export interface Product {
  id: string;
  name: string;
  model: string;
  quality: string;
  price: number;
  qty: number;
}

export interface Sale {
  id: string;
  product: string;
  model: string;
  quality: string;
  qty: number;
  price: number;
  date: string;
}

export interface CaisseSession {
  user: string;
  date: string;
  openTime: string;
  closed: boolean;
  closeTime: string | null;
  total: number;
}

export type Page = 'vente' | 'stock' | 'stats' | 'users';
