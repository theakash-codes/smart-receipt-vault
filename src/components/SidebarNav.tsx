import React from 'react';
import { Home, IndianRupee, Bell, Settings, Plus, User } from 'lucide-react';
import { cn } from '../lib/utils';
import { Button } from '@/components/ui/button';

const navItems = [
  { icon: Home, label: 'Dashboard', id: 'dashboard' },
  { icon: IndianRupee, label: 'Receipts', id: 'receipts' },
  { icon: Bell, label: 'Warranties', id: 'warranties' },
  { icon: User, label: 'Profile', id: 'profile' },
  { icon: Settings, label: 'Settings', id: 'settings' },
];

export const SidebarNav: React.FC = () => {
  const [activeTab, setActiveTab] = React.useState('dashboard');

  return (
    <aside className="w-64 border-r border-[#e5e5e5] dark:border-[#1a1a1a] bg-white dark:bg-black hidden md:flex flex-col">
      <div className="p-6">
        <div className="flex items-center gap-2 mb-8">
           <div className="w-8 h-8 bg-black dark:bg-white rounded-lg flex items-center justify-center">
              <IndianRupee className="text-white dark:text-black w-5 h-5" />
           </div>
           <span className="font-bold text-lg">SRV.</span>
        </div>
        
        <nav className="space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                window.dispatchEvent(new CustomEvent('changeTab', { detail: item.id }));
              }}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-all",
                activeTab === item.id 
                  ? "bg-[#f5f5f5] dark:bg-[#1a1a1a] text-black dark:text-white" 
                  : "text-muted-foreground hover:bg-[#f5f5f5] dark:hover:bg-[#1a1a1a] hover:text-black dark:hover:text-white"
              )}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </button>
          ))}
        </nav>
      </div>
      
      <div className="mt-auto p-4 border-t border-[#e5e5e5] dark:border-[#1a1a1a]">
        <Button 
          className="w-full justify-start gap-2 h-10"
          onClick={() => window.dispatchEvent(new CustomEvent('openUpload'))}
        >
          <Plus className="w-4 h-4" />
          Add Receipt
        </Button>
      </div>
    </aside>
  );
};
