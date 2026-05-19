import React, { useState } from 'react';
import { useData } from '../hooks/useData';
import { formatCurrency, calculateWarrantyStatus, exportToCSV, cn } from '../lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { Search, Filter, MoreHorizontal, Trash2, Edit, Download } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { buttonVariants } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { ReceiptEditDialog } from './ReceiptEditDialog';
import { WarrantyStatus, Receipt } from '../types';

export const ReceiptList: React.FC = () => {
  const { receipts, deleteReceipt } = useData();
  const [search, setSearch] = useState('');
  const [editingReceipt, setEditingReceipt] = useState<Receipt | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = receipts.filter(r => 
    r.productName.toLowerCase().includes(search.toLowerCase()) ||
    r.merchantName.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime());

  const getStatusBadge = (expiry: Date | string) => {
    const status = calculateWarrantyStatus(expiry);
    switch (status) {
      case WarrantyStatus.ACTIVE:
        return <Badge variant="outline" className="text-green-500 border-green-500/20 bg-green-500/10">Active</Badge>;
      case WarrantyStatus.EXPIRING:
        return <Badge variant="outline" className="text-orange-500 border-orange-500/20 bg-orange-500/10">Expiring</Badge>;
      case WarrantyStatus.EXPIRED:
        return <Badge variant="outline" className="text-red-500 border-red-500/20 bg-red-500/10">Expired</Badge>;
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="flex flex-col md:flex-row gap-4 justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search receipts or merchants..." 
            className="pl-10"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
           <Button variant="outline" onClick={() => exportToCSV(filtered)}>
              <Download className="w-4 h-4 mr-2" />
              Export
           </Button>
           <Button variant="outline" size="icon"><Filter className="w-4 h-4" /></Button>
        </div>
      </div>

      <div className="border rounded-xl bg-white dark:bg-black overflow-hidden border-[#e5e5e5] dark:border-[#1a1a1a]">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent border-b border-[#e5e5e5] dark:border-[#1a1a1a]">
              <TableHead className="font-semibold">Product</TableHead>
              <TableHead className="font-semibold">Merchant</TableHead>
              <TableHead className="font-semibold">Date</TableHead>
              <TableHead className="font-semibold">Price</TableHead>
              <TableHead className="font-semibold">Warranty</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length > 0 ? (
              filtered.map((r) => (
                <TableRow key={r.id} className="group border-b border-[#e5e5e5] dark:border-[#1a1a1a] last:border-0">
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                       <span>{r.productName}</span>
                       <span className="text-[10px] uppercase tracking-wider opacity-50">{r.category}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{r.merchantName}</TableCell>
                  <TableCell className="text-muted-foreground">{format(new Date(r.purchaseDate), 'dd MMM yyyy')}</TableCell>
                  <TableCell className="font-mono">{formatCurrency(r.price, r.currency)}</TableCell>
                  <TableCell>{getStatusBadge(r.warrantyExpiryDate)}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={(props) => (
                          <button 
                            {...props}
                            className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), "h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity")}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        )}
                      />
                      <DropdownMenuContent align="end" translate="no">
                        <DropdownMenuItem onClick={() => setEditingReceipt(r)}>
                          <Edit className="mr-2 h-4 w-4" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setDeletingId(r.id)} className="text-destructive">
                          <Trash2 className="mr-2 h-4 w-4" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                   No receipts found. Try uploading one!
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Dialog open={!!editingReceipt} onOpenChange={(open) => !open && setEditingReceipt(null)}>
        <DialogContent className="sm:max-w-[600px] border-[#e5e5e5] dark:border-[#1a1a1a]">
          <DialogHeader>
            <DialogTitle>Edit Receipt Details</DialogTitle>
          </DialogHeader>
          {editingReceipt && (
            <ReceiptEditDialog 
              receipt={editingReceipt} 
              onClose={() => setEditingReceipt(null)} 
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
        <DialogContent className="border-[#e5e5e5] dark:border-[#1a1a1a]">
          <DialogHeader>
            <DialogTitle>Are you absolutely sure?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. This will permanently delete the receipt and its warranty information.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeletingId(null)}>Cancel</Button>
            <Button 
              variant="destructive"
              onClick={() => {
                if (deletingId) deleteReceipt(deletingId);
                setDeletingId(null);
              }}
            >
              Delete Permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
