import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, Users, Shield, DollarSign, MessageSquare, Star, CheckCircle } from 'lucide-react';

const LandingPage = () => {
  return (
    <div className="min-h-screen">
      <nav className="border-b border-slate-200 bg-white/70 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900" data-testid="logo">Client Bridge</h1>
          <div className="flex gap-3">
            <Link to="/login">
              <Button variant="ghost" data-testid="nav-login-btn">Login</Button>
            </Link>
            <Link to="/register">
              <Button className="bg-slate-900 hover:bg-slate-800" data-testid="nav-register-btn">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 mb-6">
              Connect with Top Talent, Deliver Excellence
            </h2>
            <p className="text-lg text-slate-600 mb-8">
              Client Bridge is your trusted platform for professional freelancing. Secure payments, real-time collaboration, and transparent project management.
            </p>
            <div className="flex gap-4">
              <Link to="/register">
                <Button size="lg" className="bg-slate-900 hover:bg-slate-800" data-testid="hero-get-started-btn">
                  Get Started <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Button size="lg" variant="outline" data-testid="hero-learn-more-btn">Learn More</Button>
            </div>
          </div>
          <div>
            <img
              src="https://images.pexels.com/photos/6893891/pexels-photo-6893891.jpeg"
              alt="Professionals collaborating"
              className="rounded-lg shadow-lg w-full h-auto"
            />
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-20">
        <div className="max-w-7xl mx-auto px-6">
          <h3 className="text-3xl font-bold text-center mb-12 text-slate-900">Why Choose Client Bridge?</h3>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="feature-secure-payments">
              <Shield className="h-12 w-12 text-teal-500 mb-4" />
              <h4 className="text-xl font-semibold mb-2 text-slate-900">Secure Escrow Payments</h4>
              <p className="text-slate-600">Milestone-based payments with escrow protection. Release funds only when work is approved.</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="feature-realtime-chat">
              <MessageSquare className="h-12 w-12 text-teal-500 mb-4" />
              <h4 className="text-xl font-semibold mb-2 text-slate-900">Real-Time Messaging</h4>
              <p className="text-slate-600">Stay connected with instant messaging. Collaborate seamlessly throughout the project.</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="feature-dispute-resolution">
              <Users className="h-12 w-12 text-teal-500 mb-4" />
              <h4 className="text-xl font-semibold mb-2 text-slate-900">Dispute Resolution</h4>
              <p className="text-slate-600">Fair and transparent dispute handling by our admin team to protect both parties.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <img
              src="https://images.pexels.com/photos/6238174/pexels-photo-6238174.jpeg"
              alt="Team collaboration"
              className="rounded-lg shadow-lg w-full h-auto"
            />
            <div>
              <h3 className="text-3xl font-bold mb-6 text-slate-900">How It Works</h3>
              <div className="space-y-6">
                <div className="flex gap-4">
                  <CheckCircle className="h-6 w-6 text-teal-500 flex-shrink-0 mt-1" />
                  <div>
                    <h4 className="font-semibold text-slate-900">Post Your Project</h4>
                    <p className="text-slate-600">Describe your needs and budget</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <CheckCircle className="h-6 w-6 text-teal-500 flex-shrink-0 mt-1" />
                  <div>
                    <h4 className="font-semibold text-slate-900">Review Proposals</h4>
                    <p className="text-slate-600">Get proposals from qualified freelancers</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <CheckCircle className="h-6 w-6 text-teal-500 flex-shrink-0 mt-1" />
                  <div>
                    <h4 className="font-semibold text-slate-900">Fund Milestones</h4>
                    <p className="text-slate-600">Secure payment in escrow</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <CheckCircle className="h-6 w-6 text-teal-500 flex-shrink-0 mt-1" />
                  <div>
                    <h4 className="font-semibold text-slate-900">Approve & Release</h4>
                    <p className="text-slate-600">Review work and release payment</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h3 className="text-3xl font-bold mb-4">Ready to Get Started?</h3>
          <p className="text-slate-300 mb-8 text-lg">Join thousands of clients and freelancers on Client Bridge</p>
          <Link to="/register">
            <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white" data-testid="cta-register-btn">
              Create Free Account
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="max-w-7xl mx-auto px-6 text-center text-slate-600">
          <p>&copy; 2025 Client Bridge. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;