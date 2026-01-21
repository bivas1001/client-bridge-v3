import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LogOut, User, Users, Briefcase, DollarSign, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    fetchUsers();
    fetchDisputes();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/admin/stats`);
      setStats(response.data);
    } catch (error) {
      toast.error('Failed to load stats');
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/admin/users`);
      setUsers(response.data);
    } catch (error) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const fetchDisputes = async () => {
    try {
      const response = await axios.get(`${API}/disputes`);
      setDisputes(response.data);
    } catch (error) {
      toast.error('Failed to load disputes');
    }
  };

  const handleToggleUserStatus = async (userId) => {
    try {
      await axios.post(`${API}/admin/users/${userId}/toggle-status`);
      toast.success('User status updated');
      fetchUsers();
    } catch (error) {
      toast.error('Failed to update user status');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900" data-testid="dashboard-logo">Client Bridge Admin</h1>
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={handleLogout}
              data-testid="nav-logout-btn"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Admin Dashboard</h2>
          <p className="text-slate-600">Manage platform users, projects, and disputes</p>
        </div>

        {stats && (
          <div className="grid md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="stat-users">
              <div className="flex items-center gap-3 mb-2">
                <Users className="h-8 w-8 text-teal-500" />
                <div>
                  <p className="text-sm text-slate-600">Total Users</p>
                  <p className="text-2xl font-bold text-slate-900">{stats.total_users}</p>
                </div>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="stat-projects">
              <div className="flex items-center gap-3 mb-2">
                <Briefcase className="h-8 w-8 text-blue-500" />
                <div>
                  <p className="text-sm text-slate-600">Total Projects</p>
                  <p className="text-2xl font-bold text-slate-900">{stats.total_projects}</p>
                </div>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="stat-milestones">
              <div className="flex items-center gap-3 mb-2">
                <DollarSign className="h-8 w-8 text-green-500" />
                <div>
                  <p className="text-sm text-slate-600">Total Milestones</p>
                  <p className="text-2xl font-bold text-slate-900">{stats.total_milestones}</p>
                </div>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="stat-disputes">
              <div className="flex items-center gap-3 mb-2">
                <AlertTriangle className="h-8 w-8 text-red-500" />
                <div>
                  <p className="text-sm text-slate-600">Open Disputes</p>
                  <p className="text-2xl font-bold text-slate-900">{stats.open_disputes}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <Tabs defaultValue="users" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="users" data-testid="tab-users">Users</TabsTrigger>
            <TabsTrigger value="disputes" data-testid="tab-disputes">Disputes</TabsTrigger>
          </TabsList>

          <TabsContent value="users">
            {loading ? (
              <div className="text-center py-12">Loading users...</div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="text-left px-6 py-3 text-sm font-semibold text-slate-900">Name</th>
                      <th className="text-left px-6 py-3 text-sm font-semibold text-slate-900">Email</th>
                      <th className="text-left px-6 py-3 text-sm font-semibold text-slate-900">Role</th>
                      <th className="text-left px-6 py-3 text-sm font-semibold text-slate-900">Status</th>
                      <th className="text-left px-6 py-3 text-sm font-semibold text-slate-900">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="border-b border-slate-100" data-testid={`user-row-${u.id}`}>
                        <td className="px-6 py-4 text-sm text-slate-900">{u.full_name}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{u.email}</td>
                        <td className="px-6 py-4 text-sm">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            u.role === 'client' ? 'bg-blue-100 text-blue-700' :
                            u.role === 'freelancer' ? 'bg-purple-100 text-purple-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                          }`}>
                            {u.is_active ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggleUserStatus(u.id)}
                            data-testid={`toggle-user-${u.id}`}
                          >
                            {u.is_active ? 'Suspend' : 'Activate'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="disputes">
            {disputes.length === 0 ? (
              <div className="text-center py-12 bg-white border border-slate-200 rounded-lg">
                <p className="text-slate-600">No disputes to review</p>
              </div>
            ) : (
              <div className="space-y-4">
                {disputes.map((dispute) => (
                  <div
                    key={dispute.id}
                    className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm"
                    data-testid={`dispute-card-${dispute.id}`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="text-lg font-semibold text-slate-900 mb-1">Dispute #{dispute.id.slice(0, 8)}</h4>
                        <p className="text-sm text-slate-600">Project: {dispute.project_id}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        dispute.status === 'open' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                      }`}>
                        {dispute.status}
                      </span>
                    </div>
                    <p className="text-slate-600 mb-4"><strong>Reason:</strong> {dispute.reason}</p>
                    {dispute.status === 'open' && (
                      <Button
                        variant="outline"
                        data-testid={`resolve-dispute-${dispute.id}`}
                      >
                        Review Dispute
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;