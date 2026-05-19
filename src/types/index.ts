export enum WarrantyStatus {
  ACTIVE = 'active',
  EXPIRING = 'expiring',
  EXPIRED = 'expired',
}

export type Category = 'Electronics' | 'Appliances' | 'Furniture' | 'Clothing' | 'Groceries' | 'Automotive' | 'Others';

export interface Receipt {
  id: string;
  userId: string;
  productName: string;
  merchantName: string;
  purchaseDate: Date | string;
  price: number;
  currency: string;
  category: Category;
  warrantyPeriodMonths: number;
  warrantyExpiryDate: Date | string;
  receiptImageUrl?: string;
  notes?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  currency: string; // e.g. 'INR'
  notifications: {
    email: boolean;
    browser: boolean;
    thresholds: number[]; // days before expiry, e.g. [90, 30, 7, 1]
  };
  email?: string;
}

export interface UserProfile {
  userId: string;
  fullName: string;
  age?: number;
  phoneNumber?: string;
  bio?: string;
  updatedAt: Date | string;
}

export interface DashboardStats {
  totalSpent: number;
  receiptCount: number;
  activeWarranties: number;
  expiringSoon: number;
  categoryDistribution: Record<Category, number>;
  monthlySpending: { month: string; amount: number }[];
}
