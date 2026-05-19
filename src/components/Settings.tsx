import React, { useState, useEffect } from 'react';
import { useData } from '../hooks/useData';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

export const Settings: React.FC = () => {
  const { preferences, updatePreferences, user } = useData();
  const [email, setEmail] = useState(preferences.email || '');

  useEffect(() => {
    if (user?.email && !email) setEmail(user.email);
  }, [user]);

  const handleSave = () => {
    updatePreferences({ email });
    toast.success("Preferences updated.");
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card className="border-[#e5e5e5] dark:border-[#1a1a1a]">
        <CardHeader>
          <CardTitle>Display & Currency</CardTitle>
          <CardDescription>Customize your viewing experience</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Base Currency</Label>
              <p className="text-sm text-muted-foreground">Default currency for new receipts</p>
            </div>
            <Select 
              value="INR"
              disabled
            >
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent translate="no">
                <SelectItem value="INR">INR (₹)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="border-[#e5e5e5] dark:border-[#1a1a1a]">
        <CardHeader>
          <CardTitle>Security & Sync</CardTitle>
          <CardDescription>Managed your cloud backup settings</CardDescription>
        </CardHeader>
        <CardContent>
           {user ? (
             <div className="flex items-center gap-4 p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-sm font-medium">Cloud sync is active for {user.email}</span>
             </div>
           ) : (
             <div className="flex items-center gap-4 p-4 rounded-lg bg-orange-500/10 border border-orange-500/20">
                <div className="w-2 h-2 rounded-full bg-orange-500" />
                <span className="text-sm font-medium">Data is currently only stored locally. Login to backup.</span>
             </div>
           )}
        </CardContent>
      </Card>

       <Card className="border-[#e5e5e5] dark:border-[#1a1a1a]">
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
          <CardDescription>Warranty expiry and digest alerts</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Email Alerts</Label>
              <p className="text-sm text-muted-foreground">Receive notifications via email</p>
            </div>
            <Switch 
              checked={preferences.notifications.email} 
              onCheckedChange={v => updatePreferences({ 
                notifications: { ...preferences.notifications, email: v } 
              })} 
            />
          </div>
          
          {preferences.notifications.email && (
            <div className="space-y-2 pt-2 border-t">
              <Label>Notification Email</Label>
              <div className="flex gap-2">
                <Input 
                  value={email} 
                  onChange={e => setEmail(e.target.value)} 
                  placeholder="name@example.com" 
                />
                <Button onClick={handleSave}>Save</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
