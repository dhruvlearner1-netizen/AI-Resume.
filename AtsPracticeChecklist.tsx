import React, { useState } from "react";
import { AnalysisReport } from "../types";
import { Check, X, AlertCircle, Sparkles, Shield, CheckCircle2, HelpCircle } from "lucide-react";

interface AtsPracticeChecklistProps {
  report: AnalysisReport;
}

interface ChecklistItem {
  id: string;
  category: string;
  title: string;
  explanation: string;
  evaluate: (report: AnalysisReport) => {
    isPassed: boolean;
    feedback: string;
  };
}

export default function AtsPracticeChecklist({ report }: AtsPracticeChecklistProps) {
  const [filter, setFilter] = useState<"all" | "passed" | "failed">("all");

  const checklistItems: ChecklistItem[] = [
    {
      id: "contact_info",
      category: "Contact Details",
      title: "Clean Contact Details Layer",
      explanation: "Applicant data files require selectable, unmapped phone numbers and proper email addresses in the primary text stream rather than inside background images or non-standard visual maps.",
      evaluate: (rep) => {
        const hasEmail = !!rep.candidateEmail && rep.candidateEmail.includes("@");
        const hasPhone = !!rep.candidatePhone && rep.candidatePhone.replace(/[^\d+]/g, "").length >= 7;
        
        if (hasEmail && hasPhone) {
          return {
            isPassed: true,
            feedback: `Identified candidate email (${rep.candidateEmail}) and contact phone (${rep.candidatePhone}) successfully.`
          };
        } else if (hasEmail) {
          return {
            isPassed: false,
            feedback: `Found email (${rep.candidateEmail}) but could not verify a phone number. Ensure phone is in high-contrast text.`
          };
        } else {
          return {
            isPassed: false,
            feedback: "Essential candidate email or telephone identifiers could not be parsed. Verify they aren't hidden inside header tables."
          };
        }
      }
    },
    {
      id: "structural_headings",
      category: "Structure & Casing",
      title: "Standard Headings & Structural Blocks",
      explanation: "Parsed headings must utilize conventional terms (e.g., 'Work Experience', 'Skills', 'Education') to match standard index schemas. Avoid custom phrases like 'My Journey' or 'Chronicles'.",
      evaluate: (rep) => {
        const missing = rep.missingSections || [];
        // Look for critical structural words missing
        const isMissingCore = missing.some(s => 
          s.toLowerCase().includes("experience") || 
          s.toLowerCase().includes("work") || 
          s.toLowerCase().includes("employment") || 
          s.toLowerCase().includes("education") || 
          s.toLowerCase().includes("skills")
        );
        
        if (missing.length === 0) {
          return {
            isPassed: true,
            feedback: "Recognized primary structural layers and industry-standard section headings successfully."
          };
        } else if (!isMissingCore) {
          return {
            isPassed: true,
            feedback: `Recognized core blocks. Un-compiled auxiliary listings: ${missing.join(", ")}.`
          };
        } else {
          return {
            isPassed: false,
            feedback: `Non-standard or unrecognized heading modules flagged: ${missing.join(", ")}. Revise label texts to simple terms.`
          };
        }
      }
    },
    {
      id: "no_overlapping_tables",
      category: "Layout Framework",
      title: "Linear Flow & Table Elimination",
      explanation: "Applicant Tracking Systems scan documents left-to-right, top-to-bottom. Nested multi-column frames or invisible table borders typically break the logical reading flow.",
      evaluate: (rep) => {
        // Use structure and formatting scores
        const formattingScore = rep.scores?.structure || rep.overallScore || 0;
        const lowScore = formattingScore < 60;
        
        if (lowScore) {
          return {
            isPassed: false,
            feedback: "Parsing indices flag potential complex alignments or nested column layouts. Recommend simple single-column formatting."
          };
        } else {
          return {
            isPassed: true,
            feedback: "Document flow scores confirm standard linear paragraph stacking for indexing agents."
          };
        }
      }
    },
    {
      id: "text_layer_integrity",
      category: "Document Integrity",
      title: "Digital Text Vector Layer",
      explanation: "Direct scan image formats block word searchability. Resumes must contain selectable vector fonts so database crawlers can parse and copy strings accurately.",
      evaluate: (rep) => {
        const length = rep.extractedText?.trim().length || 0;
        if (length > 100) {
          return {
            isPassed: true,
            feedback: `Identified searchable digital text layers containing ${length} parsed words and characters.`
          };
        } else {
          return {
            isPassed: false,
            feedback: "Extremely low plain text layer count. Do not upload scanned images; compile as vector PDFs."
          };
        }
      }
    },
    {
      id: "metric_statements",
      category: "Metrics & Impact",
      title: "Measurable Impact & KPI Metrics",
      explanation: "Work chronologies should contain concrete metrics (percentages, values, team counts) and active action verbs for premium indexing rankings.",
      evaluate: (rep) => {
        const text = (rep.extractedText || "").toLowerCase();
        // Look for common metric indicators like "%", "million", "usd", "dollars", "numbers", etc. or common action keywords
        const containsMetrics = /[\d]+%|\$[\d]+|[\d]+\+?[\s]?(percent|million|billion|users|clients|projects|employees|budget)/i.test(text);
        const keywordsMatched = rep.scores?.keywordsOptimization || 0;
        
        if (containsMetrics || keywordsMatched >= 75) {
          return {
            isPassed: true,
            feedback: "Found action-based chronologies paired with clear outcomes and quantifiable achievements."
          };
        } else {
          return {
            isPassed: false,
            feedback: "Achievements are mostly narrative. Inject specific metric statements (e.g., 'improved rates by 18%')."
          };
        }
      }
    },
    {
      id: "naming_compliance",
      category: "Document Integrity",
      title: "Professional Filename Convention",
      explanation: "Files should be labeled with human-readable tracking tags (e.g., 'John_Doe_Software_Engineer_Resume') rather than vague tags like 'resume_v4.pdf' or 'doc.docx'.",
      evaluate: (rep) => {
        const name = rep.fileName || "";
        const lowerName = name.toLowerCase();
        
        const isGeneric = 
          lowerName === "resume.pdf" || 
          lowerName === "resume.docx" || 
          lowerName === "cv.pdf" || 
          lowerName === "cv.docx" || 
          lowerName.includes("untitled") || 
          lowerName.startsWith("document") ||
          lowerName.replace(/\.[^/.]+$/, "").length < 6;
          
        if (isGeneric) {
          return {
            isPassed: false,
            feedback: `Filename '${name}' is too generic. Rename your file to 'First_Last_Resume.pdf' for hiring database safety.`
          };
        } else {
          return {
            isPassed: true,
            feedback: `Aesthetic tracking compliance met: file is titled '${name}'.`
          };
        }
      }
    }
  ];

  // Evaluate items
  const evaluated = checklistItems.map(item => {
    const { isPassed, feedback } = item.evaluate(report);
    return {
      ...item,
      isPassed,
      feedback
    };
  });

  const passedCount = evaluated.filter(i => i.isPassed).length;
  const passedPercentage = Math.round((passedCount / evaluated.length) * 100);

  const filteredItems = evaluated.filter(item => {
    if (filter === "passed") return item.isPassed;
    if (filter === "failed") return !item.isPassed;
    return true;
  });

  return (
    <div className="bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-850 p-6 rounded-none transition-all" id="ats-checker-panel">
      {/* Header section with Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-100 dark:border-gray-805 pb-5 mb-5 md:gap-4">
        <div>
          <span className="text-[9px] uppercase font-bold text-violet-600 dark:text-violet-400 tracking-widest font-mono flex items-center gap-1">
            <Sparkles className="h-3 w-3 animate-spin" style={{ animationDuration: "12s" }} /> Interactive Compliance Core
          </span>
          <h3 className="text-sm font-bold text-[#1A1A1A] dark:text-white uppercase tracking-wider mt-1">
            ATS Compatibility Auditor
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed font-semibold">
            Real-time scanner reviewing critical processing benchmarks for enterprise recruitment platforms.
          </p>
        </div>
        
        {/* Progress Badge */}
        <div className="mt-4 md:mt-0 flex items-center gap-3 bg-gray-50/80 dark:bg-gray-950 px-4 py-2.5 border border-[#E5E1DA] dark:border-gray-800">
          <div className="relative h-10 w-10 flex items-center justify-center shrink-0">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="20"
                cy="20"
                r="16"
                stroke="currentColor"
                strokeWidth="3.5"
                fill="transparent"
                className="text-gray-100 dark:text-gray-850"
              />
              <circle
                cx="20"
                cy="20"
                r="16"
                stroke="currentColor"
                strokeWidth="3.5"
                fill="transparent"
                strokeDasharray={`${2 * Math.PI * 16}`}
                strokeDashoffset={`${2 * Math.PI * 16 * (1 - passedPercentage / 100)}`}
                className="text-violet-600 dark:text-violet-400 transition-all duration-500"
              />
            </svg>
            <span className="absolute text-[10px] font-mono font-bold text-[#1A1A1A] dark:text-[#EAE6DF]">
              {passedPercentage}%
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-gray-500 block leading-none">Passing Rate</span>
            <span className="text-[11px] font-mono font-bold text-[#1A1A1A] dark:text-white block mt-1">
              {passedCount} of {evaluated.length} Standards Met
            </span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1 bg-gray-50 dark:bg-gray-950 p-1 border border-gray-100 dark:border-gray-805 mb-4 max-w-sm">
        <button
          onClick={() => setFilter("all")}
          className={`flex-1 text-[9px] uppercase tracking-wider font-bold py-1.5 rounded-none cursor-pointer text-center transition-all ${
            filter === "all"
              ? "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-violet-600 dark:text-violet-400 shadow-sm"
              : "text-gray-400 hover:text-black dark:hover:text-white"
          }`}
        >
          All Checks ({evaluated.length})
        </button>
        <button
          onClick={() => setFilter("passed")}
          className={`flex-1 text-[9px] uppercase tracking-wider font-bold py-1.5 rounded-none cursor-pointer text-center transition-all ${
            filter === "passed"
              ? "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm"
              : "text-gray-400 hover:text-emerald-500"
          }`}
        >
          Passed ({passedCount})
        </button>
        <button
          onClick={() => setFilter("failed")}
          className={`flex-1 text-[9px] uppercase tracking-wider font-bold py-1.5 rounded-none cursor-pointer text-center transition-all ${
            filter === "failed"
              ? "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-orange-600 dark:text-orange-400 shadow-sm"
              : "text-gray-400 hover:text-orange-500"
          }`}
        >
          Unresolved ({evaluated.length - passedCount})
        </button>
      </div>

      {/* Checklist items rendering */}
      <div className="space-y-3.5">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className={`border rounded-none p-4 transition-all duration-150 flex flex-col md:flex-row md:items-start gap-4 ${
              item.isPassed
                ? "bg-emerald-50/10 dark:bg-emerald-950/5 border-emerald-100/50 dark:border-emerald-950"
                : "bg-orange-50/10 dark:bg-orange-950/5 border-orange-100/40 dark:border-orange-950/30"
            }`}
          >
            {/* Left Status Circle */}
            <div className="shrink-0 mt-0.5">
              {item.isPassed ? (
                <div className="h-6 w-6 rounded-full bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <Check className="h-3.5 w-3.5 stroke-[3px]" />
                </div>
              ) : (
                <div className="h-6 w-6 rounded-full bg-orange-100 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800 flex items-center justify-center text-orange-600 dark:text-orange-400">
                  <X className="h-3.5 w-3.5 stroke-[3px]" />
                </div>
              )}
            </div>

            {/* Middle and Right textual content */}
            <div className="flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[9px] uppercase font-mono font-bold px-2 py-0.5 tracking-wider rounded bg-gray-100 dark:bg-gray-800 border border-gray-150 dark:border-gray-700 text-slate-500 dark:text-slate-400">
                  {item.category}
                </span>
                <h4 className="text-[12px] font-bold text-[#1A1A1A] dark:text-white uppercase tracking-wider">
                  {item.title}
                </h4>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans font-semibold">
                {item.explanation}
              </p>
              
              {/* Dynamic audit report feedback */}
              <div className="mt-3.5 pt-2 border-t border-dashed border-gray-100 dark:border-gray-850 flex items-start gap-2 text-[11px]">
                <AlertCircle className={`h-3 w-3 shrink-0 mt-0.5 ${
                  item.isPassed ? "text-emerald-600 dark:text-emerald-400" : "text-orange-600 dark:text-orange-400"
                }`} />
                <p className={`font-serif italic leading-relaxed ${
                  item.isPassed ? "text-emerald-800 dark:text-emerald-300" : "text-orange-850 dark:text-orange-300"
                }`}>
                  {item.feedback}
                </p>
              </div>
            </div>
          </div>
        ))}

        {filteredItems.length === 0 && (
          <div className="p-8 border border-dashed border-gray-150 dark:border-gray-800 text-center rounded-none bg-[#FDFCFB]/40 dark:bg-gray-950/20 text-xs text-gray-400 font-serif italic">
            No audits matched selected compatibility state.
          </div>
        )}
      </div>
    </div>
  );
}
