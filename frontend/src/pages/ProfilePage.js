import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ProfilePage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    full_name: '',
    bio: '',
    skills: [],
    hourly_rate: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setProfile({
        full_name: user.full_name || '',
        bio: user.bio || '',
        skills: user.skills || [],
        hourly_rate: user.hourly_rate || ''
      });
    }
  }, [user]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.put(`${API}/users/me`, profile);
      toast.success('Profile updated successfully!');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            data-testid="back-btn"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-6 py-8">
        <div className="bg-white border border-slate-200 rounded-lg p-8 shadow-sm">
          <h1 className="text-3xl font-bold text-slate-900 mb-6">My Profile</h1>
          
          <div className="mb-6">
            <p className="text-sm text-slate-600">Email</p>
            <p className="text-lg text-slate-900">{user?.email}</p>
          </div>

          <div className="mb-6">
            <p className="text-sm text-slate-600">Role</p>
            <span className="inline-block mt-1 px-3 py-1 bg-teal-100 text-teal-700 rounded-full text-sm font-medium">
              {user?.role}
            </span>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-6" data-testid="profile-form">
            <div>
              <Label htmlFor="full_name">Full Name</Label>
              <Input
                id="full_name"
                value={profile.full_name}
                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                className="mt-1"
                data-testid="profile-name-input"
              />
            </div>

            <div>
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                value={profile.bio}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                rows={4}
                className="mt-1"
                placeholder="Tell us about yourself..."
                data-testid="profile-bio-input"
              />
            </div>

            {user?.role === 'freelancer' && (
              <div>
                <Label htmlFor="hourly_rate">Hourly Rate (INR)</Label>
                <Input
                  id="hourly_rate"
                  type="number"
                  value={profile.hourly_rate}
                  onChange={(e) => setProfile({ ...profile, hourly_rate: e.target.value })}
                  className="mt-1"
                  data-testid="profile-rate-input"
                />
              </div>
            )}

            <Button
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800"
              disabled={loading}
              data-testid="save-profile-btn"
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;