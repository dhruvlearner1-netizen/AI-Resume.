import React, { useState, useEffect } from "react";
import { User, AnalysisReport } from "./types";
import Navbar from "./components/Navbar";
import UploadSection from "./components/UploadSection";
import ScoreDashboard from "./components/ScoreDashboard";
import FeedbackDetails from "./components/FeedbackDetails";
import RewriteSuggestions from "./components/RewriteSuggestions";
import AdminPanel from "./components/AdminPanel";
import ReportSelector from "./components/ReportSelector";
import AtsPracticeChecklist from "./components/AtsPracticeChecklist";

// Dynamic SaaS Upgrade Modules imports
import AuthScreen from "./components/AuthScreen";
import PricingModal from "./components/PricingModal";
import ResumeBuilder from "./components/ResumeBuilder";
import CareerSuite from "./components/CareerSuite";

import {
  Sparkles,
  Award,
  BookOpen,
  ArrowRight,
  Sun,
  Moon,
  Users,
  Terminal,
  Shield,
  Download,
  Flame,
  FileCheck2,
  FileText,
  Clock,
  Briefcase,
  Layers,
  Search,
  CheckCircle2,
  Lock,
  ChevronDown,
  LogOut,
  RefreshCw,
  Trash2,
  X,
  AlertTriangle,
} from "lucide-react";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<"scorer" | "builder" | "suite">("scorer");

  // Core App states
  const [reports, setReports] = useState<AnalysisReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<AnalysisReport | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState<"analysis" | "rewrites">("analysis");
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [isRefreshingHistory, setIsRefreshingHistory] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Initialize theme and login session from localStorage
  useEffect(() => {
    // Force dark mode class initially for luxurious high-tech look
    document.documentElement.classList.add("dark");
    setTheme("dark");

    const savedUser = localStorage.getItem("resume_session_user");
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setUser(parsed);
        fetchUserHistory(parsed.email);
      } catch (e) {
        localStorage.removeItem("resume_session_user");
      }
    }
  }, []);

  const handleToggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const fetchUserHistory = async (email: string) => {
    try {
      setIsRefreshingHistory(true);
      const res = await fetch(`/api/reports?email=${encodeURIComponent(email)}`);
      if (res.ok) {
        const data = await res.json();
        setReports(data);
      }
    } catch (err) {
      console.error("Failed to load reports history:", err);
    } finally {
      setIsRefreshingHistory(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setReports([]);
    setSelectedReport(null);
    setIsAdminMode(false);
    localStorage.removeItem("resume_session_user");
  };

  const handleAnalyzeResume = async (payload: { fileBase64: string; fileName: string; mimeType: string }) => {
    if (!user) return;
    try {
      setIsAnalyzing(true);
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          userEmail: user.email,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "AI scanning failed to parse formatting.");
      }

      const report: AnalysisReport = await res.json();
      setSelectedReport(report);
      setReports((prev) => [report, ...prev]);
    } catch (err: any) {
      alert("Analysis failed: " + err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Download the original document loaded for parsing (e.g. Word/PDF document)
  const handleDownloadOriginalFile = () => {
    if (!selectedReport) return;
    const { fileBase64, mimeType, fileName, candidateName, candidateEmail, extractedText } = selectedReport;

    if (fileBase64) {
      try {
        const linkSource = `data:${mimeType || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};base64,${fileBase64}`;
        const downloadLink = document.createElement("a");
        downloadLink.href = linkSource;
        downloadLink.download = fileName || "resume.docx";
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        return;
      } catch (e) {
        console.error("Failed to recover base64 source document:", e);
      }
    }

    // High fidelity fallback: generate MS Word compatible .docx automatically with core resume structures
    const customContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Calibri', Arial, sans-serif; line-height: 1.5; color: #1e293b; padding: 25px; }
          h1 { color: #0f172a; font-size: 24pt; border-bottom: 2px solid #0f172a; padding-bottom: 5px; margin: 0 0 10px 0; }
          h2 { color: #1e3a8a; font-size: 14pt; margin-top: 25px; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 3px; text-transform: uppercase; }
          p { margin: 6px 0; font-size: 11pt; }
        </style>
      </head>
      <body>
        <h1>${candidateName || "Candidate Profile"}</h1>
        <p><strong>Email:</strong> ${candidateEmail || "Referenced Candidate Profile"}</p>
        <h2>Extracted Resume Summary Content</h2>
        <div style="white-space: pre-wrap; font-size: 11pt; line-height: 1.6;">
          ${(extractedText || "Professional Resume Details").replace(/\n/g, "<br/>")}
        </div>
      </body>
      </html>
    `;
    const blob = new Blob([customContent], { type: "application/msword;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const downloadLink = document.createElement("a");
    downloadLink.href = url;
    downloadLink.download = fileName ? (fileName.endsWith(".docx") || fileName.endsWith(".doc") ? fileName : fileName.replace(/\.[^/.]+$/, "") + ".docx") : "Parsed_Resume_Document.docx";
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(url);
  };

  // Trigger browser print interface which CSS @media overrides nicely to make beautiful saved PDFs
  const handleExportPDF = () => {
    if (!selectedReport) return;
    window.print();
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!user) return;
    if (!window.confirm("Are you absolutely sure you want to permanently delete this resume report? This action is irreversible.")) {
      return;
    }

    try {
      const res = await fetch(`/api/reports/${reportId}`, {
        method: "DELETE",
        headers: { "x-user-email": user.email }
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to delete the report");
      }

      setReports((prev) => prev.filter((r) => r.id !== reportId));
      if (selectedReport?.id === reportId) {
        setSelectedReport(null);
      }

      setNotification({
        message: "Analysis record has been deleted successfully.",
        type: "success"
      });
      setTimeout(() => {
        setNotification((curr) => curr?.message === "Analysis record has been deleted successfully." ? null : curr);
      }, 4000);
    } catch (err: any) {
      setNotification({
        message: `Failed to delete report: ${err.message}`,
        type: "error"
      });
      setTimeout(() => {
        setNotification((curr) => curr?.message.startsWith("Failed to delete report") ? null : curr);
      }, 5000);
    }
  };

  // --- RENDERING VIEWS ---
 
  // Logged Out Entrance View
  if (!user) {
    return (
      <AuthScreen
        onAuthSuccess={(sessionUser) => {
          setUser(sessionUser);
          localStorage.setItem("resume_session_user", JSON.stringify(sessionUser));
          fetchUserHistory(sessionUser.email);
          setNotification({
            message: "Credentials accepted. Welcoming you to your system dashboard!",
            type: "success"
          });
          setTimeout(() => setNotification(null), 4000);
        }}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  // Admin Panel Main View
  if (isAdminMode && user.role === "admin") {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 font-sans text-gray-900 dark:text-gray-100 transition-colors duration-200 pb-12">
        <Navbar
          user={user}
          onLogout={handleLogout}
          isAdminMode={isAdminMode}
          onToggleAdminView={setIsAdminMode}
          hasReports={reports.length > 0}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
          <AdminPanel
            adminEmail={user.email}
            onSelectReport={(rep) => {
              setSelectedReport(rep);
              setIsAdminMode(false); // Jump back to inspect this report in dashboard details
            }}
            onBackToApp={() => setIsAdminMode(false)}
          />
        </div>
      </div>
    );
  }

  // Standard Main Student/Candidate Dashboard View
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 font-sans text-gray-900 dark:text-gray-150 transition-colors duration-200 pb-16">
      {/* Navigation Headers */}
      <Navbar
        user={user}
        onLogout={handleLogout}
        isAdminMode={isAdminMode}
        onToggleAdminView={setIsAdminMode}
        hasReports={reports.length > 0}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* Module Switcher Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-850 p-4 rounded-xl mb-6 no-print text-left">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setWorkspaceTab("scorer")}
              className={`px-4 py-2.5 text-xs font-black tracking-wider uppercase rounded-xl transition cursor-pointer ${
                workspaceTab === "scorer"
                  ? "bg-violet-600 text-white shadow-md shadow-violet-500/10"
                  : "text-slate-505 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              🎯 AI Resume Scorer
            </button>
            <button
              onClick={() => setWorkspaceTab("builder")}
              className={`px-4 py-2.5 text-xs font-black tracking-wider uppercase rounded-xl transition cursor-pointer ${
                workspaceTab === "builder"
                  ? "bg-violet-600 text-white shadow-md shadow-violet-500/10"
                  : "text-slate-505 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              📄 AI Resume Builder
            </button>
            <button
              onClick={() => setWorkspaceTab("suite")}
              className={`px-4 py-2.5 text-xs font-black tracking-wider uppercase rounded-xl transition cursor-pointer ${
                workspaceTab === "suite"
                  ? "bg-violet-600 text-white shadow-md shadow-violet-500/10"
                  : "text-slate-505 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              🤖 JARVIS Career Suite
            </button>
          </div>

          <div className="flex items-center gap-2 font-bold text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Active plan: <strong className="text-violet-500 uppercase">{user.subscriptionType || "free"}</strong>
            </span>
            <button
              onClick={() => setIsPricingOpen(true)}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-[10px] font-black uppercase tracking-widest rounded-lg transition shrink-0 shadow cursor-pointer"
            >
              ★ Upgrade License
            </button>
          </div>
        </div>

        {/* Dynamic Workspace Container */}
        {workspaceTab === "scorer" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT RAIL COLUMN: File Uploaders, Quick profiles logins and previous catalogs (cols 4) */}
            <div className="lg:col-span-4 space-y-6 no-print">
              {/* Quick Profile Panel */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <div className="h-9 w-9 bg-violet-100 dark:bg-violet-955 text-violet-600 dark:text-violet-400 rounded-lg flex items-center justify-center shrink-0">
                    <Sun className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider leading-none">Scanning Profile</h3>
                    <span className="text-sm font-semibold text-gray-800 dark:text-gray-250 block truncate max-w-[200px] mt-1">
                      {user.email}
                    </span>
                  </div>
                </div>

                {/* Theme Settings togglers */}
                <div className="flex items-center justify-between border-t border-gray-100 dark:border-gray-850 pt-3 text-xs">
                  <span className="font-semibold text-gray-500 dark:text-gray-400">Visual Aesthetic</span>
                  <button
                    onClick={handleToggleTheme}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 dark:bg-gray-850 border border-gray-200 dark:border-gray-800 rounded-lg font-bold hover:text-violet-500 transition"
                  >
                    {theme === "light" ? (
                      <>
                        <Moon className="h-3.5 w-3.5 text-gray-500" />
                        Slate Dark
                      </>
                    ) : (
                      <>
                        <Sun className="h-3.5 w-3.5 text-amber-500 animate-spin" style={{ animationDuration: "12s" }} />
                        Cosmic Light
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Resume Uploaders Card */}
              <div className="upload-card-wrapper">
                <UploadSection
                  key={user.email}
                  onAnalyze={handleAnalyzeResume}
                  isAnalyzing={isAnalyzing}
                  userEmail={user.email}
                />
              </div>

              {/* Previous Report catalogs dropdown */}
              <ReportSelector
                reports={reports}
                selectedId={selectedReport?.id || null}
                onSelect={setSelectedReport}
                onDelete={handleDeleteReport}
              />
            </div>

            {/* RIGHT MAIN FORUM: Detailed Score sheets, categories radars, re-writes cards (cols 8) */}
            <div className="lg:col-span-8 print-full text-left">
              {selectedReport ? (
                <div className="space-y-6">
                  {/* Visual score status band */}
                  <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 print-full transition-colors duration-200">
                    <div className="flex items-start gap-3">
                      <div className="h-12 w-12 rounded-xl bg-violet-50 dark:bg-violet-955 flex items-center justify-center shrink-0">
                        <FileCheck2 className="h-6.5 w-6.5 text-violet-600 dark:text-violet-400" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500 tracking-wider">
                          Document compliance metrics
                        </span>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5">
                          <h2 
                            onClick={handleDownloadOriginalFile}
                            className="text-xl font-extrabold text-gray-900 dark:text-white leading-tight truncate pr-2 cursor-pointer hover:text-violet-600 dark:hover:text-violet-400 hover:underline flex items-center gap-1.5" 
                            title="Click to download original Word/PDF document"
                          >
                            <span>{selectedReport.fileName}</span>
                            <span className="text-[9px] uppercase font-mono font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded cursor-pointer self-center shadow-sm select-none hover:bg-blue-200">
                              Word File
                            </span>
                          </h2>
                        </div>
                        <span className="text-[10px] text-gray-400 dark:text-gray-500 font-medium block mt-0.5">
                          Analyzed on {new Date(selectedReport.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Actions (Export details, download pdf) */}
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full md:w-auto mt-2 md:mt-0 pt-3 md:pt-0 border-t border-gray-100 dark:border-gray-855 md:border-0 no-print">
                      <button
                        onClick={() => handleDeleteReport(selectedReport.id)}
                        className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 border border-red-250 dark:border-red-900/40 text-red-650 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-955/20 bg-transparent font-bold rounded-xl px-4.5 py-2.5 text-xs cursor-pointer transition-all duration-155"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete Resume
                      </button>
                      <button
                        onClick={handleExportPDF}
                        className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 bg-violet-600 hover:bg-violet-750 text-white font-bold rounded-xl px-4.5 py-2.5 text-xs shadow-md shadow-violet-500/10 cursor-pointer transition-all duration-150"
                      >
                        <Download className="h-4 w-4" />
                        Save Report (PDF)
                      </button>
                    </div>
                  </div>

                  {/* Dashboard Tabs Selectors */}
                  <div className="flex border-b border-gray-150 dark:border-gray-855 gap-2 no-print">
                    <button
                      onClick={() => setActiveTab("analysis")}
                      className={`flex items-center gap-1.5 px-4.5 py-2.5 rounded-t-xl text-xs font-bold leading-none border-t border-x transition-all ${
                        activeTab === "analysis"
                          ? "text-violet-600 dark:text-violet-400 border-gray-150 dark:border-gray-805 bg-white dark:bg-gray-900"
                          : "text-gray-400 hover:text-gray-950 dark:hover:text-white border-transparent bg-transparent"
                      }`}
                    >
                      <Layers className="h-4 w-4" />
                      Category Score Summary
                    </button>
                    <button
                      onClick={() => setActiveTab("rewrites")}
                      className={`flex items-center gap-1.5 px-4.5 py-2.5 rounded-t-xl text-xs font-bold leading-none border-t border-x transition-all ${
                        activeTab === "rewrites"
                          ? "text-violet-600 dark:text-violet-400 border-gray-150 dark:border-gray-805 bg-white dark:bg-gray-900"
                          : "text-gray-400 hover:text-gray-950 dark:hover:text-white border-transparent bg-transparent"
                      }`}
                    >
                      <Briefcase className="h-4 w-4" />
                      Interactive Re-writes
                    </button>
                  </div>

                  {/* Tab content 1: Analysis Breakdown */}
                  {activeTab === "analysis" && (
                    <div className="space-y-6">
                      <ScoreDashboard
                        overallScore={selectedReport.overallScore}
                        scores={selectedReport.scores}
                        candidateName={selectedReport.candidateName || "Candidate"}
                        reports={reports}
                      />
                      <AtsPracticeChecklist report={selectedReport} />
                      <FeedbackDetails report={selectedReport} />
                    </div>
                  )}

                  {/* Tab content 2: Suggestions and Re-writes */}
                  {activeTab === "rewrites" && (
                    <div className="space-y-6">
                      <RewriteSuggestions rewrites={selectedReport.resumeRewrites} />
                    </div>
                  )}
                </div>
              ) : (
                /* Blank Dashboard placeholder */
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-12 text-center flex flex-col items-center justify-center min-h-[500px] transition-all">
                  <div className="h-16 w-16 rounded-2xl bg-violet-600/10 text-violet-600 dark:text-violet-400 flex items-center justify-center mb-6">
                    <FileText className="h-8 w-8 animate-bounce" style={{ animationDuration: "4s" }} />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                    No Resume Scored Yet
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 max-w-sm leading-relaxed font-semibold font-sans">
                    To begin benchmarking your credentials, drag and drop your resume file or paste plain text into the side panel.
                  </p>
                  <div className="border border-dashed border-gray-200 dark:border-gray-800 rounded-xl p-3.5 mt-6 w-full max-w-sm text-left text-xs bg-gray-50/50 dark:bg-gray-950/40">
                    <p className="text-gray-500 font-semibold font-medium">📋 <strong className="text-gray-750 dark:text-gray-305">Supported checks:</strong> formatting scoring, ATS matching terminology checklists, and custom candidate summary upgrades.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {workspaceTab === "builder" && (
          <ResumeBuilder
            userEmail={user.email}
            subscriptionType={user.subscriptionType || "free"}
            onNotification={(msg, type) => {
              setNotification({ message: msg, type });
              setTimeout(() => setNotification(null), 4000);
            }}
          />
        )}

        {workspaceTab === "suite" && (
          <CareerSuite
            userEmail={user.email}
            subscriptionType={user.subscriptionType || "free"}
            resumeTextContext={selectedReport?.extractedText || ""}
            onNotification={(msg, type) => {
              setNotification({ message: msg, type });
              setTimeout(() => setNotification(null), 4000);
            }}
          />
        )}
      </main>

      {/* Floating Notification Toast */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-xl shadow-slate-200/50 dark:shadow-[#000000]/30 flex items-start gap-3 animate-fade-in no-print">
          {notification.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">
              {notification.type === "success" ? "Operation Success" : "Operation Error"}
            </p>
            <p className="text-xs text-gray-800 dark:text-gray-100 mt-0.5 font-semibold leading-relaxed">
              {notification.message}
            </p>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition rounded-lg shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
