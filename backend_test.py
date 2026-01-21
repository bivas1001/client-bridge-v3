#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import time

class ClientBridgeAPITester:
    def __init__(self, base_url="https://client-bridge-3.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.client_token = None
        self.freelancer_token = None
        self.admin_token = None
        self.client_user = None
        self.freelancer_user = None
        self.admin_user = None
        self.project_id = None
        self.proposal_id = None
        self.milestone_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
            self.failed_tests.append(f"{name}: {details}")

    def make_request(self, method, endpoint, data=None, token=None, expected_status=200):
        """Make HTTP request with error handling"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            
            success = response.status_code == expected_status
            return success, response.json() if success else response.text, response.status_code
        except Exception as e:
            return False, str(e), 0

    def test_user_registration(self):
        """Test user registration for all roles"""
        timestamp = int(time.time())
        
        # Test client registration
        client_data = {
            "email": f"client_{timestamp}@test.com",
            "password": "TestPass123!",
            "full_name": "Test Client",
            "role": "client"
        }
        
        success, response, status = self.make_request('POST', 'auth/register', client_data, expected_status=200)
        if success:
            self.client_token = response['access_token']
            self.client_user = response['user']
        self.log_test("Client Registration", success, f"Status: {status}")

        # Test freelancer registration
        freelancer_data = {
            "email": f"freelancer_{timestamp}@test.com",
            "password": "TestPass123!",
            "full_name": "Test Freelancer",
            "role": "freelancer"
        }
        
        success, response, status = self.make_request('POST', 'auth/register', freelancer_data, expected_status=200)
        if success:
            self.freelancer_token = response['access_token']
            self.freelancer_user = response['user']
        self.log_test("Freelancer Registration", success, f"Status: {status}")

        # Test admin registration
        admin_data = {
            "email": f"admin_{timestamp}@test.com",
            "password": "TestPass123!",
            "full_name": "Test Admin",
            "role": "admin"
        }
        
        success, response, status = self.make_request('POST', 'auth/register', admin_data, expected_status=200)
        if success:
            self.admin_token = response['access_token']
            self.admin_user = response['user']
        self.log_test("Admin Registration", success, f"Status: {status}")

    def test_user_login(self):
        """Test user login"""
        if not self.client_user:
            self.log_test("Client Login", False, "No client user to test")
            return

        login_data = {
            "email": self.client_user['email'],
            "password": "TestPass123!"
        }
        
        success, response, status = self.make_request('POST', 'auth/login', login_data, expected_status=200)
        self.log_test("Client Login", success, f"Status: {status}")

    def test_get_user_profile(self):
        """Test getting user profile"""
        success, response, status = self.make_request('GET', 'users/me', token=self.client_token, expected_status=200)
        self.log_test("Get User Profile", success, f"Status: {status}")

    def test_project_creation(self):
        """Test project creation by client"""
        if not self.client_token:
            self.log_test("Project Creation", False, "No client token")
            return

        project_data = {
            "title": "Test Web Development Project",
            "description": "Build a modern web application with React and FastAPI",
            "budget": 50000,
            "category": "Web Development"
        }
        
        success, response, status = self.make_request('POST', 'projects', project_data, token=self.client_token, expected_status=200)
        if success:
            self.project_id = response['id']
        self.log_test("Project Creation", success, f"Status: {status}")

    def test_get_projects(self):
        """Test getting all projects"""
        success, response, status = self.make_request('GET', 'projects', expected_status=200)
        self.log_test("Get All Projects", success, f"Status: {status}")

        # Test getting open projects
        success, response, status = self.make_request('GET', 'projects?status=open', expected_status=200)
        self.log_test("Get Open Projects", success, f"Status: {status}")

    def test_get_my_projects(self):
        """Test getting user's projects"""
        success, response, status = self.make_request('GET', 'projects/my/list', token=self.client_token, expected_status=200)
        self.log_test("Get My Projects (Client)", success, f"Status: {status}")

        success, response, status = self.make_request('GET', 'projects/my/list', token=self.freelancer_token, expected_status=200)
        self.log_test("Get My Projects (Freelancer)", success, f"Status: {status}")

    def test_proposal_submission(self):
        """Test proposal submission by freelancer"""
        if not self.freelancer_token or not self.project_id:
            self.log_test("Proposal Submission", False, "Missing freelancer token or project ID")
            return

        proposal_data = {
            "project_id": self.project_id,
            "cover_letter": "I am an experienced developer with 5+ years in React and FastAPI. I can deliver this project within the timeline.",
            "proposed_amount": 45000,
            "delivery_time": 30
        }
        
        success, response, status = self.make_request('POST', 'proposals', proposal_data, token=self.freelancer_token, expected_status=200)
        if success:
            self.proposal_id = response['id']
        self.log_test("Proposal Submission", success, f"Status: {status}")

    def test_get_project_proposals(self):
        """Test getting proposals for a project"""
        if not self.project_id or not self.client_token:
            self.log_test("Get Project Proposals", False, "Missing project ID or client token")
            return

        success, response, status = self.make_request('GET', f'proposals/project/{self.project_id}', token=self.client_token, expected_status=200)
        self.log_test("Get Project Proposals", success, f"Status: {status}")

    def test_accept_proposal(self):
        """Test accepting a proposal"""
        if not self.proposal_id or not self.client_token:
            self.log_test("Accept Proposal", False, "Missing proposal ID or client token")
            return

        success, response, status = self.make_request('POST', f'proposals/{self.proposal_id}/accept', token=self.client_token, expected_status=200)
        self.log_test("Accept Proposal", success, f"Status: {status}")

    def test_milestone_creation(self):
        """Test milestone creation"""
        if not self.project_id or not self.client_token:
            self.log_test("Milestone Creation", False, "Missing project ID or client token")
            return

        milestone_data = {
            "project_id": self.project_id,
            "title": "Initial Setup and Design",
            "description": "Set up project structure and create initial designs",
            "amount": 15000
        }
        
        success, response, status = self.make_request('POST', 'milestones', milestone_data, token=self.client_token, expected_status=200)
        if success:
            self.milestone_id = response['id']
        self.log_test("Milestone Creation", success, f"Status: {status}")

    def test_get_project_milestones(self):
        """Test getting project milestones"""
        if not self.project_id:
            self.log_test("Get Project Milestones", False, "Missing project ID")
            return

        success, response, status = self.make_request('GET', f'milestones/project/{self.project_id}', expected_status=200)
        self.log_test("Get Project Milestones", success, f"Status: {status}")

    def test_milestone_funding(self):
        """Test milestone funding (will fail without real Razorpay keys)"""
        if not self.milestone_id or not self.client_token:
            self.log_test("Milestone Funding", False, "Missing milestone ID or client token")
            return

        success, response, status = self.make_request('POST', f'milestones/{self.milestone_id}/fund', token=self.client_token, expected_status=200)
        # This will likely fail with test keys, but we test the endpoint
        self.log_test("Milestone Funding (Test Keys)", success, f"Status: {status} - Expected to fail with test keys")

    def test_messages_api(self):
        """Test messages API"""
        if not self.project_id:
            self.log_test("Get Messages", False, "Missing project ID")
            return

        success, response, status = self.make_request('GET', f'messages/{self.project_id}', expected_status=200)
        self.log_test("Get Messages", success, f"Status: {status}")

    def test_admin_endpoints(self):
        """Test admin-only endpoints"""
        if not self.admin_token:
            self.log_test("Admin Stats", False, "No admin token")
            self.log_test("Admin Users", False, "No admin token")
            self.log_test("Admin Disputes", False, "No admin token")
            return

        # Test admin stats
        success, response, status = self.make_request('GET', 'admin/stats', token=self.admin_token, expected_status=200)
        self.log_test("Admin Stats", success, f"Status: {status}")

        # Test get all users
        success, response, status = self.make_request('GET', 'admin/users', token=self.admin_token, expected_status=200)
        self.log_test("Admin Get Users", success, f"Status: {status}")

        # Test get disputes
        success, response, status = self.make_request('GET', 'disputes', token=self.admin_token, expected_status=200)
        self.log_test("Admin Get Disputes", success, f"Status: {status}")

    def test_unauthorized_access(self):
        """Test unauthorized access to protected endpoints"""
        # Test accessing protected endpoint without token
        success, response, status = self.make_request('GET', 'users/me', expected_status=401)
        success = status == 401  # We expect 401 for unauthorized
        self.log_test("Unauthorized Access Protection", success, f"Status: {status}")

        # Test client accessing admin endpoint
        success, response, status = self.make_request('GET', 'admin/stats', token=self.client_token, expected_status=403)
        success = status == 403  # We expect 403 for forbidden
        self.log_test("Role-based Access Control", success, f"Status: {status}")

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Client Bridge API Tests...")
        print("=" * 50)

        # Authentication tests
        print("\n📝 Testing Authentication...")
        self.test_user_registration()
        self.test_user_login()
        self.test_get_user_profile()

        # Project management tests
        print("\n📋 Testing Project Management...")
        self.test_project_creation()
        self.test_get_projects()
        self.test_get_my_projects()

        # Proposal tests
        print("\n💼 Testing Proposals...")
        self.test_proposal_submission()
        self.test_get_project_proposals()
        self.test_accept_proposal()

        # Milestone tests
        print("\n🎯 Testing Milestones...")
        self.test_milestone_creation()
        self.test_get_project_milestones()
        self.test_milestone_funding()

        # Messaging tests
        print("\n💬 Testing Messages...")
        self.test_messages_api()

        # Admin tests
        print("\n👑 Testing Admin Features...")
        self.test_admin_endpoints()

        # Security tests
        print("\n🔒 Testing Security...")
        self.test_unauthorized_access()

        # Print results
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.failed_tests:
            print("\n❌ Failed Tests:")
            for test in self.failed_tests:
                print(f"  - {test}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = ClientBridgeAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())