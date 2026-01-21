from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jose.jwt as jwt
import socketio
import razorpay
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.environ.get('ACCESS_TOKEN_EXPIRE_MINUTES', 10080))

# Razorpay client
razorpay_client = razorpay.Client(auth=(os.environ.get('RAZORPAY_KEY_ID', ''), os.environ.get('RAZORPAY_KEY_SECRET', '')))

# SendGrid client
sendgrid_client = SendGridAPIClient(os.environ.get('SENDGRID_API_KEY', ''))

# Socket.IO setup
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')
fastapi_app = FastAPI(title="Client Bridge API")
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: str

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_active: bool = True
    profile_image: Optional[str] = None
    bio: Optional[str] = None
    skills: Optional[List[str]] = []
    hourly_rate: Optional[float] = None

class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_id: str
    title: str
    description: str
    budget: float
    status: str = "open"
    category: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    deadline: Optional[datetime] = None
    hired_freelancer_id: Optional[str] = None

class ProjectCreate(BaseModel):
    title: str
    description: str
    budget: float
    category: Optional[str] = None
    deadline: Optional[datetime] = None

class Proposal(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    freelancer_id: str
    cover_letter: str
    proposed_amount: float
    delivery_time: int
    status: str = "pending"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProposalCreate(BaseModel):
    project_id: str
    cover_letter: str
    proposed_amount: float
    delivery_time: int

class Milestone(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    title: str
    description: str
    amount: float
    status: str = "pending"
    order_id: Optional[str] = None
    payment_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    funded_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    approved_at: Optional[datetime] = None

class MilestoneCreate(BaseModel):
    project_id: str
    title: str
    description: str
    amount: float

class Message(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    room_id: str
    sender_id: str
    sender_name: str
    content: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MessageCreate(BaseModel):
    room_id: str
    content: str

class Review(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    reviewer_id: str
    reviewee_id: str
    rating: int
    comment: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ReviewCreate(BaseModel):
    project_id: str
    reviewee_id: str
    rating: int
    comment: str

class Dispute(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    milestone_id: str
    raised_by: str
    reason: str
    status: str = "open"
    resolution: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    resolved_at: Optional[datetime] = None

class DisputeCreate(BaseModel):
    milestone_id: str
    reason: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

# ==================== UTILITY FUNCTIONS ====================

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user_doc is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        if isinstance(user_doc.get('created_at'), str):
            user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
        
        return User(**user_doc)
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def send_email(to: str, subject: str, content: str):
    try:
        message = Mail(
            from_email=os.environ.get('SENDER_EMAIL'),
            to_emails=to,
            subject=subject,
            html_content=content
        )
        await sendgrid_client.send(message)
        logger.info(f"Email sent to {to}")
    except Exception as e:
        logger.error(f"Failed to send email: {str(e)}")

# ==================== SOCKET.IO EVENTS ====================

@sio.event
async def connect(sid, environ):
    logger.info(f"Client connected: {sid}")

@sio.event
async def disconnect(sid):
    logger.info(f"Client disconnected: {sid}")

@sio.event
async def join_room(sid, data):
    room_id = data.get("room_id")
    if not room_id:
        logger.warning(f"join_room called without room_id for {sid}")
        return
    await sio.enter_room(sid, room_id)
    logger.info(f"Client {sid} joined room {room_id}")

@sio.event
async def send_message(sid, data):
    try:
        message_data = Message(
            room_id=data["room_id"],
            sender_id=data["sender_id"],
            sender_name=data["sender_name"],
            content=data["content"]
        )
        
        doc = message_data.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        await db.messages.insert_one(doc)
        
        broadcast_data = message_data.model_dump()
        broadcast_data['created_at'] = broadcast_data['created_at'].isoformat()
        
        await sio.emit('new_message', broadcast_data, room=data["room_id"])
    except Exception as e:
        logger.error(f"Error sending message: {str(e)}")

# ==================== API ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        full_name=user_data.full_name,
        role=user_data.role
    )
    
    user_dict = user.model_dump()
    user_dict['password'] = hash_password(user_data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    token = create_access_token({"sub": user.id})
    return TokenResponse(access_token=token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc or not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**{k: v for k, v in user_doc.items() if k != 'password'})
    token = create_access_token({"sub": user.id})
    return TokenResponse(access_token=token, user=user)

@api_router.get("/users/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.put("/users/me", response_model=User)
async def update_profile(profile_data: dict, current_user: User = Depends(get_current_user)):
    allowed_fields = ['full_name', 'bio', 'skills', 'hourly_rate', 'profile_image']
    update_data = {k: v for k, v in profile_data.items() if k in allowed_fields}
    
    await db.users.update_one({"id": current_user.id}, {"$set": update_data})
    updated_user = await db.users.find_one({"id": current_user.id}, {"_id": 0})
    
    if isinstance(updated_user.get('created_at'), str):
        updated_user['created_at'] = datetime.fromisoformat(updated_user['created_at'])
    
    return User(**updated_user)

@api_router.post("/projects", response_model=Project)
async def create_project(project_data: ProjectCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can create projects")
    
    project = Project(
        client_id=current_user.id,
        title=project_data.title,
        description=project_data.description,
        budget=project_data.budget,
        category=project_data.category,
        deadline=project_data.deadline
    )
    
    doc = project.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    if doc.get('deadline'):
        doc['deadline'] = doc['deadline'].isoformat()
    
    await db.projects.insert_one(doc)
    return project

@api_router.get("/projects", response_model=List[Project])
async def get_projects(status: Optional[str] = None):
    query = {}
    if status:
        query['status'] = status
    
    projects = await db.projects.find(query, {"_id": 0}).to_list(1000)
    
    for project in projects:
        if isinstance(project.get('created_at'), str):
            project['created_at'] = datetime.fromisoformat(project['created_at'])
        if project.get('deadline') and isinstance(project['deadline'], str):
            project['deadline'] = datetime.fromisoformat(project['deadline'])
    
    return projects

@api_router.get("/projects/{project_id}", response_model=Project)
async def get_project(project_id: str):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if isinstance(project.get('created_at'), str):
        project['created_at'] = datetime.fromisoformat(project['created_at'])
    if project.get('deadline') and isinstance(project['deadline'], str):
        project['deadline'] = datetime.fromisoformat(project['deadline'])
    
    return Project(**project)

@api_router.get("/projects/my/list", response_model=List[Project])
async def get_my_projects(current_user: User = Depends(get_current_user)):
    query = {}
    if current_user.role == "client":
        query['client_id'] = current_user.id
    elif current_user.role == "freelancer":
        query['hired_freelancer_id'] = current_user.id
    
    projects = await db.projects.find(query, {"_id": 0}).to_list(1000)
    
    for project in projects:
        if isinstance(project.get('created_at'), str):
            project['created_at'] = datetime.fromisoformat(project['created_at'])
        if project.get('deadline') and isinstance(project['deadline'], str):
            project['deadline'] = datetime.fromisoformat(project['deadline'])
    
    return projects

@api_router.post("/proposals", response_model=Proposal)
async def create_proposal(proposal_data: ProposalCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "freelancer":
        raise HTTPException(status_code=403, detail="Only freelancers can submit proposals")
    
    existing = await db.proposals.find_one({"project_id": proposal_data.project_id, "freelancer_id": current_user.id})
    if existing:
        raise HTTPException(status_code=400, detail="Proposal already submitted")
    
    proposal = Proposal(
        project_id=proposal_data.project_id,
        freelancer_id=current_user.id,
        cover_letter=proposal_data.cover_letter,
        proposed_amount=proposal_data.proposed_amount,
        delivery_time=proposal_data.delivery_time
    )
    
    doc = proposal.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.proposals.insert_one(doc)
    return proposal

@api_router.get("/proposals/project/{project_id}", response_model=List[Proposal])
async def get_project_proposals(project_id: str, current_user: User = Depends(get_current_user)):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if current_user.role == "client" and project['client_id'] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    proposals = await db.proposals.find({"project_id": project_id}, {"_id": 0}).to_list(1000)
    
    for proposal in proposals:
        if isinstance(proposal.get('created_at'), str):
            proposal['created_at'] = datetime.fromisoformat(proposal['created_at'])
    
    return proposals

@api_router.post("/proposals/{proposal_id}/accept")
async def accept_proposal(proposal_id: str, current_user: User = Depends(get_current_user)):
    proposal = await db.proposals.find_one({"id": proposal_id}, {"_id": 0})
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    
    project = await db.projects.find_one({"id": proposal['project_id']}, {"_id": 0})
    if not project or project['client_id'] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.proposals.update_one({"id": proposal_id}, {"$set": {"status": "accepted"}})
    await db.projects.update_one(
        {"id": proposal['project_id']},
        {"$set": {"status": "in_progress", "hired_freelancer_id": proposal['freelancer_id']}}
    )
    
    return {"message": "Proposal accepted"}

@api_router.post("/milestones", response_model=Milestone)
async def create_milestone(milestone_data: MilestoneCreate, current_user: User = Depends(get_current_user)):
    project = await db.projects.find_one({"id": milestone_data.project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project['client_id'] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    milestone = Milestone(
        project_id=milestone_data.project_id,
        title=milestone_data.title,
        description=milestone_data.description,
        amount=milestone_data.amount
    )
    
    doc = milestone.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.milestones.insert_one(doc)
    return milestone

@api_router.get("/milestones/project/{project_id}", response_model=List[Milestone])
async def get_project_milestones(project_id: str):
    milestones = await db.milestones.find({"project_id": project_id}, {"_id": 0}).to_list(1000)
    
    for milestone in milestones:
        if isinstance(milestone.get('created_at'), str):
            milestone['created_at'] = datetime.fromisoformat(milestone['created_at'])
        if milestone.get('funded_at') and isinstance(milestone['funded_at'], str):
            milestone['funded_at'] = datetime.fromisoformat(milestone['funded_at'])
        if milestone.get('submitted_at') and isinstance(milestone['submitted_at'], str):
            milestone['submitted_at'] = datetime.fromisoformat(milestone['submitted_at'])
        if milestone.get('approved_at') and isinstance(milestone['approved_at'], str):
            milestone['approved_at'] = datetime.fromisoformat(milestone['approved_at'])
    
    return milestones

@api_router.post("/milestones/{milestone_id}/fund")
async def fund_milestone(milestone_id: str, current_user: User = Depends(get_current_user)):
    milestone = await db.milestones.find_one({"id": milestone_id}, {"_id": 0})
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    
    project = await db.projects.find_one({"id": milestone['project_id']}, {"_id": 0})
    if not project or project['client_id'] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    amount_in_paise = int(milestone['amount'] * 100)
    order = razorpay_client.order.create({
        "amount": amount_in_paise,
        "currency": "INR",
        "payment_capture": 0
    })
    
    await db.milestones.update_one(
        {"id": milestone_id},
        {"$set": {"order_id": order['id'], "status": "funding"}}
    )
    
    return {"order_id": order['id'], "amount": amount_in_paise, "key_id": os.environ.get('RAZORPAY_KEY_ID')}

@api_router.post("/milestones/{milestone_id}/verify-payment")
async def verify_payment(milestone_id: str, payment_data: dict, current_user: User = Depends(get_current_user)):
    milestone = await db.milestones.find_one({"id": milestone_id}, {"_id": 0})
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    
    try:
        razorpay_client.utility.verify_payment_signature(payment_data)
        
        razorpay_client.payment.capture(payment_data['razorpay_payment_id'], milestone['amount'] * 100)
        
        await db.milestones.update_one(
            {"id": milestone_id},
            {"$set": {
                "status": "funded",
                "payment_id": payment_data['razorpay_payment_id'],
                "funded_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        return {"message": "Payment verified successfully"}
    except Exception as e:
        logger.error(f"Payment verification failed: {str(e)}")
        raise HTTPException(status_code=400, detail="Payment verification failed")

@api_router.post("/milestones/{milestone_id}/submit")
async def submit_milestone(milestone_id: str, current_user: User = Depends(get_current_user)):
    milestone = await db.milestones.find_one({"id": milestone_id}, {"_id": 0})
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    
    project = await db.projects.find_one({"id": milestone['project_id']}, {"_id": 0})
    if not project or project['hired_freelancer_id'] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.milestones.update_one(
        {"id": milestone_id},
        {"$set": {"status": "submitted", "submitted_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Milestone submitted"}

@api_router.post("/milestones/{milestone_id}/approve")
async def approve_milestone(milestone_id: str, current_user: User = Depends(get_current_user)):
    milestone = await db.milestones.find_one({"id": milestone_id}, {"_id": 0})
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    
    project = await db.projects.find_one({"id": milestone['project_id']}, {"_id": 0})
    if not project or project['client_id'] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.milestones.update_one(
        {"id": milestone_id},
        {"$set": {"status": "approved", "approved_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Milestone approved and payment released"}

@api_router.get("/messages/{room_id}", response_model=List[Message])
async def get_messages(room_id: str):
    messages = await db.messages.find({"room_id": room_id}, {"_id": 0}).sort("created_at", 1).to_list(1000)
    
    for message in messages:
        if isinstance(message.get('created_at'), str):
            message['created_at'] = datetime.fromisoformat(message['created_at'])
    
    return messages

@api_router.post("/reviews", response_model=Review)
async def create_review(review_data: ReviewCreate, current_user: User = Depends(get_current_user)):
    project = await db.projects.find_one({"id": review_data.project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    review = Review(
        project_id=review_data.project_id,
        reviewer_id=current_user.id,
        reviewee_id=review_data.reviewee_id,
        rating=review_data.rating,
        comment=review_data.comment
    )
    
    doc = review.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.reviews.insert_one(doc)
    return review

@api_router.get("/reviews/user/{user_id}", response_model=List[Review])
async def get_user_reviews(user_id: str):
    reviews = await db.reviews.find({"reviewee_id": user_id}, {"_id": 0}).to_list(1000)
    
    for review in reviews:
        if isinstance(review.get('created_at'), str):
            review['created_at'] = datetime.fromisoformat(review['created_at'])
    
    return reviews

@api_router.post("/disputes", response_model=Dispute)
async def create_dispute(dispute_data: DisputeCreate, current_user: User = Depends(get_current_user)):
    milestone = await db.milestones.find_one({"id": dispute_data.milestone_id}, {"_id": 0})
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    
    dispute = Dispute(
        project_id=milestone['project_id'],
        milestone_id=dispute_data.milestone_id,
        raised_by=current_user.id,
        reason=dispute_data.reason
    )
    
    doc = dispute.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.disputes.insert_one(doc)
    return dispute

@api_router.get("/disputes", response_model=List[Dispute])
async def get_disputes(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    disputes = await db.disputes.find({}, {"_id": 0}).to_list(1000)
    
    for dispute in disputes:
        if isinstance(dispute.get('created_at'), str):
            dispute['created_at'] = datetime.fromisoformat(dispute['created_at'])
        if dispute.get('resolved_at') and isinstance(dispute['resolved_at'], str):
            dispute['resolved_at'] = datetime.fromisoformat(dispute['resolved_at'])
    
    return disputes

@api_router.post("/disputes/{dispute_id}/resolve")
async def resolve_dispute(dispute_id: str, resolution: dict, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    await db.disputes.update_one(
        {"id": dispute_id},
        {"$set": {
            "status": "resolved",
            "resolution": resolution.get('resolution'),
            "resolved_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": "Dispute resolved"}

@api_router.get("/admin/users", response_model=List[User])
async def get_all_users(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    
    for user in users:
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return users

@api_router.post("/admin/users/{user_id}/toggle-status")
async def toggle_user_status(user_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    new_status = not user.get('is_active', True)
    await db.users.update_one({"id": user_id}, {"$set": {"is_active": new_status}})
    
    return {"message": f"User {'activated' if new_status else 'suspended'}"}

@api_router.get("/admin/stats")
async def get_admin_stats(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    total_users = await db.users.count_documents({})
    total_projects = await db.projects.count_documents({})
    total_milestones = await db.milestones.count_documents({})
    open_disputes = await db.disputes.count_documents({"status": "open"})
    
    return {
        "total_users": total_users,
        "total_projects": total_projects,
        "total_milestones": total_milestones,
        "open_disputes": open_disputes
    }

fastapi_app.include_router(api_router)

fastapi_app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@fastapi_app.on_event("startup")
async def startup():
    logger.info("Client Bridge API starting")

@fastapi_app.on_event("shutdown")
async def shutdown():
    client.close()

socket_app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app, socketio_path='/api/socket.io')
app = socket_app