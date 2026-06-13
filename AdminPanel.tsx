import React, { useState, useEffect } from "react";
import { AnalysisReport, AuditLog } from "../types";
import { Trash2, Eye, ShieldCheck, FileText, Activity, Users, Award, AlertTriangle, RefreshCw, BarChart4 } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

interface AdminPanelProps {
  adminEmail: string;
  onSelectReport: (report: AnalysisReport) => void;
  onBackToApp: () => void;
}

export default function AdminPanel({ adminEmail, onSelectReport, onBackToApp }: AdminPanelProps) {
  const [reports, setReports] = useState<AnalysisReport[]>([]);
  const [audits, setAudits] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSubTab, setActiveSubTab] = useState<"database" | "audits">("database");
  const [error, setError] = useState<string | null>(null);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch reports
      const reportsRes = await fetch(`/api/reports?email=${encodeURIComponent(adminEmail)}`);
      if (!reportsRes.ok) throw new Error("Failed to load reports");
      const reportsData = await reportsRes.json();
      setReports(reportsData);

      // Fetch audit logs
      const auditsRes = await fetch("/api/admin/audits", {
        headers: { "x-admin-email": adminEmail }
      });
      if (!auditsRes.ok) throw new Error("Failed to load audit logs");
      const auditsData = await auditsRes.json();
      setAudits(auditsData);

    } catch (err: any) {
      setError(err.message || "Something went wrong loading administrative records");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleDeleteReport = async (reportId: string) => {
    if (!window.confirm("Are you absolutely sure you want to delete this resume report? This action is irreversible.")) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/report/${reportId}`, {
        method: "DELETE",
        headers: { "x-admin-email": adminEmail }
      });

      if (!res.ok) {
        throw new Error("Failed to delete record");
      }

      // Update local state
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      fetchAdminData(); // Refresh audits too
    } catch (err: any) {
      alert("Failed to delete the report: " + err.message);
    }
  };

  // Compute stats
  const totalAnalyzed = reports.length;
  const avgScore = totalAnalyzed > 0
    ? Math.round(reports.reduce((sum, r) => sum + r.overallScore, 0) / totalAnalyzed)
    : 0;
  
  // Unique users count
  const uniqueUsers = Array.from(new Set(reports.map((r) => r.userEmail?.toLowerCase()))).filter(Boolean).length;

  // Compute distribution for Recharts BarChart
  const distributionData = [
    { name: "0-50 Critical", count: 0 },
    { name: "51-70 Flagged", count: 0 },
    { name: "71-85 Normal", count: 0 },
    { name: "86-100 Executive", count: 0 }
  ];

  reports.forEach((r) => {
    const score = r.overallScore;
    if (score < 50) distributionData[0].count++;
    else if (score < 70) distributionData[1].count++;
    else if (score < 85) distributionData[2].count++;
    else distributionData[3].count++;
  });

  return (
    <div className="space-y-8">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 p-6 rounded-none shadow-none transition-all duration-200">
        <div>
          <span className="text-[10px] uppercase font-mono font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 tracking-wider">
            <ShieldCheck className="h-4 w-4" /> SECURE CONTROL NODE
          </span>
          <h2 className="text-lg font-bold text-stone-900 dark:text-white uppercase tracking-wider mt-1.5">
            Administration & Compliance Registry
          </h2>
          <p className="text-xs italic font-serif text-slate-500 dark:text-slate-400 mt-1">
            System metrics aggregation, compliance trails, and GDPR applicant data retention routines.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchAdminData}
            className="p-2.5 text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 rounded-none transition cursor-pointer"
            title="Reload State"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={onBackToApp}
            className="px-4 py-2.5 bg-white dark:bg-stone-900 hover:bg-stone-50 dark:hover:bg-stone-800 border border-[#1A1A1A] dark:border-[#EAE6DF] text-[#1A1A1A] dark:text-[#EAE6DF] rounded-none text-[10px] uppercase tracking-widest font-bold transition-all cursor-pointer"
          >
            Back To Scorer
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total uploads */}
        <div className="bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 p-6 rounded-none shadow-none flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">Resumes Analyzed</span>
            <p className="text-3xl font-serif font-light italic text-[#1A1A1A] dark:text-white mt-1.5">{totalAnalyzed}</p>
          </div>
          <div className="p-3 bg-stone-50 dark:bg-stone-850 text-slate-700 dark:text-slate-300 border border-[#E5E1DA] dark:border-gray-800 rounded-none">
            <FileText className="h-5 w-5" />
          </div>
        </div>

        {/* Avg rating */}
        <div className="bg-[#FDFCFB]/50 dark:bg-stone-900/30 border border-[#E5E1DA] dark:border-gray-800 p-6 rounded-none shadow-none flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">Average Evaluation score</span>
            <p className="text-3xl font-serif font-light italic text-slate-800 dark:text-slate-200 mt-1.5">{avgScore}%</p>
          </div>
          <div className="p-3 bg-stone-50 dark:bg-stone-850 text-slate-700 dark:text-slate-300 border border-[#E5E1DA] dark:border-gray-800 rounded-none">
            <Award className="h-5 w-5" />
          </div>
        </div>

        {/* Unique candidates */}
        <div className="bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 p-6 rounded-none shadow-none flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">Unique Candidate accounts</span>
            <p className="text-3xl font-serif font-light italic text-[#1A1A1A] dark:text-white mt-1.5">{uniqueUsers}</p>
          </div>
          <div className="p-3 bg-stone-50 dark:bg-stone-850 text-slate-700 dark:text-slate-300 border border-[#E5E1DA] dark:border-gray-800 rounded-none">
            <Users className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column: Database tables & audits view */}
        <div className="lg:col-span-8 bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 rounded-none shadow-none overflow-hidden flex flex-col min-h-[450px]">
          {/* Inner headers */}
          <div className="flex border-b border-[#E5E1DA] dark:border-gray-800">
            <button
              onClick={() => setActiveSubTab("database")}
              className={`flex-1 py-4 text-[10px] font-bold uppercase tracking-widest transition-all rounded-none border-b-2 cursor-pointer ${
                activeSubTab === "database"
                  ? "text-[#1A1A1A] dark:text-[#EAE6DF] border-[#1A1A1A] dark:border-[#EAE6DF] bg-[#FDFCFB]/40 dark:bg-gray-900"
                  : "text-slate-400 dark:text-slate-500 hover:text-[#1A1A1A] border-transparent"
              }`}
            >
              <span className="flex items-center justify-center gap-2">
                <FileText className="h-4 w-4" /> Record Database ({reports.length})
              </span>
            </button>
            <button
              onClick={() => setActiveSubTab("audits")}
              className={`flex-1 py-4 text-[10px] font-bold uppercase tracking-widest transition-all rounded-none border-b-2 cursor-pointer ${
                activeSubTab === "audits"
                  ? "text-[#1A1A1A] dark:text-[#EAE6DF] border-[#1A1A1A] dark:border-[#EAE6DF] bg-[#FDFCFB]/40 dark:bg-gray-900"
                  : "text-slate-400 dark:text-slate-500 hover:text-[#1A1A1A] border-transparent"
              }`}
            >
              <span className="flex items-center justify-center gap-2">
                <Activity className="h-4 w-4" /> System Audit Trail ({audits.length})
              </span>
            </button>
          </div>

          <div className="p-6 flex-1 overflow-x-auto">
            {error && (
              <div className="p-4 bg-rose-50 border border-rose-250 text-rose-800 rounded-none flex items-center gap-2 text-xs">
                <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-rose-600" />
                <p>{error}</p>
              </div>
            )}

            {loading ? (
              <div className="flex flex-col items-center justify-center min-h-[250px] space-y-3">
                <RefreshCw className="h-6 w-6 text-slate-800 dark:text-stone-300 animate-spin" />
                <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400">Syncing index files...</span>
              </div>
            ) : activeSubTab === "database" ? (
              <div className="min-w-full inline-block align-middle">
                <table className="min-w-full divide-y divide-[#E5E1DA] dark:divide-gray-800">
                  <thead>
                    <tr className="text-left text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-widest">
                      <th className="py-3 px-2">Document</th>
                      <th className="py-3 px-2">Account</th>
                      <th className="py-3 px-2 text-center">Score</th>
                      <th className="py-3 px-2 text-right">Registry Operations</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-850 text-xs text-stone-750">
                    {reports.map((report) => (
                      <tr key={report.id} className="hover:bg-[#FDFCFB]/50 dark:hover:bg-gray-850/15">
                        <td className="py-4 px-2 max-w-[200px]">
                          <span className="font-bold text-stone-850 dark:text-white block truncate font-sans" title={report.fileName}>
                            {report.fileName}
                          </span>
                          <span className="text-[9px] text-gray-400 block font-mono uppercase mt-0.5">
                            {new Date(report.createdAt).toLocaleString()}
                          </span>
                        </td>
                        <td className="py-4 px-2">
                          <span className="text-slate-650 dark:text-gray-300 block truncate font-mono max-w-[150px]">
                            {report.userEmail}
                          </span>
                          <span className="text-[10px] text-slate-400 block truncate font-serif italic mt-0.5">
                            {report.candidateName || "Incomplete parse"}
                          </span>
                        </td>
                        <td className="py-4 px-2 text-center font-mono">
                          <span className={`inline-block font-bold text-[10px] px-2.5 py-1 ${
                            report.overallScore >= 85
                              ? "text-emerald-700 bg-emerald-50/50 border border-emerald-250 dark:text-emerald-400 dark:bg-emerald-950/20"
                              : report.overallScore >= 70
                              ? "text-amber-700 bg-amber-50/50 border border-amber-250 dark:text-amber-400 dark:bg-amber-950/20"
                              : "text-rose-700 bg-rose-50/50 border border-rose-250 dark:text-rose-400 dark:bg-rose-950/20"
                          }`}>
                            {report.overallScore}/100
                          </span>
                        </td>
                        <td className="py-4 px-2 text-right whitespace-nowrap font-sans">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => onSelectReport(report)}
                              className="px-2.5 py-1.5 bg-white dark:bg-stone-900 hover:bg-stone-50 text-[10px] uppercase tracking-widest text-[#1A1A1A] dark:text-[#EAE6DF] border border-stone-300 dark:border-gray-800 rounded-none font-bold cursor-pointer inline-flex items-center gap-1"
                              title="Show report details"
                            >
                              <Eye className="h-3 w-3" />
                              Inspect
                            </button>
                            <button
                              onClick={() => handleDeleteReport(report.id)}
                              className="p-2 border border-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 rounded-none transition cursor-pointer"
                              title="Delete record"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {reports.length === 0 && (
                      <tr>
                        <td className="p-8 text-center text-slate-400 italic font-serif text-xs col-span-full" colSpan={4}>
                          No resume reports stored in the database.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Security Audit Logs subtab */
              <div className="space-y-4">
                {audits.map((audit) => (
                  <div key={audit.id} className="p-4 border border-[#E5E1DA] dark:border-gray-800 rounded-none bg-[#FDFCFB]/20 dark:bg-gray-950/10 text-xs flex justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[8.5px] font-mono tracking-widest bg-stone-100 dark:bg-stone-850 text-slate-755 dark:text-gray-350 border border-[#E5E1DA] dark:border-gray-800 uppercase px-1.5 py-0.5 rounded-none">
                          {audit.action}
                        </span>
                        <span className="font-bold text-stone-800 dark:text-gray-200 font-mono">
                          {audit.userEmail}
                        </span>
                      </div>
                      <p className="text-slate-650 dark:text-gray-400 text-xs font-serif italic">
                        {audit.details}
                      </p>
                    </div>
                    <span className="text-[9px] text-gray-400 font-mono text-right whitespace-nowrap mt-0.5" title={audit.createdAt}>
                      {new Date(audit.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
                {audits.length === 0 && (
                  <p className="p-8 text-center text-slate-400 italic font-serif text-xs">No activity history recorded yet.</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Distribution analysis */}
        <div className="lg:col-span-4 bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 rounded-none p-6 shadow-none space-y-5 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] dark:text-white flex items-center gap-1.5">
              <BarChart4 className="h-4 w-4 text-slate-500" /> Metric Ranges
            </h3>
            <p className="text-xs font-serif text-slate-500 dark:text-slate-400 leading-relaxed mt-1.5 italic">
              Aggregated statistics of applicant strength trends registered globally.
            </p>

            {/* Recharts simple distribution bar barChart */}
            <div className="h-56 w-full mt-6">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distributionData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid stroke="#f1eeeb" strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 8, fill: "#94a3b8" }} />
                  <YAxis tick={{ fontSize: 8, fill: "#94a3b8" }} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ 
                      fontSize: "10px", 
                      borderRadius: "0px", 
                      backgroundColor: "#1a1a1a", 
                      color: "#eae6df",
                      border: "none"
                    }} 
                  />
                  <Bar dataKey="count" fill="#1a1a1a" radius={[0, 0, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-4 bg-amber-50/30 dark:bg-yellow-950/10 border border-amber-250 text-xs">
            <span className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1 uppercase tracking-wider text-[10px]">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" /> Registry Compliance Notification
            </span>
            <p className="text-stone-600 dark:text-stone-300 leading-relaxed mt-2 font-serif text-[11px]">
              Evaluated records represent sensitive candidate profiles. Purging standard documents completely wipes metadata indexes in strict accordance with policy compliance metrics.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
