export interface User {
  email: string;
  role: "user" | "admin";
  fullName?: string;
  subscriptionType: "free" | "pro" | "jarvis";
  isVerified: boolean;
  createdAt: string;
  status: "active" | "suspended";
  scansCount: number;
  resumesCount: number;
}

export interface Scores {
  structure: number;
  atsCompatibility: number;
  skillsRelevance: number;
  workExperience: number;
  education: number;
  projects: number;
  keywordsOptimization: number;
  professionalism: number;
}

export interface SectionsFeedback {
  structure: string;
  atsCompatibility: string;
  skillsRelevance: string;
  workExperience: string;
  education: string;
  projects: string;
  keywordsOptimization: string;
  professionalism: string;
}

export interface BulletRewrite {
  original: string;
  suggested: string;
  context: string;
}

export interface TextRewrite {
  original: string;
  suggested: string;
  explanation: string;
}

export interface ResumeRewrites {
  summary: TextRewrite;
  headline: TextRewrite;
  bulletPoints: BulletRewrite[];
}

export interface AnalysisReport {
  id: string;
  fileName: string;
  userEmail: string;
  createdAt: string;
  fileBase64?: string;
  mimeType?: string;
  overallScore: number;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  scores: Scores;
  strengths: string[];
  weaknesses: string[];
  missingSections: string[];
  sectionsFeedback: SectionsFeedback;
  recommendedKeywords: string[];
  actionableSuggestions: string[];
  resumeRewrites: ResumeRewrites;
  extractedText: string;
}

export interface AuditLog {
  id: string;
  userEmail: string;
  action: string;
  details: string;
  createdAt: string;
}

// Visual Resume Builder Types
export interface WorkExperience {
  id: string;
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface Education {
  id: string;
  school: string;
  degree: string;
  field: string;
  graduationDate: string;
  gpa?: string;
}

export interface Project {
  id: string;
  title: string;
  techStack: string;
  description: string;
  github?: string;
  liveLink?: string;
}

export interface Resume {
  id: string;
  userEmail: string;
  fullName: string;
  profilePhoto: string;
  phone: string;
  email: string;
  address: string;
  linkedin?: string;
  portfolio?: string;
  careerSummary: string;
  experience: WorkExperience[];
  education: Education[];
  skills: string[];
  certifications: string[];
  projects: Project[];
  languages: string[];
  awards: string[];
  references: string;
  templateId: string; // "professional" | "executive" | "ats" | "modern" | "creative" | "futuristic" | "jarvis"
  createdAt: string;
  updatedAt: string;
}

// Automated Email Notifications System
export interface EmailLog {
  id: string;
  to: string;
  subject: string;
  body: string;
  sentAt: string;
  type: "registration" | "login" | "verification" | "reset";
}

// Payment Gateway Transaction History
export interface PaymentRecord {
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

