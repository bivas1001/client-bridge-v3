import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LogOut, MessageSquare, User, Send } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const FreelancerDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [myProjects, setMyProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showProposal, setShowProposal] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [proposal, setProposal] = useState({
    cover_letter: '',
    proposed_amount: '',
    delivery_time: ''
  });

  useEffect(() => {
    fetchProjects();
    fetchMyProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const response = await axios.get(`${API}/projects?status=open`);
      setProjects(response.data);
    } catch (error) {
      toast.error('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyProjects = async () => {
    try {
      const response = await axios.get(`${API}/projects/my/list`);
      setMyProjects(response.data);
    } catch (error) {
      console.error('Failed to load my projects');
    }
  };

  const handleSubmitProposal = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/proposals`, {
        project_id: selectedProject.id,
        cover_letter: proposal.cover_letter,
        proposed_amount: parseFloat(proposal.proposed_amount),
        delivery_time: parseInt(proposal.delivery_time)
      });
      toast.success('Proposal submitted successfully!');
      setShowProposal(false);
      setProposal({ cover_letter: '', proposed_amount: '', delivery_time: '' });
      fetchProjects();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit proposal');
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
          <h1 className="text-2xl font-bold text-slate-900" data-testid="dashboard-logo">Client Bridge</h1>
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => navigate('/profile')}
              data-testid="nav-profile-btn"
            >
              <User className="h-4 w-4 mr-2" />
              Profile
            </Button>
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
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Welcome, {user?.full_name}</h2>
          <p className="text-slate-600">Find projects and grow your freelance career</p>
        </div>

        <Tabs defaultValue="browse" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="browse" data-testid="tab-browse-projects">Browse Projects</TabsTrigger>
            <TabsTrigger value="my-projects" data-testid="tab-my-projects">My Projects</TabsTrigger>
          </TabsList>

          <TabsContent value="browse">
            {loading ? (
              <div className="text-center py-12">Loading projects...</div>
            ) : projects.length === 0 ? (
              <div className="text-center py-12 bg-white border border-slate-200 rounded-lg">
                <p className="text-slate-600">No open projects available at the moment</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {projects.map((project) => (
                  <div
                    key={project.id}
                    className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow"
                    data-testid={`project-card-${project.id}`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="text-lg font-semibold text-slate-900 mb-1">{project.title}</h4>
                        <p className="text-sm text-slate-600">{project.category}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-sm font-medium bg-teal-100 text-teal-700">
                        {project.status}
                      </span>
                    </div>
                    <p className="text-slate-600 mb-4">{project.description}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold text-slate-900">₹{project.budget.toLocaleString()}</span>
                      <Button
                        onClick={() => {
                          setSelectedProject(project);
                          setShowProposal(true);
                        }}
                        className="bg-slate-900 hover:bg-slate-800"
                        data-testid={`submit-proposal-btn-${project.id}`}
                      >
                        <Send className="h-4 w-4 mr-2" />
                        Submit Proposal
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="my-projects">
            {myProjects.length === 0 ? (
              <div className="text-center py-12 bg-white border border-slate-200 rounded-lg">
                <p className="text-slate-600">You haven't been hired for any projects yet</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {myProjects.map((project) => (
                  <div
                    key={project.id}
                    className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => navigate(`/project/${project.id}`)}
                    data-testid={`my-project-card-${project.id}`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="text-lg font-semibold text-slate-900 mb-1">{project.title}</h4>
                        <p className="text-sm text-slate-600">{project.category}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-700">
                        {project.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-slate-600 mb-4 line-clamp-2">{project.description}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold text-slate-900">₹{project.budget.toLocaleString()}</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/messages/${project.id}`);
                        }}
                        data-testid={`chat-btn-${project.id}`}
                      >
                        <MessageSquare className="h-4 w-4 mr-2" />
                        Chat
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <Dialog open={showProposal} onOpenChange={setShowProposal}>
          <DialogContent data-testid="proposal-dialog">
            <DialogHeader>
              <DialogTitle>Submit Proposal</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmitProposal} className="space-y-4">
              <div>
                <Label>Project: {selectedProject?.title}</Label>
              </div>
              <div>
                <Label htmlFor="cover_letter">Cover Letter</Label>
                <Textarea
                  id="cover_letter"
                  value={proposal.cover_letter}
                  onChange={(e) => setProposal({ ...proposal, cover_letter: e.target.value })}
                  required
                  rows={6}
                  placeholder="Explain why you're the best fit for this project..."
                  data-testid="proposal-cover-letter-input"
                />
              </div>
              <div>
                <Label htmlFor="proposed_amount">Your Bid (INR)</Label>
                <Input
                  id="proposed_amount"
                  type="number"
                  value={proposal.proposed_amount}
                  onChange={(e) => setProposal({ ...proposal, proposed_amount: e.target.value })}
                  required
                  data-testid="proposal-amount-input"
                />
              </div>
              <div>
                <Label htmlFor="delivery_time">Delivery Time (days)</Label>
                <Input
                  id="delivery_time"
                  type="number"
                  value={proposal.delivery_time}
                  onChange={(e) => setProposal({ ...proposal, delivery_time: e.target.value })}
                  required
                  data-testid="proposal-delivery-input"
                />
              </div>
              <Button type="submit" className="w-full bg-slate-900 hover:bg-slate-800" data-testid="submit-proposal-form-btn">
                Submit Proposal
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default FreelancerDashboard;