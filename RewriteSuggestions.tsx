import React, { useState } from "react";
import { ResumeRewrites } from "../types";
import { Copy, Check, HelpCircle, Award } from "lucide-react";

interface RewriteSuggestionsProps {
  rewrites: ResumeRewrites;
}

export default function RewriteSuggestions({ rewrites }: RewriteSuggestionsProps) {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(label);
    setTimeout(() => setCopiedSection(null), 1800);
  };

  const { summary, headline, bulletPoints = [] } = rewrites;

  return (
    <div className="space-y-8">
      {/* Editorial aesthetic banner */}
      <div className="border border-[#E5E1DA] dark:border-gray-800 p-6 bg-[#FDFCFB]/70 dark:bg-stone-900/40 rounded-none shadow-none">
        <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] dark:text-white flex items-center gap-2">
          <Award className="h-4 w-4 text-[#1A1A1A] dark:text-[#EAE6DF]" />
          Resume Composition Optimizations
        </h3>
        <p className="text-xs italic font-serif text-slate-500 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
          Leverage clear semantic enhancements: replace passive descriptions with high-yield verbs, specific quantitative achievements, and refined executive summary formulations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* --- Section A: Summary rewrite --- */}
        {summary && (
          <div className="bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 rounded-none p-6 space-y-5">
            <div>
              <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1 font-mono">
                COMPOSITION AUDIT
              </span>
              <h4 className="text-sm font-bold uppercase tracking-wide text-stone-850 dark:text-white">
                Professional Resume Summary
              </h4>
            </div>

            <div className="space-y-4">
              {summary.original && (
                <div className="p-4 bg-[#FDFCFB]/30 dark:bg-gray-950/40 border border-[#E5E1DA] dark:border-gray-850 rounded-none">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 font-mono">Original Entry</span>
                  <p className="text-xs text-slate-500 italic font-serif leading-relaxed">"{summary.original}"</p>
                </div>
              )}

              <div className="p-4 bg-[#FDFCFB] dark:bg-[#1C1917]/25 border border-[#1A1A1A] dark:border-[#EAE6DF] rounded-none relative group">
                <span className="text-[9px] font-bold text-slate-850 dark:text-[#EAE6DF] uppercase tracking-wider block mb-1.5 font-mono">RECOMMENDED FORMULATION</span>
                <p className="text-xs font-serif text-stone-850 dark:text-gray-250 leading-relaxed pr-8">
                  {summary.suggested}
                </p>
                <button
                  onClick={() => handleCopyText(summary.suggested, "summary")}
                  className="absolute top-4 right-4 p-1.5 rounded-none bg-white dark:bg-gray-905 border border-neutral-300 dark:border-gray-850 text-gray-500 hover:text-black dark:hover:text-white shadow-none transition-all cursor-pointer"
                  title="Copy Suggestion"
                >
                  {copiedSection === "summary" ? (
                    <Check className="h-3 w-3 text-emerald-650" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>

              {summary.explanation && (
                <div className="flex gap-2.5 p-3.5 bg-amber-50/20 dark:bg-amber-950/10 border border-amber-200 dark:border-amber-900/15 rounded-none">
                  <HelpCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] font-serif text-stone-700 dark:text-gray-300 leading-relaxed">
                    <strong className="text-stone-850 dark:text-amber-200 font-sans uppercase text-[9px] tracking-wider block mb-0.5">ATS Matching Impact</strong>
                    {summary.explanation}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- Section B: Headline rewrite --- */}
        {headline && (
          <div className="bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 rounded-none p-6 space-y-5">
            <div>
              <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1 font-mono">
                HEADLINE RESTRUCTURING
              </span>
              <h4 className="text-sm font-bold uppercase tracking-wide text-stone-850 dark:text-white">
                Executive Profile Headline
              </h4>
            </div>

            <div className="space-y-4">
              {headline.original && (
                <div className="p-4 bg-[#FDFCFB]/30 dark:bg-gray-950/40 border border-[#E5E1DA] dark:border-gray-850 rounded-none">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 font-mono">Current headline</span>
                  <p className="text-xs text-slate-500 italic font-serif leading-relaxed">"{headline.original}"</p>
                </div>
              )}

              <div className="p-4 bg-[#FDFCFB] dark:bg-[#1C1917]/25 border border-[#1A1A1A] dark:border-[#EAE6DF] rounded-none relative group">
                <span className="text-[9px] font-bold text-slate-850 dark:text-[#EAE6DF] uppercase tracking-wider block mb-1.5 font-mono">RECOMMENDED OPTIMIZATION</span>
                <p className="text-xs font-serif text-stone-850 dark:text-gray-250 leading-relaxed pr-8">
                  {headline.suggested}
                </p>
                <button
                  onClick={() => handleCopyText(headline.suggested, "headline")}
                  className="absolute top-4 right-4 p-1.5 rounded-none bg-white dark:bg-gray-905 border border-neutral-300 dark:border-gray-850 text-gray-500 hover:text-black dark:hover:text-white shadow-none transition-all cursor-pointer"
                  title="Copy Title"
                >
                  {copiedSection === "headline" ? (
                    <Check className="h-3 w-3 text-emerald-655" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>

              {headline.explanation && (
                <div className="flex gap-2.5 p-3.5 bg-amber-50/20 dark:bg-amber-950/10 border border-amber-200 dark:border-amber-900/15 rounded-none">
                  <HelpCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] font-serif text-stone-700 dark:text-gray-300 leading-relaxed">
                    <strong className="text-stone-850 dark:text-amber-200 font-sans uppercase text-[9px] tracking-wider block mb-0.5">Strategic Value Advantage</strong>
                    {headline.explanation}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* --- Section C: Experience Bullet Point Optimizer --- */}
      {bulletPoints.length > 0 && (
        <div className="bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 rounded-none p-6 space-y-5">
          <div>
            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1 font-mono">
              QUANTIFIED BULLET AUDIT
            </span>
            <h4 className="text-sm font-bold uppercase tracking-wide text-[#1A1A1A] dark:text-white">
              Work Experience Action Bullet Re-writes
            </h4>
          </div>

          <div className="space-y-6">
            {bulletPoints.map((bp, idx) => (
              <div key={idx} className="border border-[#E5E1DA] dark:border-gray-800 rounded-none p-5 bg-[#FDFCFB]/20 dark:bg-gray-850/5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left Column: Original */}
                  <div className="p-4 rounded-none border border-[#E5E1DA] dark:border-gray-800 bg-white dark:bg-gray-900">
                    <span className="text-[9px] uppercase tracking-wider font-bold text-stone-400 dark:text-slate-500 block mb-1.5 font-mono">Original Entry (Passive context)</span>
                    <p className="text-xs font-serif text-slate-550 italic leading-relaxed">
                      "{bp.original}"
                    </p>
                  </div>

                  {/* Right Column: Suggested */}
                  <div className="p-4 rounded-none border border-[#1A1A1A] dark:border-[#EAE6DF] bg-[#FDFCFB] dark:bg-[#1C1917]/25 relative group">
                    <span className="text-[9px] uppercase tracking-wider font-bold text-[#1A1A1A] dark:text-[#EAE6DF] block mb-1.5 font-mono">Refined Outcome (STAR/Action Verbs)</span>
                    <p className="text-xs font-serif font-bold text-stone-850 dark:text-gray-205 leading-relaxed pr-8">
                      "{bp.suggested}"
                    </p>
                    <button
                      onClick={() => handleCopyText(bp.suggested, `bullet_${idx}`)}
                      className="absolute top-4 right-4 p-1.5 rounded-none bg-white dark:bg-gray-900 border border-neutral-300 dark:border-gray-850 text-slate-400 hover:text-black dark:hover:text-white shadow-none transition-all cursor-pointer"
                      title="Copy Suggested Bullet"
                    >
                      {copiedSection === `bullet_${idx}` ? (
                        <Check className="h-3 w-3 text-emerald-650" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                </div>

                {bp.context && (
                  <div className="text-[11px] font-serif text-slate-600 dark:text-slate-400 leading-relaxed bg-[#FDFCFB] dark:bg-gray-950 border border-gray-150 dark:border-gray-855 py-2 px-3.5 rounded-none flex items-center gap-2">
                    <div className="h-1 w-1 bg-stone-500 rounded-full shrink-0" />
                    <span><strong className="text-stone-850 dark:text-gray-250 font-sans uppercase text-[8.5px] tracking-wider pr-1">Refinement Rationale:</strong> {bp.context}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
