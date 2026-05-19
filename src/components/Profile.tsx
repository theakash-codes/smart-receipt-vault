import React, { useState, useEffect } from 'react';
import { useData } from '../hooks/useData';
import { User, Phone, Calendar, Info, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { motion } from 'motion/react';

export const Profile: React.FC = () => {
  const { user, profile, updateProfile } = useData();
  const [formData, setFormData] = useState({
    fullName: '',
    age: '',
    phoneNumber: '',
    bio: '',
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setFormData({
        fullName: profile.fullName || user?.displayName || '',
        age: profile.age?.toString() || '',
        phoneNumber: profile.phoneNumber || '',
        bio: profile.bio || '',
      });
    } else if (user) {
      setFormData(prev => ({
        ...prev,
        fullName: user.displayName || '',
      }));
    }
  }, [profile, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSaving(true);
    try {
      await updateProfile({
        fullName: formData.fullName,
        age: parseInt(formData.age) || undefined,
        phoneNumber: formData.phoneNumber,
        bio: formData.bio,
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-12rem)]">
        <User className="w-16 h-16 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold">Sign in to view your profile</h2>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto py-8"
    >
      <div className="bg-white dark:bg-black border border-[#e5e5e5] dark:border-[#1a1a1a] rounded-xl overflow-hidden">
        <div className="p-8 border-b border-[#e5e5e5] dark:border-[#1a1a1a]">
          <h1 className="text-2xl font-bold">Personal Details</h1>
          <p className="text-muted-foreground mt-1">Manage your personal information and preferences.</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="fullName">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  id="fullName"
                  placeholder="Your Name"
                  className="pl-9"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="age">Age</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="age"
                    type="number"
                    placeholder="25"
                    className="pl-9"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="phoneNumber"
                    placeholder="+91 9876543210"
                    className="pl-9"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="bio">Bio</Label>
              <div className="relative">
                <Info className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Textarea
                  id="bio"
                  placeholder="Tell us about yourself..."
                  className="pl-9 min-h-[100px]"
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-[#e5e5e5] dark:border-[#1a1a1a]">
            <Button type="submit" disabled={isSaving} className="gap-2">
              <Save className="w-4 h-4" />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </motion.div>
  );
};
