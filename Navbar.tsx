import React from "react";
import { User } from "../types";
import { LogOut, Shield, User as UserIcon } from "lucide-react";

interface NavbarProps {
  user: User | null;
  onLogout: () => void;
  isAdminMode: boolean;
  onToggleAdminView: (val: boolean) => void;
  hasReports: boolean;
}

export default function Navbar({
  user,
  onLogout,
  isAdminMode,
  onToggleAdminView,
  hasReports,
}: NavbarProps) {
  return (
    <header className="border-b border-[#E5E1DA] dark:border-gray-800 bg-[#FDFCFB]/95 dark:bg-gray-950/95 sticky top-0 z-50 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3.5 cursor-pointer" onClick={() => onToggleAdminView(false)}>
            <div className="flex h-10 w-10 items-center justify-center bg-[#1A1A1A] dark:bg-[#EAE6DF] text-white dark:text-[#1A1A1A] font-bold text-xl rounded-none">
              R
            </div>
            <div>
              <h1 className="font-serif italic text-xl md:text-2xl tracking-tight font-light uppercase text-[#1A1A1A] dark:text-[#EAE6DF] leading-none transition-colors duration-200">
                Resume<span className="font-bold not-italic text-stone-600 dark:text-stone-400">Scorer</span>
              </h1>
              <p className="text-[9px] uppercase tracking-widest font-mono text-slate-500 dark:text-slate-400 mt-1">
                ATS ALGORITHM BENCHMARK
              </p>
            </div>
          </div>

          {/* Controls */}
          {user && (
            <div className="flex items-center gap-4">
              {/* Profile details */}
              <div className="hidden md:flex flex-col items-end text-right">
                <span className="text-xs font-mono font-bold text-slate-800 dark:text-[#EAE6DF] max-w-[200px] truncate uppercase tracking-tight">
                  {user.email}
                </span>
                <span className="text-[9px] uppercase tracking-widest font-bold text-slate-400 dark:text-slate-500 mt-0.5">
                  Role: {user.role} | Plan: <strong className="text-violet-500">{user.subscriptionType || "free"}</strong>
                </span>
              </div>

              {/* Navigation Actions */}
              <div className="flex items-center gap-3 border-l border-[#E5E1DA] dark:border-gray-800 pl-4 h-8">
                {user.role === "admin" && (
                  <button
                    onClick={() => onToggleAdminView(!isAdminMode)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase font-bold tracking-widest rounded-none border transition-all duration-150 cursor-pointer ${
                      isAdminMode
                        ? "bg-[#1A1A1A] text-white border-[#1A1A1A] dark:bg-[#EAE6DF] dark:text-[#1A1A1A] dark:border-[#EAE6DF]"
                        : "bg-transparent text-slate-700 dark:text-gray-300 border-[#E5E1DA] dark:border-gray-800 hover:bg-[#1A1A1A] hover:text-white hover:border-[#1A1A1A] dark:hover:bg-white dark:hover:text-[#111]"
                    }`}
                  >
                    <Shield className="h-3 w-3" />
                    {isAdminMode ? "Exit Admin" : "Admin Panel"}
                  </button>
                )}

                <button
                  onClick={onLogout}
                  title="Logout"
                  className="flex items-center justify-center p-2 rounded-none text-slate-500 hover:text-red-650 dark:text-gray-400 hover:bg-stone-105 dark:hover:bg-gray-900 border border-transparent hover:border-[#E5E1DA] dark:hover:border-gray-800 transition-all duration-150 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
