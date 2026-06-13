import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const app = express();
const PORT = 3000;

// Setup increased payload limits for base64 file uploads
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

// Setup Database Paths and defaults
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

// Core database structure
interface AnalysisReport {
  id: string;
  fileName: string;
  userEmail: string;
  createdAt: string;
  overallScore: number;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  scores: {
    structure: number;
    atsCompatibility: number;
    skillsRelevance: number;
    workExperience: number;
    education: number;
    projects: number;
    keywordsOptimization: number;
    professionalism: number;
  };
  strengths: string[];
  weaknesses: string[];
  missingSections: string[];
  sectionsFeedback: {
    structure: string;
    atsCompatibility: string;
    skillsRelevance: string;
    workExperience: string;
    education: string;
    projects: string;
    keywordsOptimization: string;
    professionalism: string;
  };
  recommendedKeywords: string[];
  actionableSuggestions: string[];
  resumeRewrites: {
    summary: { original: string; suggested: string; explanation: string };
    headline: { original: string; suggested: string; explanation: string };
    bulletPoints: Array<{ original: string; suggested: string; context: string }>;
  };
  extractedText: string;
}

interface AuditLog {
  id: string;
  userEmail: string;
  action: string;
  details: string;
  createdAt: string;
}

interface UserRecord {
  email: string;
  fullName: string;
  role: "admin" | "user";
  passwordHash: string;
  subscriptionType: "free" | "pro" | "jarvis";
  isVerified: boolean;
  createdAt: string;
  status: "active" | "suspended";
}

interface ResumeRecord {
  id: string;
  userEmail: string;
  fullName: string;
  profilePhoto: string;
  phone: string;
  email: string;
  address: string;
  linkedin: string;
  portfolio: string;
  careerSummary: string;
  experience: any[];
  education: any[];
  skills: string[];
  certifications: string[];
  projects: any[];
  languages: string[];
  awards: string[];
  references: string;
  templateId: string;
  createdAt: string;
  updatedAt: string;
}

interface EmailLogRecord {
  id: string;
  to: string;
  subject: string;
  body: string;
  sentAt: string;
  type: string;
}

interface PaymentRecord {
  id: string;
  userEmail: string;
  amount: number;
  currency: string;
  plan: "pro" | "jarvis";
  gateway: "stripe" | "razorpay";
  status: "success" | "failed";
  createdAt: string;
  transactionId: string;
}

interface DatabaseSchema {
  reports: AnalysisReport[];
  audits: AuditLog[];
  users: UserRecord[];
  resumes: ResumeRecord[];
  emails: EmailLogRecord[];
  payments: PaymentRecord[];
}

// Ensure database file and directories exist
function initDb() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  const defaultData: DatabaseSchema = { 
    reports: [], 
    audits: [],
    users: [],
    resumes: [],
    emails: [],
    payments: []
  };

  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2), "utf-8");
  } else {
    try {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(data);
      let updated = false;
      
      // Ensure all arrays exist for model migration safety
      if (!parsed.reports) { parsed.reports = []; updated = true; }
      if (!parsed.audits) { parsed.audits = []; updated = true; }
      if (!parsed.users) { parsed.users = []; updated = true; }
      if (!parsed.resumes) { parsed.resumes = []; updated = true; }
      if (!parsed.emails) { parsed.emails = []; updated = true; }
      if (!parsed.payments) { parsed.payments = []; updated = true; }

      // Seed standard administrator if not created
      const adminExists = parsed.users.some((u: any) => u.email.toLowerCase() === "admin@resumescorer.com");
      if (!adminExists) {
        parsed.users.push({
          email: "admin@resumescorer.com",
          fullName: "Administrator Director",
          role: "admin",
          passwordHash: "admin123", // Simple hash for demo login
          subscriptionType: "jarvis",
          isVerified: true,
          createdAt: new Date().toISOString(),
          status: "active"
        });
        updated = true;
      }

      if (updated) {
        fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), "utf-8");
      }
    } catch (e) {
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2), "utf-8");
    }
  }
}

initDb();

// Database Helper functions
function readDb(): DatabaseSchema {
  try {
    const data = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(data);
  } catch (e) {
    return { reports: [], audits: [], users: [], resumes: [], emails: [], payments: [] };
  }
}

function writeDb(data: DatabaseSchema) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (e) {
    console.error("Failed to write database: ", e);
  }
}

// Add an audit log entry
function addAudit(userEmail: string, action: string, details: string) {
  const db = readDb();
  const log: AuditLog = {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    userEmail: userEmail || "anonymous@resumescorer.com",
    action,
    details,
    createdAt: new Date().toISOString(),
  };
  db.audits.unshift(log);
  // Keep audit log to a sensible length (last 500)
  if (db.audits.length > 500) {
    db.audits = db.audits.slice(0, 500);
  }
  writeDb(db);
}

// Gemini Response Schema Definition
const resumeResponseSchema = {
  type: Type.OBJECT,
  properties: {
    overallScore: { type: Type.INTEGER, description: "Overall quality rating from 0 to 100" },
    candidateName: { type: Type.STRING, description: "Extracted candidate name, or 'Candidate' if not found" },
    candidateEmail: { type: Type.STRING, description: "Extracted email address or empty string" },
    candidatePhone: { type: Type.STRING, description: "Extracted phone number or empty string" },
    scores: {
      type: Type.OBJECT,
      properties: {
        structure: { type: Type.INTEGER, description: "Formatting, page count, styling score (0-100)" },
        atsCompatibility: { type: Type.INTEGER, description: "Section titles standardness, tables/charts usage score (0-100)" },
        skillsRelevance: { type: Type.INTEGER, description: "Tech stack clarity, modern toolsets score (0-100)" },
        workExperience: { type: Type.INTEGER, description: "Quantifiable metrics, STAR format description score (0-100)" },
        education: { type: Type.INTEGER, description: "Degrees, GPA optionally, details layout score (0-100)" },
        projects: { type: Type.INTEGER, description: "Github, live link, technology utilization details score (0-100)" },
        keywordsOptimization: { type: Type.INTEGER, description: "Relevant sector-specific keywords match score (0-100)" },
        professionalism: { type: Type.INTEGER, description: "Grammar, spelling, active tone score (0-100)" },
      },
      required: ["structure", "atsCompatibility", "skillsRelevance", "workExperience", "education", "projects", "keywordsOptimization", "professionalism"]
    },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3-5 key achievements or structural strengths" },
    weaknesses: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3-5 major pain points or formatting errors" },
    missingSections: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Standard sections like Summary, core skills, projects, certifications missing or inadequate" },
    sectionsFeedback: {
      type: Type.OBJECT,
      properties: {
        structure: { type: Type.STRING, description: "How to improve layout, space density, font scaling" },
        atsCompatibility: { type: Type.STRING, description: "Standardizing header text, removing non-standard elements" },
        skillsRelevance: { type: Type.STRING, description: "Regrouping skills or upgrading them for latest trends" },
        workExperience: { type: Type.STRING, description: "How to inject action verbs and STAR metrics" },
        education: { type: Type.STRING, description: "Improving degrees placement, coursework relevance" },
        projects: { type: Type.STRING, description: "Adding role detail, stack list, and direct links" },
        keywordsOptimization: { type: Type.STRING, description: "High-yield industry terms to integrate" },
        professionalism: { type: Type.STRING, description: "Refining vocabulary and general presentation" },
      },
      required: ["structure", "atsCompatibility", "skillsRelevance", "workExperience", "education", "projects", "keywordsOptimization", "professionalism"]
    },
    recommendedKeywords: { type: Type.ARRAY, items: { type: Type.STRING }, description: "6-10 ideal ATS search terms matching this candidate's target profile" },
    actionableSuggestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Top 3 highest priority step-by-step changes for maximum immediate score boost" },
    resumeRewrites: {
      type: Type.OBJECT,
      properties: {
        summary: {
          type: Type.OBJECT,
          properties: {
            original: { type: Type.STRING, description: "Detected summary or blank" },
            suggested: { type: Type.STRING, description: "High impact suggestion" },
            explanation: { type: Type.STRING, description: "Action verb or metrics correction explanation" }
          },
          required: ["original", "suggested", "explanation"]
        },
        headline: {
          type: Type.OBJECT,
          properties: {
            original: { type: Type.STRING, description: "Detected headline/title or blank" },
            suggested: { type: Type.STRING, description: "High impact, standardized title suggestion" },
            explanation: { type: Type.STRING, description: "Reason why it positions better" }
          },
          required: ["original", "suggested", "explanation"]
        },
        bulletPoints: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              original: { type: Type.STRING, description: "A weak bullet point from the resume" },
              suggested: { type: Type.STRING, description: "Rewritten with strong verb + metric + business result (STAR framework)" },
              context: { type: Type.STRING, description: "Why the rewritten version is better" }
            },
            required: ["original", "suggested", "context"]
          },
          description: "2-3 rewritten bullet points from work experience"
        }
      },
      required: ["summary", "headline", "bulletPoints"]
    },
    extractedText: { type: Type.STRING, description: "Clean plain-text transcription of the resume, formatted nicely for rendering on a screen" }
  },
  required: [
    "overallScore", "candidateName", "candidateEmail", "candidatePhone", "scores",
    "strengths", "weaknesses", "missingSections", "sectionsFeedback",
    "recommendedKeywords", "actionableSuggestions", "resumeRewrites", "extractedText"
  ]
};

// --- AUTHENTICATION API ---
app.post("/api/login", (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  const role = email.toLowerCase() === "admin@resumescorer.com" ? "admin" : "user";
  addAudit(email, "Login", `User signed in successfully as ${role}`);
  return res.json({ email, role });
});

// --- AUTOMATED EMAIL NOTIFICATION DISPATCHER ---
function sendEmailNotification(type: "registration" | "login", userData: { email: string; fullName: string; status: string; subscriptionType?: string }) {
  const db = readDb();
  const timestamp = new Date().toLocaleString();
  
  let subject = "";
  let body = "";

  if (type === "registration") {
    subject = `[Admin Alert] New User Account Registered: ${userData.fullName}`;
    body = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; padding: 24px; background-color: #0f172a; color: #f8fafc; border: 1px solid #334155;">
        <h2 style="color: #a78bfa; margin-top: 0;">New Account Created</h2>
        <p style="color: #cbd5e1; font-size: 14px;">A new candidate has successfully registered on the AI Resume Career System SaaS platform.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0; color: #cbd5e1; font-size: 13px;">
          <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 10px 0; font-weight: bold; width: 140px;">Candidate Name:</td><td style="padding: 10px 0;">${userData.fullName}</td></tr>
          <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 10px 0; font-weight: bold;">Email Address:</td><td style="padding: 10px 0; font-style: italic; color: #a78bfa;">${userData.email}</td></tr>
          <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 10px 0; font-weight: bold;">Signup Time:</td><td style="padding: 10px 0;">${timestamp}</td></tr>
          <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 10px 0; font-weight: bold;">Account Status:</td><td style="padding: 10px 0;"><span style="background-color: #064e3b; color: #34d399; padding: 3px 8px; border-radius: 4px; font-weight: bold; font-size: 11px;">${userData.status.toUpperCase()}</span></td></tr>
          <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 10px 0; font-weight: bold;">Subscription Tier:</td><td style="padding: 10px 0; font-weight: bold; color: #e2e8f0;">FREE PLAN</td></tr>
        </table>
        <p style="color: #64748b; font-size: 11px; border-top: 1px solid #334155; padding-top: 15px; margin-bottom: 0;">
          This is an automated administrative notification dispatched by the core secure control node of AI Resume Career System.
        </p>
      </div>
    `;
  } else {
    subject = `[Admin Alert] Security Login Notification: ${userData.fullName}`;
    body = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; padding: 24px; background-color: #0f172a; color: #f8fafc; border: 1px solid #334155;">
        <h2 style="color: #38bdf8; margin-top: 0;">User Account Logged In</h2>
        <p style="color: #cbd5e1; font-size: 14px;">A user has successfully signed in to the AI Resume Career System platform.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0; color: #cbd5e1; font-size: 13px;">
          <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 10px 0; font-weight: bold; width: 140px;">Candidate Name:</td><td style="padding: 10px 0;">${userData.fullName}</td></tr>
          <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 10px 0; font-weight: bold;">Email Address:</td><td style="padding: 10px 0;">${userData.email}</td></tr>
          <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 10px 0; font-weight: bold;">Login Time:</td><td style="padding: 10px 0;">${timestamp}</td></tr>
          <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 10px 0; font-weight: bold;">Account Status:</td><td style="padding: 10px 0;"><span style="background-color: #064e3b; color: #34d399; padding: 3px 8px; border-radius: 4px; font-weight: bold; font-size: 11px;">${userData.status.toUpperCase()}</span></td></tr>
          <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 10px 0; font-weight: bold;">Subscription Tier:</td><td style="padding: 10px 0; font-weight: bold; color: #38bdf8; text-transform: uppercase;">${userData.subscriptionType || "free"} PLAN</td></tr>
        </table>
        <p style="color: #64748b; font-size: 11px; border-top: 1px solid #334155; padding-top: 15px; margin-bottom: 0;">
          This security log has been recorded by the control plane and dispatched directly to the admin@resumescorer.com mailbox.
        </p>
      </div>
    `;
  }

  const logEntry: EmailLogRecord = {
    id: `email_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    to: "admin@resumescorer.com",
    subject,
    body,
    sentAt: new Date().toISOString(),
    type
  };

  db.emails = db.emails || [];
  db.emails.unshift(logEntry);
  writeDb(db);
}

// --- AUTHENTICATION APIS (SaaS COMPLIANT) ---

app.post("/api/auth/register", (req, res) => {
  const { email, password, fullName } = req.body;
  if (!email || !password || !fullName) {
    return res.status(400).json({ error: "Full Name, Email and Password are required." });
  }

  const db = readDb();
  const exists = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (exists) {
    return res.status(400).json({ error: "An account with this email address already exists." });
  }

  const newUser: UserRecord = {
    email: email.trim().toLowerCase(),
    fullName: fullName.trim(),
    role: "user",
    passwordHash: password, // Simple pass storage for simulation workspace
    subscriptionType: "free",
    isVerified: false,
    createdAt: new Date().toISOString(),
    status: "active"
  };

  db.users.push(newUser);
  writeDb(db);

  addAudit(newUser.email, "Register", `Successfully registered user account: ${newUser.fullName}`);
  sendEmailNotification("registration", newUser);

  return res.json({
    email: newUser.email,
    role: newUser.role,
    fullName: newUser.fullName,
    subscriptionType: newUser.subscriptionType,
    isVerified: newUser.isVerified,
    status: newUser.status,
    scansCount: 0,
    resumesCount: 0
  });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const db = readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  
  if (!user) {
    return res.status(401).json({ error: "Invalid email credentials. Please check your spelling or register." });
  }

  if (user.status === "suspended") {
    return res.status(403).json({ error: "Your account is currently suspended. Please contact admin@resumescorer.com." });
  }

  if (user.passwordHash !== password) {
    return res.status(401).json({ error: "Incorrect password. Please try again or use Forgot Password." });
  }

  const scansCount = db.reports.filter((r) => r.userEmail.toLowerCase() === user.email.toLowerCase()).length;
  const resumesCount = db.resumes.filter((r) => r.userEmail.toLowerCase() === user.email.toLowerCase()).length;

  addAudit(user.email, "Login", `Successfully established secure session for ${user.fullName}`);
  sendEmailNotification("login", user);

  return res.json({
    email: user.email,
    role: user.role,
    fullName: user.fullName,
    subscriptionType: user.subscriptionType,
    isVerified: user.isVerified,
    status: user.status,
    scansCount,
    resumesCount,
    token: `fake-jwt-token-${Math.random().toString(36).substr(2, 9)}`
  });
});

app.post("/api/auth/forgot-password", (req, res) => {
  const { email, newPassword } = req.body;
  if (!email || !newPassword) {
    return res.status(400).json({ error: "Email and new password are required." });
  }

  const db = readDb();
  const userIndex = db.users.findIndex((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  
  if (userIndex === -1) {
    return res.status(404).json({ error: "No user account was found under this email address." });
  }

  db.users[userIndex].passwordHash = newPassword;
  writeDb(db);

  addAudit(email, "Reset Password", "User successfully reset their profile password.");
  return res.json({ success: true, message: "Your password has been reset successfully. You may now log in." });
});

app.post("/api/auth/verify-email", (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required to verify account state." });
  }

  const db = readDb();
  const userIndex = db.users.findIndex((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  
  if (userIndex === -1) {
    return res.status(404).json({ error: "User profile not found." });
  }

  db.users[userIndex].isVerified = true;
  writeDb(db);

  addAudit(email, "Verify Email", "Account verification completed successfully.");
  return res.json({ success: true, message: "Your email has been verified successfully!" });
});

app.post("/api/auth/google", (req, res) => {
  const { email, fullName } = req.body;
  if (!email || !fullName) {
    return res.status(400).json({ error: "Email and full name are required from social login." });
  }

  const db = readDb();
  let user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());

  if (!user) {
    user = {
      email: email.trim().toLowerCase(),
      fullName: fullName.trim(),
      role: "user",
      passwordHash: Math.random().toString(36).substr(2, 10), // Random password block
      subscriptionType: "free",
      isVerified: true, // Google accounts automatically verified
      createdAt: new Date().toISOString(),
      status: "active"
    };
    db.users.push(user);
    writeDb(db);
    addAudit(user.email, "Google Register", `New social signup: ${user.fullName}`);
    sendEmailNotification("registration", user);
  } else {
    if (user.status === "suspended") {
      return res.status(403).json({ error: "Your social account is suspended. Please contact admin@resumescorer.com." });
    }
    addAudit(user.email, "Google Login", `Standard social login session initialized: ${user.fullName}`);
    sendEmailNotification("login", user);
  }

  const scansCount = db.reports.filter((r) => r.userEmail.toLowerCase() === user.email.toLowerCase()).length;
  const resumesCount = db.resumes.filter((r) => r.userEmail.toLowerCase() === user.email.toLowerCase()).length;

  return res.json({
    email: user.email,
    role: user.role,
    fullName: user.fullName,
    subscriptionType: user.subscriptionType,
    isVerified: user.isVerified,
    status: user.status,
    scansCount,
    resumesCount,
    token: `fake-google-jwt-${Math.random().toString(36).substr(2, 9)}`
  });
});

// Backward compatible fallback legacy login
app.post("/api/login", (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  const db = readDb();
  let user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  
  if (!user) {
    const role = email.toLowerCase() === "admin@resumescorer.com" ? "admin" : "user";
    user = {
      email: email.trim().toLowerCase(),
      fullName: email.split("@")[0],
      role,
      passwordHash: "welcome123",
      subscriptionType: role === "admin" ? "jarvis" : "free",
      isVerified: true,
      createdAt: new Date().toISOString(),
      status: "active"
    };
    db.users.push(user);
    writeDb(db);
    sendEmailNotification("registration", user);
  }

  const scansCount = db.reports.filter((r) => r.userEmail.toLowerCase() === user.email.toLowerCase()).length;
  const resumesCount = db.resumes.filter((r) => r.userEmail.toLowerCase() === user.email.toLowerCase()).length;

  addAudit(email, "Login", `Legacy Session established for role: ${user.role}`);
  sendEmailNotification("login", user);

  return res.json({
    email: user.email,
    role: user.role,
    fullName: user.fullName,
    subscriptionType: user.subscriptionType,
    isVerified: user.isVerified,
    status: user.status,
    scansCount,
    resumesCount
  });
});

// --- ADMIN CONTROL APIS ---

app.get("/api/admin/users", (req, res) => {
  const adminEmail = req.headers["x-admin-email"] as string;
  if (!adminEmail || adminEmail.toLowerCase() !== "admin@resumescorer.com") {
    return res.status(403).json({ error: "Forbidden: Administrators only" });
  }

  const db = readDb();
  return res.json(db.users);
});

app.post("/api/admin/users/:email/subscription", (req, res) => {
  const adminEmail = req.body.adminEmail || (req.headers["x-admin-email"] as string);
  const { email } = req.params;
  const { subscriptionType } = req.body;

  if (!adminEmail || adminEmail.toLowerCase() !== "admin@resumescorer.com") {
    return res.status(403).json({ error: "Forbidden: Administrators only" });
  }

  const db = readDb();
  const userIndex = db.users.findIndex((u) => u.email.toLowerCase() === email.toLowerCase());
  
  if (userIndex === -1) {
    return res.status(404).json({ error: "User profile not found." });
  }

  const oldSub = db.users[userIndex].subscriptionType;
  db.users[userIndex].subscriptionType = subscriptionType;
  writeDb(db);

  addAudit(adminEmail, "Change Subscription", `Upgraded user ${email} from ${oldSub} to ${subscriptionType}`);
  return res.json({ success: true, message: `Subscription changed to ${subscriptionType}` });
});

app.post("/api/admin/users/:email/status", (req, res) => {
  const adminEmail = req.body.adminEmail || (req.headers["x-admin-email"] as string);
  const { email } = req.params;
  const { status } = req.body; // "active" | "suspended"

  if (!adminEmail || adminEmail.toLowerCase() !== "admin@resumescorer.com") {
    return res.status(403).json({ error: "Forbidden: Administrators only" });
  }

  const db = readDb();
  const userIndex = db.users.findIndex((u) => u.email.toLowerCase() === email.toLowerCase());
  
  if (userIndex === -1) {
    return res.status(404).json({ error: "User profile not found" });
  }

  db.users[userIndex].status = status;
  writeDb(db);

  addAudit(adminEmail, "Change Status", `Modified user ${email} status to ${status}`);
  return res.json({ success: true, message: `Account status successfully set to ${status}` });
});

app.get("/api/admin/emails", (req, res) => {
  const adminEmail = req.headers["x-admin-email"] as string;
  if (!adminEmail || adminEmail.toLowerCase() !== "admin@resumescorer.com") {
    return res.status(403).json({ error: "Forbidden: Administrators only" });
  }

  const db = readDb();
  return res.json(db.emails || []);
});

// --- PAYMENT INTEGRATIONS (STRIPE & RAZORPAY) ---

app.post("/api/payments/checkout", (req, res) => {
  const { email, plan, gateway } = req.body;
  if (!email || !plan || !gateway) {
    return res.status(400).json({ error: "Email, plan, and gateway selector are required." });
  }

  const db = readDb();
  const userIndex = db.users.findIndex((u) => u.email.toLowerCase() === email.toLowerCase());
  
  if (userIndex === -1) {
    return res.status(404).json({ error: "User account not found." });
  }

  const amount = plan === "pro" ? 1900 : 4900; // In standard fractional currency blocks ($19, $49)
  const transactionId = `${gateway.substring(0, 3).toUpperCase()}_TX_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

  // Save Transaction
  const payment: PaymentRecord = {
    id: `pay_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    userEmail: email.toLowerCase(),
    amount,
    currency: "USD",
    plan,
    gateway,
    status: "success",
    createdAt: new Date().toISOString(),
    transactionId
  };

  db.payments = db.payments || [];
  db.payments.unshift(payment);

  // Upgrade the user subscription level instantly
  db.users[userIndex].subscriptionType = plan;
  writeDb(db);

  addAudit(email, "Payment Checkout", `Purchased subscription plan: ${plan.toUpperCase()} using ${gateway.toUpperCase()}`);
  return res.json({
    success: true,
    message: `Payment processed successfully via ${gateway.toUpperCase()}. Welcome to ${plan.toUpperCase()}!`,
    transactionId,
    amount,
    subscriptionType: plan
  });
});

app.get("/api/payments/history", (req, res) => {
  const { email } = req.query;
  if (!email) {
    return res.status(400).json({ error: "User email parameter is required" });
  }

  const db = readDb();
  const userPayments = (db.payments || []).filter((p) => p.userEmail.toLowerCase() === (email as string).toLowerCase());
  return res.json(userPayments);
});

// --- VISUAL RESUME BUILDER CRUD ENDPOINTS ---

app.get("/api/resumes", (req, res) => {
  const { email } = req.query;
  if (!email) {
    return res.status(400).json({ error: "Email query param is required." });
  }

  const db = readDb();
  const list = (db.resumes || []).filter((r) => r.userEmail.toLowerCase() === (email as string).toLowerCase());
  return res.json(list);
});

app.post("/api/resumes", (req, res) => {
  const resumeData = req.body;
  const { id, userEmail, fullName } = resumeData;

  if (!userEmail) {
    return res.status(400).json({ error: "User Email key is required to bind resume data model." });
  }

  const db = readDb();
  db.resumes = db.resumes || [];

  // Saved template count limits removed so any user can save arbitrary resumes!
  const index = db.resumes.findIndex((r) => r.id === id);
  const now = new Date().toISOString();

  let savedRecord: ResumeRecord;

  if (index !== -1) {
    // Update existing
    savedRecord = {
      ...db.resumes[index],
      ...resumeData,
      updatedAt: now
    };
    db.resumes[index] = savedRecord;
    addAudit(userEmail, "Update Resume", `Edited built resume "${fullName}"`);
  } else {
    // Create new
    const newId = `resume_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    savedRecord = {
      ...resumeData,
      id: newId,
      createdAt: now,
      updatedAt: now
    };
    db.resumes.push(savedRecord);
    addAudit(userEmail, "Create Resume", `Built new custom resume "${fullName}" using template "${resumeData.templateId || "professional"}"`);
  }

  writeDb(db);
  return res.json(savedRecord);
});

app.delete("/api/resumes/:id", (req, res) => {
  const { id } = req.params;
  const userEmail = req.headers["x-user-email"] as string;

  if (!userEmail) {
    return res.status(400).json({ error: "User authentication email is required." });
  }

  const db = readDb();
  db.resumes = db.resumes || [];
  const index = db.resumes.findIndex((r) => r.id === id);

  if (index === -1) {
    return res.status(404).json({ error: "Resume record not found." });
  }

  const resume = db.resumes[index];
  if (resume.userEmail.toLowerCase() !== userEmail.toLowerCase()) {
    return res.status(403).json({ error: "Forbidden: You do not own this resume." });
  }

  db.resumes.splice(index, 1);
  writeDb(db);

  addAudit(userEmail, "Delete Resume", `Deleted built resume ${id} ("${resume.fullName}")`);
  return res.json({ success: true, message: "Resume deleted successfully." });
});

// --- AI ASSISTANTS & CAREER SUITE (GEMINI POWERED) ---

app.post("/api/ai/cover-letter", async (req, res) => {
  const { userEmail, jobTitle, company, resumeSummary, companyDetails } = req.body;
  if (!userEmail || !jobTitle || !company) {
    return res.status(400).json({ error: "Job title, Company, and User Email are required." });
  }

  try {
    const prompt = `
      You are an elite, highly professional career consultant writing high-impact cover letters.
      Write a compelling, custom tailored cover letter for:
      - Position: ${jobTitle}
      - Company: ${company}
      - Core credentials: ${resumeSummary || "Standard candidate CV summaries with high motivation."}
      - Extra company details: ${companyDetails || "None provided"}

      Use a modern, professional, persuasive tone. Focus on strong action verbs, quantifiable achievements, and clear enthusiasm for the team. Keep the output fully written as a clean copy-pasteable text block with formal placeholders.
    `;

    const modelResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt
    });

    const coverLetterText = modelResponse.text || "Failed to generate Cover letter text.";
    addAudit(userEmail, "Generate Cover Letter", `Generated tailored cover letter for ${jobTitle} at ${company}`);
    return res.json({ coverLetter: coverLetterText });
  } catch (err: any) {
    console.error("AI Cover Letter generation err:", err);
    return res.status(500).json({ error: `Consultant API failure: ${err.message}` });
  }
});

app.post("/api/ai/interview-prep", async (req, res) => {
  const { userEmail, jobTitle, company, skillsText } = req.body;
  if (!userEmail || !jobTitle) {
    return res.status(400).json({ error: "Job Title and User Email are required." });
  }

  try {
    const prompt = `
      You are an expert technical recruiter preparing candidates for interviewing loops.
      Create 5 deep interview preparation questions and expert STAR answers specifically for:
      - Target Role: ${jobTitle}
      ${company ? `- Company Context: ${company}` : ""}
      ${skillsText ? `- Candidate Core Skills: ${skillsText}` : ""}

      Structure the response as clean Markdown containing Q&A, and give the user tactical tips to stand out under pressure.
    `;

    const modelResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt
    });

    const markdownText = modelResponse.text || "Interview preparation layout empty.";
    addAudit(userEmail, "Generate Interview Prep", `Created mock interview loop for ${jobTitle}`);
    return res.json({ prepTemplate: markdownText });
  } catch (err: any) {
    console.error("AI Interview prep err:", err);
    return res.status(500).json({ error: `Recitation error: ${err.message}` });
  }
});

app.post("/api/ai/job-matches", async (req, res) => {
  const { userEmail, resumeText, locationInterest } = req.body;
  if (!userEmail || !resumeText) {
    return res.status(400).json({ error: "Resume details text is required to run predictive matching." });
  }

  try {
    const prompt = `
      Analyzing this candidate resume, propose 4 strategic, high-match Job roles and general career alignment forecasts:
      - Location / Workspace Preferences: ${locationInterest || "Remote & Hybrid / Global Offices"}
      - Resume Context:
      ${resumeText.substring(0, 4000)}

      Format the output as clean list with:
      1. Job Title & Match Score percentage
      2. Key reasons for match
      3. Up-skilling recommendation or certifications to land it.
    `;

    const modelResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt
    });

    addAudit(userEmail, "Analyze Job Matches", "Generated dynamic job matches via Gemini.");
    return res.json({ recommendations: modelResponse.text || "No recommendations generated." });
  } catch (err: any) {
    console.error("AI Job matches err:", err);
    return res.status(500).json({ error: `Matching failure: ${err.message}` });
  }
});

app.post("/api/ai/career-assistant", async (req, res) => {
  const { userEmail, messages } = req.body;
  if (!userEmail || !messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Invalid assistant chat parameters." });
  }

  try {
    // Collect last 10 messages for context
    const chatContext = messages.map(m => `${m.role === 'user' ? 'Candidate' : 'JARVIS AI'}: ${m.content}`).join("\n");
    const prompt = `
      You are JARVIS, an ultra-advanced holographic conversational AI coach inside the AI Resume Career System.
      You help candidates with salary negotiations, CV structural layouts, skill mastery pathways, and confidence training.
      Speak with polished charisma, technical clarity, and extremely supportive futuristic intelligence. Keep answers practical, specific, and structured.

      Here is the conversion history:
      ${chatContext}

      JARVIS AI:`;

    const modelResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt
    });

    return res.json({ reply: modelResponse.text || "JARVIS is offline." });
  } catch (err: any) {
    console.error("JARVIS chat error:", err);
    return res.status(500).json({ error: `JARVIS comms disrupted: ${err.message}` });
  }
});

// --- REMOVE REPORT (ADMIN ONLY) ---
app.delete("/api/admin/report/:id", (req, res) => {
  const { id } = req.params;
  const adminEmail = req.headers["x-admin-email"] as string;

  if (adminEmail !== "admin@resumescorer.com") {
    return res.status(403).json({ error: "Forbidden: Admins only" });
  }

  const db = readDb();
  const index = db.reports.findIndex((r) => r.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Report not found" });
  }

  const removed = db.reports[index];
  db.reports.splice(index, 1);
  writeDb(db);

  addAudit(
    adminEmail,
    "Delete Report",
    `Deleted report ${id} for resume "${removed.fileName}" (${removed.userEmail})`
  );

  return res.json({ success: true, message: "Report deleted successfully" });
});

// --- REMOVE REPORT (USER OWNED) ---
app.delete("/api/reports/:id", (req, res) => {
  const { id } = req.params;
  const userEmail = req.headers["x-user-email"] as string;

  if (!userEmail) {
    return res.status(400).json({ error: "User email is required in x-user-email header" });
  }

  const db = readDb();
  const index = db.reports.findIndex((r) => r.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Report not found" });
  }

  const report = db.reports[index];
  
  // Guard clause checking ownership
  if (report.userEmail.toLowerCase() !== userEmail.toLowerCase()) {
    return res.status(403).json({ error: "Forbidden: You are not authorized to delete this report" });
  }

  db.reports.splice(index, 1);
  writeDb(db);

  addAudit(
    userEmail,
    "Delete Own Report",
    `Deleted user report ${id} for resume "${report.fileName}"`
  );

  return res.json({ success: true, message: "Report deleted successfully" });
});

// --- FETCH AUDIT LOGS (ADMIN ONLY) ---
app.get("/api/admin/audits", (req, res) => {
  const adminEmail = req.headers["x-admin-email"] as string;
  if (adminEmail !== "admin@resumescorer.com") {
    return res.status(403).json({ error: "Forbidden: Admins only" });
  }

  const db = readDb();
  return res.json(db.audits);
});

// --- FETCH ALL CUSTOM REPORTS FOR USER OR ADMIN ---
app.get("/api/reports", (req, res) => {
  const { email } = req.query;
  if (!email) {
    return res.status(400).json({ error: "Email query param is required" });
  }

  const db = readDb();
  if (email === "admin@resumescorer.com") {
    return res.json(db.reports);
  } else {
    const userReports = db.reports.filter(
      (r) => r.userEmail?.toLowerCase() === (email as string).toLowerCase()
    );
    return res.json(userReports);
  }
});

// --- ANALYZE RESUME VIA GEMINI ---
app.post("/api/analyze", async (req, res) => {
  const { fileBase64, fileName, mimeType, userEmail } = req.body;
  
  if (!fileBase64) {
    return res.status(400).json({ error: "No resume data received." });
  }

  const activeEmail = userEmail || "anonymous@resumescorer.com";

  // Subscription plan scan limit check
  const db = readDb();
  const targetUser = db.users.find(u => u.email.toLowerCase() === activeEmail.toLowerCase());
  const subscription = targetUser?.subscriptionType || "free";
  const userScans = db.reports.filter(r => r.userEmail.toLowerCase() === activeEmail.toLowerCase());

  if (subscription === "free" && userScans.length >= 3) {
    addAudit(activeEmail, "Analysis Blocked", "Scan limit reached (3/3) on FREE plan");
    return res.status(403).json({
      error: "Usage Limit Reached: The Free Plan is limited to a maximum of 3 resume scans. Please upgrade to Pro or JARVIS Plan to unlock unlimited scans!"
    });
  }

  try {
    const isPdf = mimeType === "application/pdf";
    const isDocx = mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || fileName.endsWith(".docx");
    const isTxt = mimeType === "text/plain" || fileName.endsWith(".txt");
    const isImage = mimeType?.startsWith("image/") || ["png", "jpg", "jpeg", "webp", "gif"].includes(fileName.split(".").pop()?.toLowerCase() || "");

    // We build the standard inlineData block for Gemini to consume directly.
    let contentPart: any;
    if (isPdf) {
      contentPart = {
        inlineData: {
          data: fileBase64,
          mimeType: "application/pdf"
        }
      };
    } else if (isImage) {
      // Direct pass for multimodal image inspection
      contentPart = {
        inlineData: {
          data: fileBase64,
          mimeType: mimeType || "image/png"
        }
      };
    } else {
      // Create a nice text part for txt or other file formats
      const dataBuffer = Buffer.from(fileBase64, "base64");
      const textContent = dataBuffer.toString("utf-8");
      contentPart = {
        text: `Here is the user's resume content:\n\n${textContent}`
      };
    }

    const instruction = `
You are an expert executive recruiter and expert Applicant Tracking Systems (ATS) analyzer.
Analyze the provided resume document and return a detailed feedback report as complete JSON structure.

Analyze and score the resume thoroughly based on high-standard corporate HR processes.
Provide highly relevant, specific feedback details tailored to the contents. Never use generic empty suggestions.
For "resumeRewrites", extract actual summary/headlines or weak bullet points from the experience section and improve them significantly.
If the summary or headline are empty, output empty string under "original" and suggest highly industry-specific ones under "suggested".
Always extract the full plain-text of the resume under "extractedText", preserving paragraph breaks, alignment, and headings so it renders beautifully in a clean reader interface.
`;

    addAudit(activeEmail, "Analysis Started", `Started analyzing resume: ${fileName}`);

    // Call Gemini 3.5 Flash server-side using the google/genai package
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        contentPart,
        { text: "Perform a comprehensive resume scoring analysis." }
      ],
      config: {
        systemInstruction: instruction,
        responseMimeType: "application/json",
        responseSchema: resumeResponseSchema,
        temperature: 0.2, // low temperature for consistent and precise analytical scoring
      }
    });

    const reportText = response.text || "{}";
    const parsedReport = JSON.parse(reportText);

    // Build the completed analysis report
    const report: AnalysisReport = {
      id: `report_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      fileName,
      userEmail: activeEmail,
      createdAt: new Date().toISOString(),
      fileBase64,
      mimeType,
      ...parsedReport
    };

    // Save report to file database
    const db = readDb();
    db.reports.unshift(report);
    writeDb(db);

    addAudit(
      activeEmail,
      "Analysis Completed",
      `Analyzed resume: ${fileName} - Rating: ${report.overallScore}/100`
    );

    return res.json(report);
  } catch (error: any) {
    console.error("Resume analysis failed:", error);
    addAudit(activeEmail, "Analysis Failed", `Error processing resume: ${error.message || error}`);
    return res.status(500).json({
      error: "AI Resume Analysis failed to complete. Please try again with a valid resume.",
      details: error.message || String(error)
    });
  }
});

// --- START SERVER AND BIND BROWSER DEV SERVER ---
async function startServer() {
  // Vite Integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Standard Production Build serving
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Resume Scorer running on port ${PORT}`);
  });
}

startServer();
