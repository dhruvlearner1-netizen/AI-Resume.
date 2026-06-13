import React, { useState } from "react";
import { Sparkles, FileCheck2, Lock, ArrowRight, RefreshCw, Mail, User as UserIcon, Shield, ChevronRight, HelpCircle } from "lucide-react";

interface AuthScreenProps {
  onAuthSuccess: (session: any) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

export default function AuthScreen({ onAuthSuccess, theme, onToggleTheme }: AuthScreenProps) {
  // Modes: "login" | "register" | "forgot" | "verify"
  const [authMode, setAuthMode] = useState<"login" | "register" | "forgot" | "verify">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Quick Demo Preload trigger
  const handlePreloadDemo = (role: "admin" | "candidate") => {
    if (role === "admin") {
      setEmail("admin@resumescorer.com");
      setPassword("admin123");
      setAuthMode("login");
    } else {
      setEmail("candidate@careersystem.com");
      setPassword("candidate123");
      setFullName("Alexander Mercer");
      setAuthMode("login");
    }
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!email.trim()) {
      setError("Email address is required.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (authMode === "register") {
      if (!fullName.trim()) {
        setError("Please enter your full name.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      try {
        setLoading(true);
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password, fullName: fullName.trim() }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Signup failed.");

        setMessage("Account created successfully! Check your mailbox. Please verify your email below.");
        setAuthMode("verify");
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    } else if (authMode === "login") {
      if (!password) {
        setError("Password is required.");
        return;
      }

      try {
        setLoading(true);
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Authentication failed.");

        onAuthSuccess(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    } else if (authMode === "forgot") {
      if (password.length < 6) {
        setError("New password must be at least 6 characters.");
        return;
      }
      try {
        setLoading(true);
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), newPassword: password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Reset failed.");

        setMessage("Password updated successfully! You can now sign in.");
        setAuthMode("login");
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    } else if (authMode === "verify") {
      try {
        setLoading(true);
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim() }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Verification failed.");

        // Automatically log them in
        setMessage("Email verified successfully! Logging you in...");
        setTimeout(async () => {
          try {
            const loginRes = await fetch("/api/auth/login", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: email.trim(), password: password || "welcome123" }), // pass might be empty on direct verify
            });
            const loginData = await loginRes.json();
            if (loginRes.ok) {
              onAuthSuccess(loginData);
            } else {
              setAuthMode("login");
            }
          } catch {
            setAuthMode("login");
          }
        }, 1200);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleGoogleLogin = () => {
    setLoading(true);
    setError(null);
    
    // Realistic prompt screen simulation
    setTimeout(async () => {
      try {
        const dummyGoogleEmail = email.trim() || `googlecandidate_${Math.floor(Math.random() * 900)}@gmail.com`;
        const res = await fetch("/api/auth/google", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: dummyGoogleEmail, fullName: fullName || "Google Applicant" }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Google auth process crashed.");
        
        onAuthSuccess(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 relative font-sans overflow-hidden">
      {/* Visual background neon decor */}
      <div className="absolute top-1/4 left-1/4 h-80 w-80 rounded-full bg-violet-600/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 h-80 w-80 rounded-full bg-blue-600/10 blur-[120px] pointer-events-none"></div>

      <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
        {/* Left Rails: Product overview */}
        <div className="lg:col-span-6 space-y-6 text-left p-2 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xl shadow-violet-500/25">
              <FileCheck2 className="h-6 w-6" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-violet-400 font-mono">
                AI REVOLUTION CAREER SUITE
              </span>
              <h1 className="text-xl font-extrabold text-white leading-none">
                AI Resume Career System
              </h1>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-3xl md:text-4xl font-black tracking-tight text-white leading-tight">
              SaaS Career Suite powered by <span className="text-violet-400">Gemini 3.5 AI</span>
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed font-medium">
              Join the ultimate talent benchmark platform. Seamlessly build ATS compliant visual resumes, evaluate scoring layouts, generate cover letters, and consult with our advanced <strong className="text-purple-300">JARVIS Assistant Holo Coach</strong> inside one subscription.
            </p>
          </div>

          {/* SaaS Core details */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/45 hover:border-slate-700 transition">
              <span className="text-lg">🎯</span>
              <h4 className="text-xs font-bold text-slate-200 mt-1">98% ATS Hitrate</h4>
              <p className="text-[10px] text-slate-500 mt-0.5">Optimized parsing formats</p>
            </div>
            <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/45 hover:border-slate-700 transition">
              <span className="text-lg">🤖</span>
              <h4 className="text-xs font-bold text-slate-200 mt-1">JARVIS HUD Coach</h4>
              <p className="text-[10px] text-slate-500 mt-0.5">Interactive futuristic panel</p>
            </div>
            <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/45 hover:border-slate-700 transition">
              <span className="text-lg">📄</span>
              <h4 className="text-xs font-bold text-slate-200 mt-1">Multi-Template Builder</h4>
              <p className="text-[10px] text-slate-500 mt-0.5">Save, edit, print clean PDFs</p>
            </div>
            <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/45 hover:border-slate-700 transition">
              <span className="text-lg">💳</span>
              <h4 className="text-xs font-bold text-slate-200 mt-1">Gateway Integrated</h4>
              <p className="text-[10px] text-slate-500 mt-0.5">Instant Stripe & Razorpay</p>
            </div>
          </div>
        </div>

        {/* Right card: Authentication form */}
        <div className="lg:col-span-6">
          <div className="bg-slate-900/80 border border-slate-800 backdrop-blur-xl rounded-2xl shadow-2xl p-6.5 space-y-5">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">
                {authMode === "login" && "Welcome back!"}
                {authMode === "register" && "Create your system account"}
                {authMode === "forgot" && "Reset System credentials"}
                {authMode === "verify" && "Verify Email Address"}
              </h3>
              <p className="text-xs text-slate-400 font-medium leading-relaxed">
                {authMode === "login" && "Enter credentials to unlock your career workspace dashboard."}
                {authMode === "register" && "Register now to start compiling and benchmarking your resumes."}
                {authMode === "forgot" && "Specify email and set a new password securely."}
                {authMode === "verify" && `We've sent a simulated security confirmation. Tap Verify to activate.`}
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-950/20 text-red-300 border border-red-900/40 text-xs font-bold">
                ⚠️ {error}
              </div>
            )}

            {message && (
              <div className="p-3.5 rounded-xl bg-emerald-950/20 text-emerald-300 border border-emerald-900/40 text-xs font-bold">
                ✓ {message}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {authMode === "register" && (
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider font-bold text-slate-500 font-mono">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full text-xs px-3.5 py-3 rounded-xl border border-slate-800 bg-slate-950/65 text-slate-100 placeholder:text-slate-650 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider font-bold text-slate-500 font-mono">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  disabled={authMode === "verify"}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full text-xs px-3.5 py-3 rounded-xl border border-slate-800 bg-slate-950/65 text-slate-100 placeholder:text-slate-650 focus:outline-none focus:ring-1 focus:ring-violet-500 disabled:opacity-50"
                />
              </div>

              {authMode !== "verify" && (
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-[9px] uppercase tracking-wider font-bold text-slate-500 font-mono">
                      {authMode === "forgot" ? "New Security Password" : "Password"}
                    </label>
                    {authMode === "login" && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode("forgot");
                          setError(null);
                        }}
                        className="text-[10px] text-violet-400 hover:underline hover:text-violet-300"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full text-xs px-3.5 py-3 rounded-xl border border-slate-800 bg-slate-950/65 text-slate-100 placeholder:text-slate-650 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  />
                </div>
              )}

              {authMode === "register" && (
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider font-bold text-slate-500 font-mono">Confirm Security Password</label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full text-xs px-3.5 py-3 rounded-xl border border-slate-800 bg-slate-950/65 text-slate-100 placeholder:text-slate-650 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-violet-600 hover:bg-violet-750 text-white rounded-xl py-3 text-xs font-bold transition shadow-lg shadow-violet-600/10 cursor-pointer hover:shadow-violet-600/25 flex items-center justify-center gap-1.5"
              >
                {loading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    {authMode === "login" && "Login Secure Plane"}
                    {authMode === "register" && "Accept terms & Sign Up"}
                    {authMode === "forgot" && "Confirm Password Reset"}
                    {authMode === "verify" && "Verify Account State"}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Simulated Google Button */}
            {authMode === "login" && (
              <div className="space-y-3">
                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-800"></div>
                  <span className="flex-shrink mx-4 text-[9px] text-slate-500 uppercase font-mono">Or secure connect with</span>
                  <div className="flex-grow border-t border-slate-800"></div>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="w-full border border-slate-800 bg-slate-950/40 hover:bg-slate-950 text-slate-200 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                    <path fill="#EA4335" d="M12 5.04c1.62 0 3.1.56 4.25 1.66l3.17-3.17C17.43 1.62 14.92 1 12 1 7.37 1 3.4 3.66 1.48 7.56l3.77 2.92c.9-2.73 3.43-4.44 6.75-4.44z"/>
                    <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.33H12v4.4h6.46c-.28 1.48-1.12 2.73-2.38 3.58l3.7 2.87c2.16-1.99 3.41-4.91 3.41-8.52z"/>
                    <path fill="#FBBC05" d="M5.25 14.75a7.19 7.19 0 0 1 0-4.5L1.48 7.33A11.94 11.94 0 0 0 0 12c0 1.69.35 3.3 1.48 4.67l3.77-2.92z"/>
                    <path fill="#34A853" d="M12 23c3.24 0 5.97-1.07 7.96-2.92l-3.7-2.87c-1.03.69-2.34 1.1-4.26 1.1-3.32 0-5.85-1.71-6.75-4.44L1.48 16.8C3.4 20.7 7.37 23 12 23z"/>
                  </svg>
                  Connect Google SSO
                </button>
              </div>
            )}

            {/* Footer switcher */}
            <div className="border-t border-slate-800 pt-4 text-center text-xs text-slate-500">
              {authMode === "login" ? (
                <p>
                  Don't have an account?{" "}
                  <button
                    onClick={() => {
                      setAuthMode("register");
                      setError(null);
                      setMessage(null);
                    }}
                    className="text-violet-400 font-bold hover:underline"
                  >
                    Register free
                  </button>
                </p>
              ) : (
                <p>
                  Back to login portal?{" "}
                  <button
                    onClick={() => {
                      setAuthMode("login");
                      setError(null);
                      setMessage(null);
                    }}
                    className="text-violet-400 font-bold hover:underline"
                  >
                    Sign in
                  </button>
                </p>
              )}
            </div>

            {/* Preload simulation accounts */}
            <div className="pt-2 border-t border-slate-850/80 text-center space-y-2">
              <span className="text-[8px] uppercase tracking-wider text-slate-500 font-mono block">Simulated Demo Credentials</span>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePreloadDemo("candidate")}
                  className="px-2 py-1 border border-slate-800 rounded bg-slate-950/80 text-[10px] text-slate-300 font-semibold hover:border-violet-500 transition cursor-pointer"
                >
                  Candidate Mode
                </button>
                <button
                  type="button"
                  onClick={() => handlePreloadDemo("admin")}
                  className="px-2 py-1 border border-slate-850 rounded bg-slate-950/85 text-[10px] text-amber-500 hover:border-amber-500 font-mono transition cursor-pointer"
                >
                  admin@resumescorer.com
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
