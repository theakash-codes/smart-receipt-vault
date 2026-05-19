import React, { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { DataProvider, useData } from './hooks/useData';
import { Dashboard } from './components/Dashboard';
import { ReceiptList } from './components/ReceiptList';
import { Settings as SettingsPage } from './components/Settings';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { ReceiptUpload } from './components/ReceiptUpload';
import { Profile } from './components/Profile';
import { Button, buttonVariants } from '@/components/ui/button';
import { toast } from 'sonner';
import { calculateWarrantyStatus, cn } from './lib/utils';
import { WarrantyStatus, Receipt } from './types';
import { differenceInDays, format, isSameDay } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { sendWarrantyAlert, sendMonthlySummary } from './services/emailService';
import { getDashboardStats, formatCurrency } from './lib/utils';

import { MoreVertical, Trash2, Edit } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './components/ui/dropdown-menu';
import { ReceiptEditDialog } from './components/ReceiptEditDialog';

const AppContent = () => {
  const { receipts, loading, preferences, user } = useData();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [uploadOptions, setUploadOptions] = useState<{ open: boolean; mode: 'receipt' | 'warranty' }>({
    open: false,
    mode: 'receipt',
  });

  useEffect(() => {
    const handleTabChange = (e: any) => setActiveTab(e.detail);
    const handleUploadOpen = (e: any) => {
      const mode = e.detail?.mode || 'receipt';
      setUploadOptions({ open: true, mode });
    };
    
    window.addEventListener('changeTab', handleTabChange);
    window.addEventListener('openUpload', handleUploadOpen);
    
    return () => {
      window.removeEventListener('changeTab', handleTabChange);
      window.removeEventListener('openUpload', handleUploadOpen);
    };
  }, []);

  useEffect(() => {
    if (!loading && receipts.length > 0) {
      const expiring = receipts.filter(r => {
        const status = calculateWarrantyStatus(r.warrantyExpiryDate);
        return status === WarrantyStatus.EXPIRING;
      });

      if (expiring.length > 0) {
        toast.warning(`${expiring.length} product warranties are expiring soon!`, {
          description: "Check your warranties tab for details.",
          duration: 10000,
        });

        // Email Alert Logic (one per day max per product to avoid spam)
        const recipientEmail = preferences.email || user?.email;
        if (preferences.notifications.email && recipientEmail) {
          expiring.forEach(r => {
            const expiryDate = new Date(r.warrantyExpiryDate);
            const now = new Date();
            const daysLeft = differenceInDays(expiryDate, now);
            
            const lastNotified = localStorage.getItem(`notified_${r.id}`);
            const today = format(now, 'yyyy-MM-dd');

            // Explicitly handle 7-day and 24-hour thresholds
            if ((daysLeft === 7 || daysLeft === 1 || preferences.notifications.thresholds.includes(daysLeft)) && lastNotified !== today) {
              const formattedExpiry = format(expiryDate, 'dd MMM yyyy');
              sendWarrantyAlert(recipientEmail, r.productName, daysLeft, formattedExpiry);
              
              // Track notification to avoid duplicate sends in same day
              localStorage.setItem(`notified_${r.id}`, today);
              
              if (daysLeft === 7) {
                toast.info(`Warranty for ${r.productName} expires in 7 days! Notification sent to ${recipientEmail}`);
              } else if (daysLeft === 1) {
                toast.info(`Sent 24h expiry alert for ${r.productName} to ${recipientEmail}`);
              }
            }
          });
        }
      }

      // Monthly Summary Trigger
      if (preferences.notifications.email && preferences.email && receipts.length > 0) {
        const currentMonth = format(new Date(), 'yyyy-MM');
        const lastSummary = localStorage.getItem('last_monthly_summary');
        
        if (lastSummary !== currentMonth) {
          const stats = getDashboardStats(receipts);
          sendMonthlySummary(preferences.email, formatCurrency(stats.totalSpent, preferences.currency), stats.receiptCount);
          localStorage.setItem('last_monthly_summary', currentMonth);
        }
      }
    }
  }, [loading, receipts.length, preferences.notifications.email, preferences.email]);

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center gap-4 bg-[#f5f5f5] dark:bg-[#0a0a0a]">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium animate-pulse">Initializing Secure Vault...</p>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'receipts': return <ReceiptList />;
      case 'settings': return <SettingsPage />;
      case 'profile': return <Profile />;
      case 'warranties': return <WarrantyList />;
      default: return <Dashboard />;
    }
  };

  return (
    <Layout>
      {renderContent()}
      
      <Dialog open={uploadOptions.open} onOpenChange={(open) => setUploadOptions(prev => ({ ...prev, open }))}>
        <DialogContent className="sm:max-w-[600px] border-[#e5e5e5] dark:border-[#1a1a1a]">
          <DialogHeader>
            <DialogTitle>{uploadOptions.mode === 'warranty' ? 'Scan Warranty Card' : 'Add New Receipt'}</DialogTitle>
          </DialogHeader>
          <ReceiptUpload 
            onClose={() => setUploadOptions(prev => ({ ...prev, open: false }))} 
            initialScanMode={uploadOptions.mode}
          />
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

const WarrantyList = () => {
  const { receipts, deleteReceipt } = useData();
  const [editingReceipt, setEditingReceipt] = useState<Receipt | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const sorted = [...receipts].sort((a, b) => 
    new Date(a.warrantyExpiryDate).getTime() - new Date(b.warrantyExpiryDate).getTime()
  );

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold tracking-tight">Warranty Monitoring</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sorted.map(r => {
          const status = calculateWarrantyStatus(r.warrantyExpiryDate);
          const daysLeft = differenceInDays(new Date(r.warrantyExpiryDate), new Date());
          
          return (
            <div key={r.id} className="p-5 border rounded-xl bg-white dark:bg-black border-[#e5e5e5] dark:border-[#1a1a1a]">
              <div className="flex justify-between items-start mb-4">
                 <div className="flex-1">
                    <h4 className="font-bold">{r.productName}</h4>
                    <p className="text-xs text-muted-foreground">{r.merchantName}</p>
                 </div>
                 <div className="flex items-center gap-2">
                    <Badge variant={status === WarrantyStatus.ACTIVE ? 'outline' : 'destructive'}>
                      {status.toUpperCase()}
                    </Badge>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={(props) => (
                          <button 
                            {...props}
                            className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), "h-8 w-8")}
                          >
                            <MoreVertical className="h-4 w-4" />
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
                 </div>
              </div>
              <div className="space-y-2">
                 <div className="flex justify-between text-xs">
                    <span>Target Expiry</span>
                    <span className="font-mono">{format(new Date(r.warrantyExpiryDate), 'dd MMM yyyy')}</span>
                 </div>
                 <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                    <div 
                      className={cn(
                        "h-full transition-all duration-1000",
                        daysLeft < 0 ? "bg-red-500 w-full" : 
                        daysLeft < 30 ? "bg-orange-500 w-[90%]" : "bg-green-500 w-[40%]"
                      )} 
                    />
                 </div>
                 <p className="text-[10px] text-muted-foreground italic">
                   {daysLeft < 0 ? 'Exceeded warranty period' : `${daysLeft} days remaining`}
                 </p>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={!!editingReceipt} onOpenChange={(open) => !open && setEditingReceipt(null)}>
        <DialogContent className="sm:max-w-[600px] border-[#e5e5e5] dark:border-[#1a1a1a]">
          <DialogHeader>
            <DialogTitle>Edit Warranty Details</DialogTitle>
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

export default function App() {
  return (
    <DataProvider>
      <AppContent />
    </DataProvider>
  );
}
