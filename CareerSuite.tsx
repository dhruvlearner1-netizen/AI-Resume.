import React, { useState } from "react";
import { 
  Sparkles, MessageSquare, FileText, HelpCircle, Briefcase, RefreshCw, Copy, Check,
  Bot, Award, AlertTriangle, ArrowRight, CornerDownLeft, Shield, Terminal
} from "lucide-react";
import ReactMarkdown from "react-markdown";

interface CareerSuiteProps {
  userEmail: string;
  subscriptionType: "free" | "pro" | "jarvis";
  resumeTextContext?: string;
  onNotification: (msg: string, type: "success" | "error") => void;
}

interface Message {
  role: "user" | "jarvis";
  content: string;
}

export default function CareerSuite({ userEmail, subscriptionType, resumeTextContext = "", onNotification }: CareerSuiteProps) {
  const [activeSegment, setActiveSegment] = useState<"coach" | "cover" | "prep" | "matches">("coach");
  const [copiedText, setCopiedText] = useState(false);

  // --- JARVIS Chat Coach States ---
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { role: "jarvis", content: "Greetings candidate. I am JARVIS, your neural career alignment coach. Let us optimize your professional presentation, master package negotiations, or simulate technical FAANG interview loops. What is your directive?" }
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  // --- Cover Letter States ---
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [extraCompany, setExtraCompany] = useState("");
  const [coverOutput, setCoverOutput] = useState("");
  const [coverLoading, setCoverLoading] = useState(false);

  // --- Interview Prep States ---
  const [prepRole, setPrepRole] = useState("");
  const [prepCo, setPrepCo] = useState("");
  const [prepSkills, setPrepSkills] = useState("");
  const [prepOutput, setPrepOutput] = useState("");
  const [prepLoading, setPrepLoading] = useState(false);

  // --- Matches States ---
  const [matchPref, setMatchPref] = useState("Remote & Hybrid");
  const [matchOutput, setMatchOutput] = useState("");
  const [matchLoading, setMatchLoading] = useState(false);

  const handleCopyClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    onNotification("Copied to clipboard successfully!", "success");
    setTimeout(() => setCopiedText(false), 2000);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    if (subscriptionType !== "jarvis") {
      alert("Cognitive JARVIS Chat is strictly restricted to JARVIS Premium users. Please upgrade!");
      return;
    }

    const nextUserMsg: Message = { role: "user", content: chatInput };
    setMessages(prev => [...prev, nextUserMsg]);
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await fetch("/api/ai/career-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail,
          messages: [...messages, nextUserMsg]
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessages(prev => [...prev, { role: "jarvis", content: data.reply }]);
    } catch (err: any) {
      onNotification(`Dialogue channel failure: ${err.message}`, "error");
    } finally {
      setChatLoading(false);
    }
  };

  const handleGenerateCoverLetter = async () => {
    if (!jobTitle || !company) {
      alert("Please specify Target Job Title and Company.");
      return;
    }

    setCoverLoading(true);
    try {
      const res = await fetch("/api/ai/cover-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail,
          jobTitle,
          company,
          resumeSummary: resumeTextContext || "Standard active candidate CV details.",
          companyDetails: extraCompany
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setCoverOutput(data.coverLetter);
      onNotification("Tailored Cover Letter created successfully!", "success");
    } catch (err: any) {
      onNotification(`Failed to run Cover Letter tailor: ${err.message}`, "error");
    } finally {
      setCoverLoading(false);
    }
  };

  const handleGenerateInterviewPrep = async () => {
    if (!prepRole) {
      alert("Please specify the Target Interview Role.");
      return;
    }

    setPrepLoading(true);
    try {
      const res = await fetch("/api/ai/interview-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail,
          jobTitle: prepRole,
          company: prepCo,
          skillsText: prepSkills || resumeTextContext?.substring(0, 500)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setPrepOutput(data.prepTemplate);
      onNotification("STAR prep template aggregated successfully!", "success");
    } catch (err: any) {
      onNotification(`Failed to compile Q&A deck: ${err.message}`, "error");
    } finally {
      setPrepLoading(false);
    }
  };

  const handleRunPredictiveMatches = async () => {
    setMatchLoading(true);
    try {
      const res = await fetch("/api/ai/job-matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail,
          resumeText: resumeTextContext || "Generic applicant CV with tech focus",
          locationInterest: matchPref
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMatchOutput(data.recommendations);
      onNotification("Strategic match forecasts compiled successfully!", "success");
    } catch (err: any) {
      onNotification(`Job alignment process failure: ${err.message}`, "error");
    } finally {
      setMatchLoading(false);
    }
  };

  // Guard locks on entire Career tabs for non-premium users
  if (subscriptionType !== "jarvis") {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center max-w-sm mx-auto my-12 space-y-6">
        <div className="h-16 w-16 rounded-full bg-cyan-950/40 text-cyan-400 border border-cyan-800/20 flex items-center justify-center mx-auto animate-pulse">
          <Bot className="h-8 w-8 text-cyan-500" />
        </div>
        <div className="space-y-2">
          <h3 className="text-base font-bold text-white uppercase tracking-widest font-mono">Cognitive Hub Locked</h3>
          <p className="text-xs text-slate-500 font-semibold leading-relaxed">
            Holographic JARVIS career consultancies, automated cover letter compilers, and diagnostic STAR interview prep systems require the supercharged <strong className="text-cyan-400">JARVIS Premium License</strong>.
          </p>
        </div>
        <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-none text-left font-serif text-[11px] italic text-slate-455">
          ✨ "Unlock dynamic STAR answers, AI cover templates, and interactive dialogues instantly on the billing dashboard."
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start text-left select-none">
      {/* Sidebar Rail: Module Navigator */}
      <div className="lg:col-span-3 space-y-2.5">
        <button
          onClick={() => setActiveSegment("coach")}
          className={`w-full p-4 border rounded-2xl text-left flex items-start gap-3 transition ${
            activeSegment === "coach"
              ? "border-cyan-500 bg-cyan-950/15"
              : "border-slate-850 hover:border-slate-750 bg-slate-900"
          }`}
        >
          <Bot className={`h-5 w-5 mt-0.5 ${activeSegment === "coach" ? "text-cyan-400" : "text-slate-400"}`} />
          <div className="text-xs">
            <h4 className="font-bold text-white uppercase font-mono">JARVIS Holo Coach</h4>
            <p className="text-[10px] text-slate-500 mt-0.5">Neural dialogue coach</p>
          </div>
        </button>

        <button
          onClick={() => setActiveSegment("cover")}
          className={`w-full p-4 border rounded-2xl text-left flex items-start gap-3 transition ${
            activeSegment === "cover"
              ? "border-cyan-500 bg-cyan-950/15"
              : "border-slate-850 hover:border-slate-750 bg-slate-900"
          }`}
        >
          <FileText className={`h-5 w-5 mt-0.5 ${activeSegment === "cover" ? "text-cyan-400" : "text-slate-400"}`} />
          <div className="text-xs">
            <h4 className="font-bold text-white uppercase font-mono">Cover Letter Tailor</h4>
            <p className="text-[10px] text-slate-500 mt-0.5">Create formal templates</p>
          </div>
        </button>

        <button
          onClick={() => setActiveSegment("prep")}
          className={`w-full p-4 border rounded-2xl text-left flex items-start gap-3 transition ${
            activeSegment === "prep"
              ? "border-cyan-500 bg-cyan-950/15"
              : "border-slate-850 hover:border-slate-750 bg-slate-900"
          }`}
        >
          <HelpCircle className={`h-5 w-5 mt-0.5 ${activeSegment === "prep" ? "text-cyan-400" : "text-slate-400"}`} />
          <div className="text-xs">
            <h4 className="font-bold text-white uppercase font-mono">Interview Preparator</h4>
            <p className="text-[10px] text-slate-500 mt-0.5">Aggregate STAR answers</p>
          </div>
        </button>

        <button
          onClick={() => setActiveSegment("matches")}
          className={`w-full p-4 border rounded-2xl text-left flex items-start gap-3 transition ${
            activeSegment === "matches"
              ? "border-cyan-500 bg-cyan-950/15"
              : "border-slate-850 hover:border-slate-750 bg-slate-900"
          }`}
        >
          <Briefcase className={`h-5 w-5 mt-0.5 ${activeSegment === "matches" ? "text-cyan-400" : "text-slate-400"}`} />
          <div className="text-xs">
            <h4 className="font-bold text-white uppercase font-mono">Job Match Forecasts</h4>
            <p className="text-[10px] text-slate-500 mt-0.5">Position alignment analytics</p>
          </div>
        </button>

        {/* Security watermark */}
        <div className="p-3.5 bg-slate-950/50 border border-slate-850 text-[10px] text-slate-500 space-y-1 rounded-2xl font-mono">
          <span className="text-cyan-500 font-bold tracking-widest block uppercase">JARVIS ENGINE: V3.9</span>
          <p>Full secure quantum telemetry logs logging enabled.</p>
        </div>
      </div>

      {/* Main Forum: Selected Module Display */}
      <div className="lg:col-span-9 bg-slate-900 border border-slate-800 rounded-3xl p-6 min-h-[500px] flex flex-col justify-between">
        
        {/* SEGMENT 1: Neural Coach Chat screen */}
        {activeSegment === "coach" && (
          <div className="flex flex-col h-full justify-between space-y-6">
            <div className="space-y-1 pb-4 border-b border-slate-800">
              <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-cyan-400">ACTIVE DL-7 CHATROOM</span>
              <h3 className="text-lg font-bold text-white uppercase">Neural Dialogue Coach Terminal</h3>
              <p className="text-xs text-slate-400 font-semibold leading-relaxed">Leverage the holocoach to rehearse elevator speeches, negotiate job letters, or rewrite tricky resume listings.</p>
            </div>

            {/* Conversation list */}
            <div className="flex-1 space-y-4 max-h-[350px] overflow-y-auto pr-2 scrollbar-thin">
              {messages.map((m, idx) => (
                <div key={idx} className={`p-4 rounded-2xl border text-xs max-w-2xl leading-relaxed flex gap-3 ${
                  m.role === "jarvis"
                    ? "border-cyan-500/20 bg-cyan-950/10 text-cyan-200 self-start text-left"
                    : "border-slate-800 bg-slate-950 text-slate-200 self-end text-left ml-auto"
                }`}>
                  <span className="text-lg select-ignore">{m.role === "jarvis" ? "🤖" : "👤"}</span>
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-mono text-slate-500 font-bold tracking-wider block">{m.role === "jarvis" ? "JARVIS AI SYSTEM" : "CANDIDATE"}</span>
                    <p className="font-semibold">{m.content}</p>
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex items-center gap-2 p-3 text-cyan-400 font-mono text-[10px] uppercase font-bold tracking-wider">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" /> JARVIS is computing...
                </div>
              )}
            </div>

            {/* Chat Input form */}
            <form onSubmit={handleSendMessage} className="relative flex items-center mt-3 no-print">
              <input
                type="text"
                required
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask JARVIS: 'Rehearse a salary negotiations call for a Senior React position...'"
                className="w-full text-xs pl-4 pr-12 py-3.5 border border-slate-800 bg-slate-950 text-slate-100 placeholder:text-slate-650 rounded-2xl focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
              <button
                type="submit"
                className="absolute right-3.5 p-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg transition cursor-pointer"
                title="Transmit"
              >
                <CornerDownLeft className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {/* SEGMENT 2: Cover Letter Tailor */}
        {activeSegment === "cover" && (
          <div className="space-y-5 text-left">
            <div className="space-y-1 pb-4 border-b border-slate-800">
              <span className="text-[9px] font-mono tracking-widest text-cyan-400 font-bold uppercase">MODULE: TAILORED_LETTER</span>
              <h3 className="text-lg font-bold text-white uppercase">Automated Cover Letter Tailor</h3>
              <p className="text-xs text-slate-400 font-semibold">Generates professional formal templates customized to target company goals in seconds.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Job Title / Role</label>
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Staff Machine Learning Engineer"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Target Company</label>
                <input
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="SpaceX"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="text-[10px] text-slate-500 font-bold uppercase font-mono block">Extra Company Details (Optional)</label>
                <textarea
                  value={extraCompany}
                  onChange={(e) => setExtraCompany(e.target.value)}
                  placeholder="Mission to Mars, heavy focus on rust development, aerospace telemetry..."
                  rows={2}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder:text-slate-700"
                />
              </div>
            </div>

            <button
              onClick={handleGenerateCoverLetter}
              disabled={coverLoading}
              className="py-3 px-4 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {coverLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>Compile Tailored Letter <ArrowRight className="h-4 w-4" /></>
              )}
            </button>

            {coverOutput && (
              <div className="mt-4 border border-slate-800 bg-slate-950 rounded-2xl p-5 relative select-text leading-relaxed text-xs">
                <div className="absolute top-3 right-3 flex items-center gap-1.5 no-print">
                  <button
                    onClick={() => handleCopyClipboard(coverOutput)}
                    className="p-1 px-2.5 border border-slate-850 hover:bg-slate-900 text-slate-400 hover:text-white rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedText ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedText ? "Copied" : "Copy Copy"}
                  </button>
                </div>

                <div className="whitespace-pre-line text-slate-200 mt-4 leading-relaxed font-semibold">
                  {coverOutput}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SEGMENT 3: STAR Interview Preparator */}
        {activeSegment === "prep" && (
          <div className="space-y-5">
            <div className="space-y-1 pb-4 border-b border-slate-800">
              <span className="text-[9px] font-mono tracking-widest text-cyan-400 font-bold uppercase">MODULE: INTERVIEW_Q_A</span>
              <h3 className="text-lg font-bold text-white uppercase">STAR Interview Q&A compiler</h3>
              <p className="text-xs text-slate-400 font-semibold">Prepares custom loops of challenging questions and high-impact STAR answers aligned with core technical metrics.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Target Interview Position</label>
                <input
                  type="text"
                  required
                  value={prepRole}
                  onChange={(e) => setPrepRole(e.target.value)}
                  placeholder="Lead Solutions Architect"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Company Team Context</label>
                <input
                  type="text"
                  value={prepCo}
                  onChange={(e) => setPrepCo(e.target.value)}
                  placeholder="Google / Cloud Core"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100"
                />
              </div>
            </div>

            <button
              onClick={handleGenerateInterviewPrep}
              disabled={prepLoading}
              className="py-3 px-4 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {prepLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>Compile Prep Deck <ArrowRight className="h-4 w-4" /></>
              )}
            </button>

            {prepOutput && (
              <div className="mt-4 border border-slate-800 bg-slate-950 text-slate-200 rounded-2xl p-5 relative select-text leading-relaxed text-xs">
                <div className="absolute top-3 right-3 no-print">
                  <button
                    onClick={() => handleCopyClipboard(prepOutput)}
                    className="p-1 px-2.5 border border-slate-850 hover:bg-slate-900 text-slate-400 hover:text-white rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Code Deck
                  </button>
                </div>
                <div className="markdown-body text-slate-300 space-y-3 font-mono leading-relaxed mt-6">
                  <ReactMarkdown>{prepOutput}</ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SEGMENT 4: Job Match forecasts */}
        {activeSegment === "matches" && (
          <div className="space-y-5">
            <div className="space-y-1 pb-4 border-b border-slate-800">
              <span className="text-[9px] font-mono tracking-widest text-cyan-400 font-bold uppercase">MODULE: Predictive_MATCHES</span>
              <h3 className="text-lg font-bold text-white uppercase">Predictive Position alignment Forecasts</h3>
              <p className="text-xs text-slate-400 font-semibold flex-wrap">Forecasts top high match corporate roles matching your active resume credentials.</p>
            </div>

            <div className="space-y-3 text-xs text-left font-semibold">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Location & Workspace preference</label>
              <select
                value={matchPref}
                onChange={(e) => setMatchPref(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950 font-mono text-slate-200"
              >
                <option value="Remote Preferred">Remote Preferred</option>
                <option value="Hybrid (San Francisco, NY)">Hybrid (San Francisco, NY)</option>
                <option value="Global Offices (Europe, Tokyo)">Global Offices (Europe, Tokyo)</option>
                <option value="Any location in progress">Any location in progress</option>
              </select>
            </div>

            <button
              onClick={handleRunPredictiveMatches}
              disabled={matchLoading}
              className="py-3 px-4 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {matchLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>Run Predictive Match <ArrowRight className="h-4 w-4" /></>
              )}
            </button>

            {matchOutput && (
              <div className="mt-4 border border-slate-800 bg-slate-950 text-slate-200 rounded-2xl p-5 relative select-text leading-relaxed text-xs text-left">
                <div className="absolute top-3 right-3 no-print">
                  <button
                    onClick={() => handleCopyClipboard(matchOutput)}
                    className="p-1 px-2.5 border border-slate-850 hover:bg-slate-900 text-slate-400 hover:text-white rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Forecasts
                  </button>
                </div>
                <div className="whitespace-pre-line text-slate-300 mt-6 font-mono leading-relaxed font-semibold">
                  {matchOutput}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
