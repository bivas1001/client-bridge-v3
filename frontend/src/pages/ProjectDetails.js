import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Plus, MessageSquare, DollarSign, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ProjectDetails = () => {
  const { projectId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateMilestone, setShowCreateMilestone] = useState(false);
  const [newMilestone, setNewMilestone] = useState({
    title: '',
    description: '',
    amount: ''
  });

  useEffect(() => {
    fetchProjectDetails();
    fetchProposals();
    fetchMilestones();
  }, [projectId]);

  const fetchProjectDetails = async () => {
    try {
      const response = await axios.get(`${API}/projects/${projectId}`);
      setProject(response.data);
    } catch (error) {
      toast.error('Failed to load project');
    } finally {
      setLoading(false);
    }
  };

  const fetchProposals = async () => {
    try {
      const response = await axios.get(`${API}/proposals/project/${projectId}`);
      setProposals(response.data);
    } catch (error) {
      console.error('Failed to load proposals');
    }
  };

  const fetchMilestones = async () => {
    try {
      const response = await axios.get(`${API}/milestones/project/${projectId}`);
      setMilestones(response.data);
    } catch (error) {
      console.error('Failed to load milestones');
    }
  };

  const handleAcceptProposal = async (proposalId) => {
    try {
      await axios.post(`${API}/proposals/${proposalId}/accept`);
      toast.success('Proposal accepted!');
      fetchProjectDetails();
      fetchProposals();
    } catch (error) {
      toast.error('Failed to accept proposal');
    }
  };

  const handleCreateMilestone = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/milestones`, {
        project_id: projectId,
        ...newMilestone,
        amount: parseFloat(newMilestone.amount)
      });
      toast.success('Milestone created!');
      setShowCreateMilestone(false);
      setNewMilestone({ title: '', description: '', amount: '' });
      fetchMilestones();
    } catch (error) {
      toast.error('Failed to create milestone');
    }
  };

  const handleFundMilestone = async (milestoneId) => {
    try {
      const response = await axios.post(`${API}/milestones/${milestoneId}/fund`);
      
      const options = {
        key: response.data.key_id,
        amount: response.data.amount,
        currency: 'INR',
        name: 'Client Bridge',
        description: 'Milestone Payment',
        order_id: response.data.order_id,
        handler: async (paymentResponse) => {
          try {
            await axios.post(`${API}/milestones/${milestoneId}/verify-payment`, paymentResponse);
            toast.success('Payment successful!');
            fetchMilestones();
          } catch (error) {
            toast.error('Payment verification failed');
          }
        },
        theme: {
          color: '#0F172A'
        }
      };
      
      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      toast.error('Failed to initiate payment');
    }
  };

  const handleSubmitMilestone = async (milestoneId) => {
    try {
      await axios.post(`${API}/milestones/${milestoneId}/submit`);
      toast.success('Milestone submitted!');
      fetchMilestones();
    } catch (error) {
      toast.error('Failed to submit milestone');
    }
  };

  const handleApproveMilestone = async (milestoneId) => {
    try {
      await axios.post(`${API}/milestones/${milestoneId}/approve`);
      toast.success('Milestone approved! Payment released.');
      fetchMilestones();
    } catch (error) {
      toast.error('Failed to approve milestone');
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!project) {
    return <div className="min-h-screen flex items-center justify-center">Project not found</div>;
  }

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

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="bg-white border border-slate-200 rounded-lg p-8 shadow-sm mb-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 mb-2" data-testid="project-title">{project.title}</h1>
              <p className="text-slate-600">{project.category}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-600 mb-1">Budget</p>
              <p className="text-2xl font-bold text-slate-900" data-testid="project-budget">₹{project.budget.toLocaleString()}</p>
            </div>
          </div>
          <p className="text-slate-700 mb-6" data-testid="project-description">{project.description}</p>
          <div className="flex gap-4">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              project.status === 'open' ? 'bg-teal-100 text-teal-700' :
              project.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
              'bg-slate-100 text-slate-700'
            }`} data-testid="project-status">
              {project.status.replace('_', ' ')}
            </span>
            {project.hired_freelancer_id && (
              <Button
                variant="outline"
                onClick={() => navigate(`/messages/${projectId}`)}
                data-testid="open-chat-btn"
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Open Chat
              </Button>
            )}
          </div>
        </div>

        <Tabs defaultValue="milestones" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="milestones" data-testid="tab-milestones">Milestones</TabsTrigger>
            {user.role === 'client' && <TabsTrigger value="proposals" data-testid="tab-proposals">Proposals</TabsTrigger>}
          </TabsList>

          <TabsContent value="milestones">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-slate-900">Project Milestones</h3>
              {user.role === 'client' && (
                <Dialog open={showCreateMilestone} onOpenChange={setShowCreateMilestone}>
                  <DialogTrigger asChild>
                    <Button className="bg-slate-900 hover:bg-slate-800" data-testid="create-milestone-btn">
                      <Plus className="h-4 w-4 mr-2" />
                      Create Milestone
                    </Button>
                  </DialogTrigger>
                  <DialogContent data-testid="create-milestone-dialog">
                    <DialogHeader>
                      <DialogTitle>Create New Milestone</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCreateMilestone} className="space-y-4">
                      <div>
                        <Label htmlFor="title">Title</Label>
                        <Input
                          id="title"
                          value={newMilestone.title}
                          onChange={(e) => setNewMilestone({ ...newMilestone, title: e.target.value })}
                          required
                          data-testid="milestone-title-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          value={newMilestone.description}
                          onChange={(e) => setNewMilestone({ ...newMilestone, description: e.target.value })}
                          required
                          rows={3}
                          data-testid="milestone-description-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="amount">Amount (INR)</Label>
                        <Input
                          id="amount"
                          type="number"
                          value={newMilestone.amount}
                          onChange={(e) => setNewMilestone({ ...newMilestone, amount: e.target.value })}
                          required
                          data-testid="milestone-amount-input"
                        />
                      </div>
                      <Button type="submit" className="w-full bg-slate-900 hover:bg-slate-800" data-testid="submit-milestone-btn">
                        Create Milestone
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              )}
            </div>

            {milestones.length === 0 ? (
              <div className="text-center py-12 bg-white border border-slate-200 rounded-lg">
                <p className="text-slate-600">No milestones created yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {milestones.map((milestone) => (
                  <div
                    key={milestone.id}
                    className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm"
                    data-testid={`milestone-card-${milestone.id}`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="text-lg font-semibold text-slate-900 mb-1">{milestone.title}</h4>
                        <p className="text-sm text-slate-600">{milestone.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-slate-900">₹{milestone.amount.toLocaleString()}</p>
                        <span className={`inline-block mt-1 px-2 py-1 rounded-full text-xs font-medium ${
                          milestone.status === 'pending' ? 'bg-slate-100 text-slate-700' :
                          milestone.status === 'funded' ? 'bg-blue-100 text-blue-700' :
                          milestone.status === 'submitted' ? 'bg-purple-100 text-purple-700' :
                          milestone.status === 'approved' ? 'bg-green-100 text-green-700' :
                          'bg-yellow-100 text-yellow-700'
                        }`}>
                          {milestone.status}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {user.role === 'client' && milestone.status === 'pending' && (
                        <Button
                          onClick={() => handleFundMilestone(milestone.id)}
                          className="bg-slate-900 hover:bg-slate-800"
                          data-testid={`fund-milestone-${milestone.id}`}
                        >
                          <DollarSign className="h-4 w-4 mr-2" />
                          Fund Milestone
                        </Button>
                      )}
                      {user.role === 'freelancer' && milestone.status === 'funded' && (
                        <Button
                          onClick={() => handleSubmitMilestone(milestone.id)}
                          className="bg-slate-900 hover:bg-slate-800"
                          data-testid={`submit-milestone-${milestone.id}`}
                        >
                          Submit Work
                        </Button>
                      )}
                      {user.role === 'client' && milestone.status === 'submitted' && (
                        <Button
                          onClick={() => handleApproveMilestone(milestone.id)}
                          className="bg-green-600 hover:bg-green-700"
                          data-testid={`approve-milestone-${milestone.id}`}
                        >
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Approve & Release Payment
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {user.role === 'client' && (
            <TabsContent value="proposals">
              {proposals.length === 0 ? (
                <div className="text-center py-12 bg-white border border-slate-200 rounded-lg">
                  <p className="text-slate-600">No proposals yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {proposals.map((proposal) => (
                    <div
                      key={proposal.id}
                      className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm"
                      data-testid={`proposal-card-${proposal.id}`}
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <p className="text-sm text-slate-600 mb-2">Freelancer ID: {proposal.freelancer_id}</p>
                          <p className="text-slate-700">{proposal.cover_letter}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          proposal.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                          proposal.status === 'accepted' ? 'bg-green-100 text-green-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {proposal.status}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-sm text-slate-600">Proposed Amount: <span className="font-semibold text-slate-900">₹{proposal.proposed_amount.toLocaleString()}</span></p>
                          <p className="text-sm text-slate-600">Delivery: {proposal.delivery_time} days</p>
                        </div>
                        {proposal.status === 'pending' && project.status === 'open' && (
                          <Button
                            onClick={() => handleAcceptProposal(proposal.id)}
                            className="bg-slate-900 hover:bg-slate-800"
                            data-testid={`accept-proposal-${proposal.id}`}
                          >
                            Accept Proposal
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
};

export default ProjectDetails;