import React from "react";
import { AnalysisReport } from "../types";
import { History, ChevronRight, Calendar, Trash2 } from "lucide-react";

interface ReportSelectorProps {
  reports: AnalysisReport[];
  selectedId: string | null;
  onSelect: (report: AnalysisReport) => void;
  onDelete: (id: string) => void;
}

export default function ReportSelector({ reports, selectedId, onSelect, onDelete }: ReportSelectorProps) {
  if (reports.length === 0) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 rounded-none p-5 shadow-none space-y-4 transition-colors duration-200">
      <h3 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-2">
        <History className="h-4 w-4 text-[#1A1A1A] dark:text-[#EAE6DF]" />
        Analysis Archive ({reports.length})
      </h3>
      
      <div className="space-y-2 max-h-56 overflow-y-auto scrollbar-thin pr-1">
        {reports.map((r) => {
          const isSelected = r.id === selectedId;
          return (
            <div
              key={r.id}
              onClick={() => onSelect(r)}
              className={`p-3 rounded-none border cursor-pointer transition-all flex items-center justify-between gap-3 text-xs ${
                isSelected
                  ? "border-[#1A1A1A] bg-[#FDFCFB] dark:bg-stone-900 dark:border-[#EAE6DF]"
                  : "border-gray-100 dark:border-gray-850 hover:border-gray-300 dark:hover:border-gray-750 hover:bg-[#FDFCFB]/50 dark:hover:bg-gray-850/5"
              }`}
            >
              <div className="min-w-0 flex-1">
                <span className="font-bold text-stone-800 dark:text-[#EAE6DF] block truncate leading-tight" title={r.fileName}>
                  {r.fileName}
                </span>
                
                <span className="text-[9px] text-gray-400 font-mono mt-1 flex items-center gap-1 uppercase tracking-wider">
                  <Calendar className="h-3 w-3 shrink-0" />
                  {new Date(r.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className={`font-mono text-xs font-bold ${
                  r.overallScore >= 85
                    ? "text-emerald-600 dark:text-emerald-400"
                    : r.overallScore >= 70
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-rose-600 dark:text-rose-455"
                }`}>
                  {r.overallScore}/100
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(r.id);
                  }}
                  className="p-1 px-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50/50 dark:hover:bg-red-950/20 transition cursor-pointer rounded-none border border-transparent hover:border-red-200 dark:hover:border-red-900/30"
                  title="Delete from archive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
