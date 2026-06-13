import React, { useState } from "react";
import { AnalysisReport } from "../types";
import { CheckCircle2, XCircle, AlertCircle, FileText, Bookmark, Lightbulb, Grid, Sparkles, Copy, Check } from "lucide-react";

interface FeedbackDetailsProps {
  report: AnalysisReport;
}

export default function FeedbackDetails({ report }: FeedbackDetailsProps) {
  const [activeTab, setActiveTab] = useState<"highlights" | "categories" | "keywords" | "preview">("highlights");
  const [copiedKeyword, setCopiedKeyword] = useState<string | null>(null);

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKeyword(label);
    setTimeout(() => setCopiedKeyword(null), 1800);
  };

  const {
    strengths = [],
    weaknesses = [],
    missingSections = [],
    sectionsFeedback,
    recommendedKeywords = [],
    actionableSuggestions = [],
    extractedText = ""
  } = report;

  return (
    <div className="bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 rounded-none shadow-none overflow-hidden transition-colors duration-200">
      {/* Tab Selectors */}
      <div className="flex border-b border-[#E5E1DA] dark:border-gray-800 bg-[#FDFCFB]/50 dark:bg-gray-900/40 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab("highlights")}
          className={`px-5 py-4 text-[10px] font-bold uppercase tracking-widest transition-all rounded-none border-b-2 whitespace-nowrap cursor-pointer ${
            activeTab === "highlights"
              ? "text-[#1A1A1A] dark:text-[#EAE6DF] border-[#1A1A1A] dark:border-[#EAE6DF] bg-white dark:bg-gray-900"
              : "text-slate-400 dark:text-slate-500 hover:text-[#1A1A1A] dark:hover:text-white border-transparent"
          }`}
        >
          <span className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            Insights & Fixes
          </span>
        </button>

        <button
          onClick={() => setActiveTab("categories")}
          className={`px-5 py-4 text-[10px] font-bold uppercase tracking-widest transition-all rounded-none border-b-2 whitespace-nowrap cursor-pointer ${
            activeTab === "categories"
              ? "text-[#1A1A1A] dark:text-[#EAE6DF] border-[#1A1A1A] dark:border-[#EAE6DF] bg-white dark:bg-gray-900"
              : "text-slate-400 dark:text-slate-500 hover:text-[#1A1A1A] dark:hover:text-white border-transparent"
          }`}
        >
          <span className="flex items-center gap-2">
            <Grid className="h-4 w-4" />
            Category Audits
          </span>
        </button>

        <button
          onClick={() => setActiveTab("keywords")}
          className={`px-5 py-4 text-[10px] font-bold uppercase tracking-widest transition-all rounded-none border-b-2 whitespace-nowrap cursor-pointer ${
            activeTab === "keywords"
              ? "text-[#1A1A1A] dark:text-[#EAE6DF] border-[#1A1A1A] dark:border-[#EAE6DF] bg-white dark:bg-gray-900"
              : "text-slate-400 dark:text-slate-500 hover:text-[#1A1A1A] dark:hover:text-white border-transparent"
          }`}
        >
          <span className="flex items-center gap-2">
            <Bookmark className="h-4 w-4" />
            ATS Key Terminology
          </span>
        </button>

        <button
          onClick={() => setActiveTab("preview")}
          className={`px-5 py-4 text-[10px] font-bold uppercase tracking-widest transition-all rounded-none border-b-2 whitespace-nowrap cursor-pointer ${
            activeTab === "preview"
              ? "text-[#1A1A1A] dark:text-[#EAE6DF] border-[#1A1A1A] dark:border-[#EAE6DF] bg-white dark:bg-gray-900"
              : "text-slate-400 dark:text-slate-500 hover:text-[#1A1A1A] dark:hover:text-white border-transparent"
          }`}
        >
          <span className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Extracted Text
          </span>
        </button>
      </div>

      <div className="p-6">
        {/* --- Tab 1: Highlights & Fixes --- */}
        {activeTab === "highlights" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Strengths */}
              <div className="bg-emerald-50/30 dark:bg-emerald-950/5 border border-emerald-100/80 dark:border-emerald-900/10 rounded-none p-5">
                <h4 className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2 uppercase tracking-wide mb-4">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Key Strengths
                </h4>
                <ul className="space-y-3">
                  {strengths.map((str, idx) => (
                    <li key={idx} className="text-xs text-stone-750 dark:text-gray-300 leading-relaxed flex items-start gap-2.5">
                      <span className="text-emerald-600 font-serif font-bold text-xs shrink-0">{`•`}</span>
                      <span className="font-serif italic text-[13px]">{str}</span>
                    </li>
                  ))}
                  {strengths.length === 0 && (
                    <li className="text-xs text-gray-400 italic">No positive key aspects flagged.</li>
                  )}
                </ul>
              </div>

              {/* Weaknesses */}
              <div className="bg-orange-50/30 dark:bg-stone-950/5 border border-orange-100/80 dark:border-amber-900/15 rounded-none p-5">
                <h4 className="text-[11px] font-bold text-orange-800 dark:text-amber-400 flex items-center gap-2 uppercase tracking-wide mb-4">
                  <XCircle className="h-4 w-4 text-orange-600" />
                  Areas to Optimize
                </h4>
                <ul className="space-y-3">
                  {weaknesses.map((weak, idx) => (
                    <li key={idx} className="text-xs text-stone-750 dark:text-gray-300 leading-relaxed flex items-start gap-2.5">
                      <span className="text-orange-600 font-serif font-bold text-xs shrink-0">{`•`}</span>
                      <span className="font-serif italic text-[13px]">{weak}</span>
                    </li>
                  ))}
                  {weaknesses.length === 0 && (
                    <li className="text-xs text-gray-400 italic font-serif">No major issues.</li>
                  )}
                </ul>
              </div>
            </div>

            {/* Checklist priorities */}
            <div className="border border-[#E5E1DA] dark:border-gray-800 rounded-none p-5 bg-[#FDFCFB]/60 dark:bg-gray-900/40">
              <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-2 mb-4">
                <Lightbulb className="h-4 w-4 text-stone-500" />
                Editorial Priority Actions
              </h4>
              <div className="space-y-3">
                {actionableSuggestions.map((suggestion, idx) => (
                  <div key={idx} className="flex gap-4 items-start bg-white dark:bg-gray-950 p-4 border border-[#E5E1DA] dark:border-gray-850 rounded-none transition-all duration-150">
                    <span className="font-serif text-lg italic text-slate-400 pr-1 leading-none shrink-0">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <p className="text-[13px] text-stone-750 dark:text-gray-255 leading-relaxed font-serif">
                      {suggestion}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Missing Sections Warning */}
            {missingSections.length > 0 && (
              <div className="flex gap-3 p-4 bg-amber-50/50 dark:bg-amber-950/15 border border-amber-200 text-stone-800 dark:text-amber-200 rounded-none">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <div>
                  <h5 className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A] dark:text-[#EAE6DF]">Incomplete Structure Detected</h5>
                  <p className="text-xs text-stone-600 dark:text-stone-300 mt-1 leading-relaxed">
                    Applicant Tracking Systems (ATS) scan for structural hooks. These standard sections appear missing or vague:
                  </p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {missingSections.map((sec, idx) => (
                      <span key={idx} className="bg-white dark:bg-amber-950 border border-amber-200 dark:border-amber-900 text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-none text-stone-800 dark:text-amber-200">
                        {sec}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* --- Tab 2: Category Breakdown --- */}
        {activeTab === "categories" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {sectionsFeedback && Object.entries(sectionsFeedback).map(([key, value]) => {
              const formattedName = key.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase());
              return (
                <div key={key} className="p-4 border border-[#E5E1DA] dark:border-gray-800 rounded-none bg-[#FDFCFB]/50 dark:bg-gray-850/15 hover:border-stone-500 transition-colors">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest block mb-2 font-mono">
                    {formattedName}
                  </span>
                  <p className="text-[13px] text-stone-750 dark:text-gray-300 font-serif leading-relaxed">
                    {value as string}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* --- Tab 3: ATS Keywords --- */}
        {activeTab === "keywords" && (
          <div className="space-y-4">
            <div className="bg-[#FDFCFB] dark:bg-stone-900/30 border border-[#E5E1DA] dark:border-gray-850 p-4.5 rounded-none">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A] dark:text-white flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4" />
                Keyword Optimizer Metrics
              </h4>
              <p className="text-[12px] font-serif text-slate-500 dark:text-slate-400 leading-relaxed italic">
                Incorporating these core terms inside your work experience bulletins increases discovery relevance ratios:
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-4">
              {recommendedKeywords.map((kw, idx) => (
                <div
                  key={idx}
                  onClick={() => handleCopyText(kw, kw)}
                  className="flex items-center justify-between p-3 bg-white dark:bg-gray-950 border border-gray-150 dark:border-gray-800 rounded-none cursor-pointer hover:border-[#1A1A1A] dark:hover:border-white transition-all duration-150 group"
                  title="Click to copy term"
                >
                  <span className="text-xs font-mono font-bold text-stone-750 dark:text-gray-200 truncate pr-1">
                    {kw}
                  </span>
                  {copiedKeyword === kw ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Copy className="h-3 w-3 text-slate-350 group-hover:text-black dark:group-hover:text-stone-100 shrink-0 opacity-50" />
                  )}
                </div>
              ))}
              {recommendedKeywords.length === 0 && (
                <p className="text-xs text-slate-400 italic font-serif col-span-full">No industry keywords mapped.</p>
              )}
            </div>
          </div>
        )}

        {/* --- Tab 4: Raw Render Preview --- */}
        {activeTab === "preview" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-[#FDFCFB] dark:bg-gray-850 p-2.5 border border-[#E5E1DA] dark:border-gray-800 px-4 rounded-none">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                CHARACTERS PROCESSED: {extractedText.length}
              </span>
              <button
                onClick={() => handleCopyText(extractedText, "entire_resume")}
                className="flex items-center gap-1.5 hover:bg-stone-50 dark:hover:bg-gray-850 text-slate-800 dark:text-gray-200 text-[10px] uppercase tracking-widest font-bold font-mono py-1 px-3 border border-[#E5E1DA] dark:border-gray-800 rounded-none transition-all cursor-pointer"
              >
                {copiedKeyword === "entire_resume" ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-650" />
                    COPIED TEXT
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 text-slate-400" />
                    COPY TEXT
                  </>
                )}
              </button>
            </div>

            <div className="p-6 bg-[#FDFCFB] dark:bg-gray-950 border border-[#E5E1DA] dark:border-gray-850 rounded-none max-h-96 overflow-y-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-gray-700 dark:text-gray-300 scrollbar-thin hover:border-stone-400">
              {extractedText || "No review content found."}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
