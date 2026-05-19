import React, { useState, useEffect } from 'react';
import { useData } from '../hooks/useData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Receipt } from '../types';
import { toast } from 'sonner';
import { format, addMonths } from 'date-fns';

interface EditProps {
  receipt: Receipt;
  onClose: () => void;
}

export const ReceiptEditDialog: React.FC<EditProps> = ({ receipt, onClose }) => {
  const { updateReceipt } = useData();
  const [formData, setFormData] = useState<any>({
    productName: receipt.productName,
    merchantName: receipt.merchantName,
    purchaseDate: format(new Date(receipt.purchaseDate), 'yyyy-MM-dd'),
    price: receipt.price.toString(),
    currency: receipt.currency,
    category: receipt.category,
    warrantyPeriodMonths: receipt.warrantyPeriodMonths?.toString() || '12',
    warrantyExpiryDate: format(new Date(receipt.warrantyExpiryDate), 'yyyy-MM-dd'),
    notes: receipt.notes || ''
  });

  useEffect(() => {
    if (formData.purchaseDate && formData.warrantyPeriodMonths) {
      try {
        const date = new Date(formData.purchaseDate);
        const months = parseInt(formData.warrantyPeriodMonths);
        if (!isNaN(date.getTime()) && !isNaN(months)) {
          const expiry = addMonths(date, months);
          setFormData((prev: any) => ({
            ...prev,
            warrantyExpiryDate: format(expiry, 'yyyy-MM-dd')
          }));
        }
      } catch (e) {}
    }
  }, [formData.purchaseDate, formData.warrantyPeriodMonths]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateReceipt(receipt.id, {
        ...formData,
        price: parseFloat(formData.price),
        purchaseDate: new Date(formData.purchaseDate),
        warrantyExpiryDate: new Date(formData.warrantyExpiryDate),
        warrantyPeriodMonths: parseInt(formData.warrantyPeriodMonths)
      });
      toast.success("Receipt updated successfully!");
      onClose();
    } catch (error) {
      toast.error("Failed to update receipt");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 py-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Product Name*</Label>
          <Input 
            value={formData.productName} 
            onChange={e => setFormData({ ...formData, productName: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>Merchant*</Label>
          <Input 
            value={formData.merchantName} 
            onChange={e => setFormData({ ...formData, merchantName: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Price*</Label>
          <Input 
            type="number" 
            value={formData.price} 
            onChange={e => setFormData({ ...formData, price: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>Warranty Expiry</Label>
          <Input 
            type="date" 
            value={formData.warrantyExpiryDate} 
            onChange={e => setFormData({ ...formData, warrantyExpiryDate: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Category</Label>
        <Select 
          value={formData.category} 
          onValueChange={v => setFormData({ ...formData, category: v })}
        >
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent translate="no">
            {['Electronics', 'Appliances', 'Furniture', 'Clothing', 'Groceries', 'Automotive', 'Others'].map(c => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Purchase Date</Label>
          <Input 
            type="date" 
            value={formData.purchaseDate} 
            onChange={e => setFormData({ ...formData, purchaseDate: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>Warranty (Months)</Label>
          <Input 
            type="number" 
            value={formData.warrantyPeriodMonths} 
            onChange={e => setFormData({ ...formData, warrantyPeriodMonths: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Notes</Label>
        <Input 
          value={formData.notes} 
          onChange={e => setFormData({ ...formData, notes: e.target.value })}
        />
      </div>

      <div className="pt-4 flex gap-3">
        <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
        <Button type="submit" className="flex-1">Save Changes</Button>
      </div>
    </form>
  );
};
