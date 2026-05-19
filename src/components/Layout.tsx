import React from 'react';
import { SidebarNav } from './SidebarNav';
import { Toaster } from '@/components/ui/sonner';
import { useData } from '../hooks/useData';
import { LogIn, User as UserIcon } from 'lucide-react';
import { signInWithGoogle, auth } from '../lib/firebase';
import { Button, buttonVariants } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ThemeToggle } from './ThemeToggle';
import { cn } from '@/lib/utils';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useData();
  const [isLoggingIn, setIsLoggingIn] = React.useState(false);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      // Error handled in signInWithGoogle toast
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#f5f5f5] dark:bg-[#0a0a0a] text-[#1a1a1a] dark:text-[#f5f5f5] transition-colors duration-300">
      <SidebarNav />
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b border-[#e5e5e5] dark:border-[#1a1a1a] bg-white/80 dark:bg-black/80 backdrop-blur-md flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold tracking-tight">Smart Receipt Vault</h1>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={(props) => (
                    <button 
                      {...props} 
                      className={cn(buttonVariants({ variant: 'ghost' }), "relative h-10 w-10 rounded-full")}
                    >
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={user.photoURL || ''} alt={user.displayName || ''} />
                        <AvatarFallback>{user.displayName?.charAt(0) || 'U'}</AvatarFallback>
                      </Avatar>
                    </button>
                  )}
                />
                <DropdownMenuContent translate="no" align="end">
                  <DropdownMenuItem onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'profile' }))}>
                    Manage Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => auth.signOut()}>
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button 
                onClick={handleLogin} 
                disabled={isLoggingIn}
                className="bg-primary text-primary-foreground"
              >
                <LogIn className="mr-2 h-4 w-4" />
                {isLoggingIn ? "Logging in..." : "Login for Sync"}
              </Button>
            )}
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </div>
      </main>
      <Toaster />
    </div>
  );
};
