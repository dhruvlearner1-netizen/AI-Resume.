import React from "react";
import { Scores, AnalysisReport } from "../types";
import { 
  ResponsiveContainer, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar, 
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";
import { TrendingUp, Activity, ArrowUpRight } from "lucide-react";

interface ScoreDashboardProps {
  overallScore: number;
  scores: Scores;
  candidateName: string;
  reports?: AnalysisReport[];
}

export default function ScoreDashboard({ overallScore, scores, candidateName, reports = [] }: ScoreDashboardProps) {
  const radarData = [
    { subject: "Structure", score: scores.structure, fullMark: 100 },
    { subject: "ATS Friendly", score: scores.atsCompatibility, fullMark: 100 },
    { subject: "Experience", score: scores.workExperience, fullMark: 100 },
    { subject: "Keywords", score: scores.keywordsOptimization, fullMark: 100 },
    { subject: "Education", score: scores.education, fullMark: 100 },
    { subject: "Projects", score: scores.projects, fullMark: 100 },
    { subject: "Professionalism", score: scores.professionalism, fullMark: 100 },
    { subject: "Keywords Opt.", score: scores.keywordsOptimization, fullMark: 100 },
  ];

  // Performance classification
  let performanceZone = "Needs Improvement";
  let zoneColor = "text-rose-700 dark:text-rose-300 border-rose-200 bg-rose-50/40 dark:bg-rose-950/20";
  let zoneFill = "#1A1A1A";

  if (overallScore >= 85) {
    performanceZone = "Excellent Match";
    zoneColor = "text-emerald-800 dark:text-emerald-300 border-emerald-200 bg-emerald-50/40 dark:bg-emerald-950/20";
    zoneFill = "#059669";
  } else if (overallScore >= 70) {
    performanceZone = "Strong Potential";
    zoneColor = "text-amber-800 dark:text-amber-300 border-amber-200 bg-amber-50/40 dark:bg-amber-950/20";
    zoneFill = "#d97706";
  }

  // Categories with matching Design HTML guidelines
  const categories = [
    { name: "ATS Compatibility", score: scores.atsCompatibility },
    { name: "Skills Relevance", score: scores.skillsRelevance },
    { name: "Structural Integrity", score: scores.structure },
    { name: "Keyword Density", score: scores.keywordsOptimization },
    { name: "Work History Impact", score: scores.workExperience },
    { name: "Formatting Accuracy", score: scores.professionalism },
  ];

  // Process historical reports list for trend plotting (sorted chronologically)
  const progressData = [...reports]
    .filter(r => r.createdAt && typeof r.overallScore === "number")
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((rep, idx) => {
      const dateObj = new Date(rep.createdAt);
      return {
        id: rep.id,
        index: idx + 1,
        score: rep.overallScore,
        fileName: rep.fileName || "unnamed_resume",
        dateString: dateObj.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        fullDateString: dateObj.toLocaleString(),
      };
    });

  const oldestScore = progressData[0]?.score ?? overallScore;
  const currentScore = progressData[progressData.length - 1]?.score ?? overallScore;
  const scoreDelta = currentScore - oldestScore;
  const highestScore = progressData.length > 0 ? Math.max(...progressData.map(d => d.score)) : overallScore;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Editorial Overall Score Card */}
      <div className="lg:col-span-4 bg-[#FDFCFB]/50 dark:bg-stone-900/30 border border-[#E5E1DA] dark:border-gray-800 rounded-none p-6 flex flex-col items-center justify-between shadow-none transition-colors duration-200">
        <div className="text-center w-full pb-4 border-b border-[#E5E1DA] dark:border-gray-800/80">
          <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-2 font-mono">
            BENCHMARK RATING
          </span>
          <h3 className="text-sm font-bold text-slate-800 dark:text-gray-100 max-w-full">
            {candidateName}
          </h3>
        </div>

        {/* Big Editorial Serif Indicator */}
        <div className="my-10 flex flex-col items-center justify-center">
          <span className="text-7xl md:text-8xl font-serif font-light italic text-[#1A1A1A] dark:text-[#EAE6DF] leading-none mb-2">
            {overallScore}
          </span>
          <span className="text-[10px] uppercase tracking-widest text-slate-400 dark:text-slate-500 font-bold font-sans">
            Score evaluated
          </span>
        </div>

        {/* Zone indicator block */}
        <div className={`w-full py-3 px-4 border text-center text-[10px] uppercase tracking-wider font-bold rounded-none ${zoneColor}`}>
          Status: {performanceZone}
        </div>
      </div>

      {/* Editorial Category Breakdown List & Radar */}
      <div className="lg:col-span-8 bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 rounded-none p-6 shadow-none transition-colors duration-200">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-[#E5E1DA] dark:border-gray-800/80">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#1A1A1A] dark:text-white">
              Score Breakdown Metrics
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif italic mt-0.5">
              Strict algorithmic matching against current ATS parser expectations
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-gray-800 dark:text-[#EAE6DF] font-bold border border-gray-200 dark:border-gray-850 px-2.5 py-1.5 rounded-none uppercase tracking-widest">
            <TrendingUp className="h-3 w-3" />
            Min. Target: 85%
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          {/* Progress columns */}
          <div className="space-y-5.5">
            {categories.map((cat, idx) => (
              <div key={idx} className="flex flex-col gap-1.5">
                <div className="flex justify-between items-end text-[10px] font-bold uppercase tracking-wider">
                  <span className="text-slate-705 dark:text-slate-350">{cat.name}</span>
                  <span className="font-mono text-stone-800 dark:text-[#EAE6DF]">{cat.score}%</span>
                </div>
                {/* Custom Elegant 2px Editorial Progress Bar */}
                <div className="h-[2px] bg-stone-100 dark:bg-stone-800 w-full">
                  <div 
                    className="h-full bg-[#1A1A1A] dark:bg-[#EAE6DF] transition-all duration-1000 ease-out" 
                    style={{ width: `${cat.score}%` }} 
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Minimal Radar visualizer */}
          <div className="h-56 w-full flex items-center justify-center border-t md:border-t-0 md:border-l border-[#E5E1DA] dark:border-gray-800 pl-4">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                <PolarGrid stroke="#e5e1da" className="dark:stroke-gray-800" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: "#64748b", fontSize: 9, fontWeight: 700 }}
                />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 8 }} />
                <Radar
                  name="Category score"
                  dataKey="score"
                  stroke={overallScore >= 80 ? "#1a1a1a" : "#78716c"}
                  fill={overallScore >= 80 ? "#1a1a1a" : "#78716c"}
                  fillOpacity={0.1}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1a1a1a",
                    border: "none",
                    borderRadius: "0px",
                    color: "#eae6df",
                    fontSize: "10px",
                    fontFamily: "JetBrains Mono"
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Resume Score Progress Timeline */}
      <div className="lg:col-span-12 bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-850 p-6 rounded-none shadow-none mt-2 transition-all">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-gray-100 dark:border-gray-805">
          <div>
            <span className="text-[9px] uppercase font-bold text-violet-600 dark:text-violet-400 tracking-widest font-mono flex items-center gap-1">
              <Activity className="h-3 w-3" /> Historical Analytics
            </span>
            <h3 className="text-sm font-bold text-[#1A1A1A] dark:text-white uppercase tracking-wider mt-1">
              Resume Score Progress
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif italic mt-0.5">
              Trajectory tracking over your history of parsed profiles and document iterations
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-4 text-[10px] font-bold font-mono">
            <div className="flex flex-col">
              <span className="text-gray-400 uppercase text-[8px] tracking-wider leading-none">Starting Score</span>
              <span className="text-[#1A1A1A] dark:text-white mt-1 text-sm">{oldestScore}%</span>
            </div>
            
            <div className="h-6 w-px bg-gray-100 dark:bg-gray-800" />
            
            <div className="flex flex-col">
              <span className="text-gray-400 uppercase text-[8px] tracking-wider leading-none">Peak Achievement</span>
              <span className="text-emerald-600 dark:text-emerald-400 mt-1 text-sm">{highestScore}%</span>
            </div>

            <div className="h-6 w-px bg-gray-100 dark:bg-gray-800" />

            <div className="flex flex-col">
              <span className="text-gray-400 uppercase text-[8px] tracking-wider leading-none">Growth Delta</span>
              <span className={`mt-1 text-sm flex items-center gap-0.5 ${scoreDelta >= 0 ? "text-emerald-600" : "text-rose-500"}`}>
                {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} pts
                {scoreDelta > 0 && <ArrowUpRight className="h-3 w-3 inline" />}
              </span>
            </div>
          </div>
        </div>

        {progressData.length <= 1 ? (
          <div className="py-8 px-4 text-center border border-dashed border-gray-150 dark:border-gray-800 rounded-none bg-[#FDFCFB]/40 dark:bg-gray-950/20">
            <div className="max-w-md mx-auto space-y-2">
              <p className="text-xs text-[#1A1A1A] dark:text-white font-bold uppercase tracking-wide">
                Timeline Calibration Pending
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-serif italic leading-relaxed">
                We've established your baseline score of <strong className="text-slate-650 dark:text-slate-350">{overallScore}%</strong>. Upload additional iterations of your resume, or scan updated files to render a dynamic visual progress trend line!
              </p>
            </div>
          </div>
        ) : (
          <div className="h-64 w-full mt-4 pr-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={progressData}
                margin={{ top: 15, right: 10, left: -20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-800/80" vertical={false} />
                <XAxis 
                  dataKey="dateString" 
                  tick={{ fill: "#94a3b8", fontSize: 9, fontFamily: "JetBrains Mono" }}
                  stroke="#e2e8f0"
                  className="dark:stroke-gray-800"
                />
                <YAxis 
                  domain={[30, 100]} 
                  tick={{ fill: "#94a3b8", fontSize: 9, fontFamily: "JetBrains Mono" }}
                  stroke="#e2e8f0"
                  className="dark:stroke-gray-800"
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-[#1A1A1A] dark:bg-gray-950 text-white p-3 border border-gray-850 dark:border-gray-800 rounded-none shadow-xl max-w-xs font-mono text-[10px] space-y-1.5 animate-fade-in">
                          <div className="flex justify-between gap-4 text-gray-400 text-[8px] uppercase">
                            <span>Report #{data.index}</span>
                            <span>{data.dateString}</span>
                          </div>
                          <p className="font-bold text-[#EAE6DF] truncate">
                            {data.fileName}
                          </p>
                          <div className="flex justify-between items-center pt-1 border-t border-gray-805">
                            <span className="text-[9px] text-gray-400 uppercase">Overall Rating:</span>
                            <span className="text-xs font-bold text-violet-400 font-sans">{data.score}%</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#7c3aed"
                  strokeWidth={2}
                  dot={{ r: 4, strokeWidth: 1.5, fill: "#ffffff", stroke: "#7c3aed" }}
                  activeDot={{ r: 6, stroke: "#7c3aed", fill: "#c084fc", strokeWidth: 1 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
