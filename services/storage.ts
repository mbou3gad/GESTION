
import { User, Product, Sale, CaisseSession } from '../types';

const KEYS = {
  USERS: 'jason_erp_users',
  STOCK: 'jason_erp_stock',
  SALES: 'jason_erp_sales',
  OPENINGS: 'jason_erp_openings',
  CURRENT_USER: 'jason_erp_current_user'
};

const DEFAULT_USERS: User[] = [
  { id: 'u1', user: 'admin', pass: '1234', role: 'admin' },
  { id: 'u2', user: 'vendeur', pass: 'vendeur', role: 'user' }
];

export const Storage = {
  getUsers: (): User[] => JSON.parse(localStorage.getItem(KEYS.USERS) || JSON.stringify(DEFAULT_USERS)),
  setUsers: (users: User[]) => localStorage.setItem(KEYS.USERS, JSON.stringify(users)),

  getStock: (): Product[] => JSON.parse(localStorage.getItem(KEYS.STOCK) || '[]'),
  setStock: (stock: Product[]) => localStorage.setItem(KEYS.STOCK, JSON.stringify(stock)),

  getSales: (): Sale[] => JSON.parse(localStorage.getItem(KEYS.SALES) || '[]'),
  setSales: (sales: Sale[]) => localStorage.setItem(KEYS.SALES, JSON.stringify(sales)),

  getOpenings: (): CaisseSession[] => JSON.parse(localStorage.getItem(KEYS.OPENINGS) || '[]'),
  setOpenings: (openings: CaisseSession[]) => localStorage.setItem(KEYS.OPENINGS, JSON.stringify(openings)),

  getCurrentUser: (): { user: string; role: any } | null => {
    const data = localStorage.getItem(KEYS.CURRENT_USER);
    return data ? JSON.parse(data) : null;
  },
  setCurrentUser: (user: { user: string; role: any } | null) => {
    if (user) localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
    else localStorage.removeItem(KEYS.CURRENT_USER);
  }
};
