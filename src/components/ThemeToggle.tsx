import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useData } from '../hooks/useData';

export const ThemeToggle: React.FC = () => {
  const { preferences, updatePreferences } = useData();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => updatePreferences({ theme: preferences.theme === 'light' ? 'dark' : 'light' })}
      className="rounded-full"
    >
      {preferences.theme === 'light' ? (
        <Moon className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all " />
      ) : (
        <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all" />
      )}
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
};
