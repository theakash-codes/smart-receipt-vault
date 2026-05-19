import { addMonths, differenceInDays, isAfter, isBefore, startOfMonth, format } from 'date-fns';
import { Category, DashboardStats, Receipt, WarrantyStatus } from '../types';
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const calculateWarrantyStatus = (expiryDate: Date | string): WarrantyStatus => {
  const date = new Date(expiryDate);
  const now = new Date();
  
  if (isBefore(date, now)) return WarrantyStatus.EXPIRED;
  
  const daysDiff = differenceInDays(date, now);
  if (daysDiff <= 30) return WarrantyStatus.EXPIRING;
  
  return WarrantyStatus.ACTIVE;
};

export const getDashboardStats = (receipts: Receipt[]): DashboardStats => {
  const activeWarranties = receipts.filter(r => calculateWarrantyStatus(r.warrantyExpiryDate) === WarrantyStatus.ACTIVE).length;
  const expiringSoon = receipts.filter(r => calculateWarrantyStatus(r.warrantyExpiryDate) === WarrantyStatus.EXPIRING).length;
  
  const totalSpent = receipts.reduce((sum, r) => sum + r.price, 0);
  
  const categoryDistribution: Record<Category, number> = {
    Electronics: 0, Appliances: 0, Furniture: 0, Clothing: 0, Groceries: 0, Automotive: 0, Others: 0
  };
  
  receipts.forEach(r => {
    categoryDistribution[r.category] = (categoryDistribution[r.category] || 0) + r.price;
  });

  // Last 6 months spending
  const monthlyMap = new Map<string, number>();
  const last6Months = Array.from({ length: 6 }).map((_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return format(d, 'MMM yyyy');
  }).reverse();

  last6Months.forEach(m => monthlyMap.set(m, 0));

  receipts.forEach(r => {
    const month = format(new Date(r.purchaseDate), 'MMM yyyy');
    if (monthlyMap.has(month)) {
      monthlyMap.set(month, monthlyMap.get(month)! + r.price);
    }
  });

  const monthlySpending = Array.from(monthlyMap.entries()).map(([month, amount]) => ({ month, amount }));

  return {
    totalSpent,
    receiptCount: receipts.length,
    activeWarranties,
    expiringSoon,
    categoryDistribution,
    monthlySpending
  };
};

export const formatCurrency = (amount: number, _currency: string = 'INR') => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(amount);
};

export const exportToCSV = (receipts: Receipt[]) => {
  const headers = ['Product Name', 'Merchant', 'Date', 'Price', 'Currency', 'Category', 'Warranty Expiry', 'Notes'];
  const rows = receipts.map(r => [
    r.productName,
    r.merchantName,
    format(new Date(r.purchaseDate), 'yyyy-MM-dd'),
    r.price,
    r.currency,
    r.category,
    format(new Date(r.warrantyExpiryDate), 'yyyy-MM-dd'),
    r.notes || ''
  ]);

  const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", `receipts_export_${format(new Date(), 'yyyy-MM-dd')}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
