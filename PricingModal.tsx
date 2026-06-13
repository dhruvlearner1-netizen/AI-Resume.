import React, { useState } from "react";
import { Check, X, Shield, RefreshCw, CreditCard, ArrowRight, Star, Flame, Code } from "lucide-react";

interface PricingModalProps {
  userEmail: string;
  currentPlan: "free" | "pro" | "jarvis";
  onSuccess: (updatedPlan: string) => void;
  onClose: () => void;
}

export default function PricingModal({ userEmail, currentPlan, onSuccess, onClose }: PricingModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<"pro" | "jarvis" | null>(null);
  const [gateway, setGateway] = useState<"stripe" | "razorpay">("stripe");
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardExpiry, setCardExpiry] = useState("12/28");
  const [cardCvv, setCardCvv] = useState("452");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    
    setIsProcessing(true);
    setError(null);

    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: userEmail,
          plan: selectedPlan,
          gateway
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Payment routing err.");

      onSuccess(selectedPlan);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-5xl shadow-2xl overflow-hidden relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left panel: Plans directory */}
          <div className="lg:col-span-7 p-6 md:p-8 space-y-6">
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase font-bold tracking-widest text-violet-400 font-mono">PROMPT PLANS METRICS</span>
              <h2 className="text-2xl font-black text-white">Choose Your Professional License</h2>
              <p className="text-xs text-slate-400 font-medium">Upgrade options to optimize your corporate CV evaluation standards.</p>
            </div>

            {/* Plan Boxes */}
            <div className="space-y-4">
              {/* Free Plan */}
              <div className={`p-4 rounded-2xl border transition ${
                currentPlan === "free" ? "border-slate-700 bg-slate-950/40" : "border-slate-850 bg-slate-900/30"
              }`}>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xs font-black uppercase text-slate-400 flex items-center gap-1.5 font-mono">
                      FREE ENTRY PLAN
                      {currentPlan === "free" && <span className="text-[9px] bg-slate-800 text-slate-300 font-bold tracking-wider px-2 py-0.5 rounded-lg">ACTIVE IN PROGRESS</span>}
                    </h3>
                    <p className="text-xl font-extrabold text-white">
                      $0 <span className="text-xs text-slate-500 font-semibold lowercase">/ forever</span>
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono font-bold">Standard</span>
                </div>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-1 mt-3 text-[11px] text-slate-400 font-medium list-none">
                  <li className="flex items-center gap-1.5">✓ Max 3 Resume Scans</li>
                  <li className="flex items-center gap-1.5">✓ Max 3 Builder Resumes</li>
                  <li className="flex items-center gap-1.5">✓ Professional Template</li>
                  <li className="flex items-center gap-1.5">✓ Standard ATS Checker</li>
                </ul>
              </div>

              {/* Pro Plan */}
              <div className={`p-4.5 rounded-2xl border transition-all relative ${
                selectedPlan === "pro" 
                  ? "border-violet-500 bg-violet-950/15 ring-2 ring-violet-500/20" 
                  : currentPlan === "pro"
                  ? "border-emerald-600 bg-slate-950/40"
                  : "border-slate-800 bg-slate-900/40 hover:border-slate-750"
              }`}>
                {currentPlan === "pro" && (
                  <span className="absolute top-3 right-3 text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-900/40 font-bold tracking-wider px-2 py-0.5 rounded-lg font-mono">
                    YOUR CURRENT SUBSCRIBED SPOT
                  </span>
                )}
                
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xs font-black uppercase text-violet-400 flex items-center gap-1.5 font-mono">
                      <Star className="h-4 w-4" /> PRO CAREER PLAN
                    </h3>
                    <p className="text-xl font-extrabold text-white">
                      $19 <span className="text-xs text-slate-500 font-semibold lowercase">/ month</span>
                    </p>
                  </div>
                  {currentPlan !== "pro" && (
                    <button
                      onClick={() => setSelectedPlan("pro")}
                      className="px-3 py-1.5 text-[9px] bg-violet-600 hover:bg-violet-700 text-white font-bold tracking-widest rounded-lg transition uppercase font-mono cursor-pointer"
                    >
                      SELECT TARGET
                    </button>
                  )}
                </div>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-3.5 text-[11px] text-slate-300 font-semibold list-none">
                  <li className="flex items-center gap-1.5">✓ <strong className="text-violet-400">Unlimited</strong> CV Scans</li>
                  <li className="flex items-center gap-1.5">✓ <strong className="text-violet-400">Unlimited</strong> Built Resumes</li>
                  <li className="flex items-center gap-1.5">✓ 5 Elegant Templates</li>
                  <li className="flex items-center gap-1.5">✓ Advanced Score Audits</li>
                </ul>
              </div>

              {/* JARVIS Premium Plan */}
              <div className={`p-4.5 rounded-2xl border transition-all relative ${
                selectedPlan === "jarvis" 
                  ? "border-cyan-500 bg-cyan-950/15 ring-2 ring-cyan-500/20" 
                  : currentPlan === "jarvis"
                  ? "border-emerald-600 bg-slate-950/40"
                  : "border-slate-800 bg-slate-900/40 hover:border-slate-750"
              }`}>
                <span className="absolute top-2.5 right-20 text-[8px] bg-cyan-950 text-cyan-400 border border-cyan-800/40 font-bold tracking-wider px-2 py-0.5 rounded-none font-mono">
                  HUD SYSTEM INCLUDED
                </span>

                {currentPlan === "jarvis" && (
                  <span className="absolute top-3 right-3 text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-900/40 font-bold tracking-wider px-2 py-0.5 rounded-lg font-mono">
                    YOUR CURRENT SUBSCRIBED SPOT
                  </span>
                )}

                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xs font-black uppercase text-cyan-400 flex items-center gap-1.5 font-mono">
                      <Flame className="h-4 w-4 text-cyan-450" /> JARVIS COGNITIVE PLAN
                    </h3>
                    <p className="text-xl font-extrabold text-white">
                      $49 <span className="text-xs text-slate-500 font-semibold lowercase">/ month</span>
                    </p>
                  </div>
                  {currentPlan !== "jarvis" && (
                    <button
                      onClick={() => setSelectedPlan("jarvis")}
                      className="px-3 py-1.5 text-[9px] bg-cyan-600 hover:bg-cyan-700 text-white font-bold tracking-widest rounded-lg transition uppercase font-mono cursor-pointer"
                    >
                      SELECT TARGET
                    </button>
                  )}
                </div>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-3.5 text-[11px] text-slate-300 font-semibold list-none">
                  <li className="flex items-center gap-1.5">✓ <strong className="text-cyan-400">All Visual CV Templates</strong></li>
                  <li className="flex items-center gap-1.5">✓ JARVIS Holographic Coach</li>
                  <li className="flex items-center gap-1.5">✓ AI cover letter generator</li>
                  <li className="flex items-center gap-1.5">✓ Q&A Interview loop prep</li>
                  <li className="flex items-center gap-1.5">✓ Matching alignment forecasts</li>
                  <li className="flex items-center gap-1.5">✓ Advanced Career Analytics</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Right panel: Checkout sheet */}
          <div className="lg:col-span-5 bg-slate-950 p-6 md:p-8 border-t lg:border-t-0 lg:border-l border-slate-850 flex flex-col justify-between">
            {selectedPlan ? (
              <form onSubmit={handleCheckout} className="space-y-5">
                <div className="space-y-1.5 text-left">
                  <span className="text-[9px] bg-slate-900 border border-slate-800 text-slate-400 font-mono uppercase px-2 py-1 rounded-none font-bold">
                    Secure checkout gateway
                  </span>
                  <h3 className="text-sm font-bold text-white uppercase mt-2.5">
                    Upgrade to {selectedPlan.toUpperCase()} TIER
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">Enter details to initiate high security sandboxed payment loop.</p>
                </div>

                {error && (
                  <div className="p-3 bg-red-950/20 text-red-300 border border-red-900/40 rounded-xl text-xs font-bold text-left">
                    {error}
                  </div>
                )}

                {/* Gateway Switcher */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setGateway("stripe")}
                    className={`py-2 rounded-xl border text-center font-bold tracking-wider font-mono transition cursor-pointer ${
                      gateway === "stripe"
                        ? "border-violet-500 text-violet-400 bg-violet-950/10"
                        : "border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    STRIPE
                  </button>
                  <button
                    type="button"
                    onClick={() => setGateway("razorpay")}
                    className={`py-2 rounded-xl border text-center font-bold tracking-wider font-mono transition cursor-pointer ${
                      gateway === "razorpay"
                        ? "border-cyan-500 text-cyan-400 bg-cyan-950/10"
                        : "border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    RAZORPAY
                  </button>
                </div>

                {/* Card input forms */}
                <div className="space-y-3.5 text-left text-xs">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase tracking-wider font-bold text-slate-500 font-mono block">Name on Card</label>
                    <input
                      type="text"
                      required
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      placeholder="Alexander Mercer"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] uppercase tracking-wider font-bold text-slate-500 font-mono block">Credit Card Number</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        maxLength={19}
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4242 4242 4242 4242"
                        className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-100 placeholder:text-slate-650 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                      />
                      <CreditCard className="absolute top-3 left-3.5 h-4 w-4 text-slate-500 pointer-events-none" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase tracking-wider font-bold text-slate-500 font-mono block">Expiry</label>
                      <input
                        type="text"
                        required
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-100 placeholder:text-slate-600 text-center focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase tracking-wider font-bold text-slate-500 font-mono block">CVV</label>
                      <input
                        type="password"
                        required
                        maxLength={3}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="***"
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-100 placeholder:text-slate-650 text-center focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Amount details info */}
                <div className="border border-slate-850 p-3 rounded-xl bg-slate-900/30 text-xs text-left">
                  <div className="flex justify-between font-semibold text-slate-400">
                    <span>Subtotal:</span>
                    <span>${selectedPlan === "pro" ? "19.00" : "49.00"}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-slate-400 mt-1">
                    <span>VAT (Simulated):</span>
                    <span>$0.00</span>
                  </div>
                  <div className="flex justify-between font-black text-white mt-1.5 pt-1.5 border-t border-slate-850">
                    <span>Total Amount Charged:</span>
                    <span className="text-violet-400">${selectedPlan === "pro" ? "19.00" : "49.00"} USD</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl py-3 text-xs font-bold transition shadow-lg shadow-emerald-500/10 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {isProcessing ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Confirm & Pay Via {gateway.toUpperCase()}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* If no plan selected yet */
              <div className="flex flex-col items-center justify-center text-center py-12 px-4 h-full space-y-4">
                <div className="h-14 w-14 rounded-full bg-slate-900 flex items-center justify-center border border-slate-800 text-slate-400 animate-pulse">
                  💳
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider">Gateway Pre-auth Standby</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed font-semibold">
                    Select a target license plan on the left side menu to initialize our high safety transaction console.
                  </p>
                </div>
              </div>
            )}

            {/* Compliance footnote */}
            <div className="border-t border-slate-850 pt-4 text-center text-[10px] text-slate-500 flex items-center gap-1.5 justify-center mt-3">
              <Shield className="h-3.5 w-3.5 text-slate-600" />
              <span>Full PCI compliant sandboxed gateway. Simulated tokenization active.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
