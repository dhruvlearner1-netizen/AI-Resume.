import React, { useState, useRef, useEffect } from "react";
import { UploadCloud, FileText, AlertTriangle, ChevronRight, RefreshCw, Send, Trash2 } from "lucide-react";

interface UploadSectionProps {
  key?: string;
  onAnalyze: (payload: { fileBase64: string; fileName: string; mimeType: string }) => Promise<void>;
  isAnalyzing: boolean;
  userEmail: string;
}

export default function UploadSection({ onAnalyze, isAnalyzing, userEmail }: UploadSectionProps) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [activeTab, setActiveTab] = useState<"upload" | "paste">("upload");
  const [error, setError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Encouraging loader messages
  const steps = [
    "Reading file data securely...",
    "Scanning structural segments...",
    "Validating ATS font compatibility...",
    "Benchmarking skills & tech stack...",
    "Analyzing work experience impact...",
    "Running keyword match models...",
    "Constructing rewrite recommendations..."
  ];

  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isAnalyzing) {
      setLoadingStep(0);
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % steps.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setError(null);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      validateAndSetFile(droppedFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    const validTypes = [
      "application/pdf",
      "text/plain",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp",
      "image/gif"
    ];

    const isDocx = selectedFile.name.endsWith(".docx") || selectedFile.name.endsWith(".doc");
    const isImg = selectedFile.type.startsWith("image/") || ["png", "jpg", "jpeg", "webp", "gif"].includes(selectedFile.name.split(".").pop()?.toLowerCase() || "");

    if (!validTypes.includes(selectedFile.type) && !isDocx && !isImg) {
      setError("Unsupported file format. Please upload PDF, DOCX, DOC, TXT, or Image (PNG/JPEG/WEBP) resumes.");
      return;
    }

    if (selectedFile.size > 8 * 1024 * 1024) {
      setError("File size exceeds 8MB limit. Please upload a smaller resume.");
      return;
    }

    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
    }

    setFile(selectedFile);

    if (isImg) {
      const previewUrl = URL.createObjectURL(selectedFile);
      setImagePreviewUrl(previewUrl);
    }
  };

  const executeUploadAnalysis = async () => {
    if (!file) {
      setError("Please select or drop a file first.");
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const result = reader.result as string;
        const base64 = result.split(",")[1];
        await onAnalyze({
          fileBase64: base64,
          fileName: file.name,
          mimeType: file.type || "application/octet-stream"
        });
      } catch (err: any) {
        setError(err.message || "Something went wrong while reading the file.");
      }
    };
    reader.readAsDataURL(file);
  };

  const executePasteAnalysis = async () => {
    if (!pasteText.trim()) {
      setError("Please paste your resume text first.");
      return;
    }

    if (pasteText.length < 150) {
      setError("Resume text is too short. Please paste a thorough, complete resume.");
      return;
    }

    setError(null);
    try {
      const base64Text = btoa(unescape(encodeURIComponent(pasteText)));
      await onAnalyze({
        fileBase64: base64Text,
        fileName: "pasted_resume.txt",
        mimeType: "text/plain"
      });
    } catch (err: any) {
      setError(err.message || "Failed to process text analysis.");
    }
  };

  const clearSelectedFile = () => {
    setFile(null);
    setError(null);
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (isAnalyzing) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 rounded-none shadow-none space-y-8 text-center min-h-[400px]">
        <div className="flex h-12 w-12 items-center justify-center bg-[#1A1A1A] dark:bg-stone-200 text-white dark:text-[#1A1A1A]">
          <RefreshCw className="h-6 w-6 animate-spin" />
        </div>

        <div className="space-y-4 max-w-sm">
          <h3 className="text-lg font-serif italic text-[#1A1A1A] dark:text-[#EAE6DF]">
            Analyzing Your Document
          </h3>
          <p className="text-xs font-mono font-bold tracking-wider text-stone-500 uppercase animate-pulse">
            {steps[loadingStep]}
          </p>
          <div className="h-[2px] bg-stone-100 dark:bg-stone-800 w-24 mx-auto">
            <div className="h-full bg-[#1A1A1A] dark:bg-[#EAE6DF] w-2/3 animate-pulse duration-1000"></div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-mono">
            Evaluating compliance score guidelines, scanning syntax structuring, and generating real-time critical feedback.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 border border-[#E5E1DA] dark:border-gray-800 rounded-none transition-colors duration-200 shadow-none">
      {/* Tabs */}
      <div className="flex border-b border-[#E5E1DA] dark:border-gray-800 bg-[#FDFCFB]/50 dark:bg-gray-900/40">
        <button
          onClick={() => {
            setActiveTab("upload");
            setError(null);
          }}
          className={`flex-1 py-4 text-center text-xs font-bold uppercase tracking-wider transition-all duration-150 rounded-none border-b-2 cursor-pointer ${
            activeTab === "upload"
              ? "text-[#1A1A1A] dark:text-[#EAE6DF] border-[#1A1A1A] dark:border-[#EAE6DF] bg-white dark:bg-gray-900"
              : "text-slate-400 dark:text-slate-500 hover:text-[#1A1A1A] dark:hover:text-white border-transparent"
          }`}
        >
          <span className="flex items-center justify-center gap-2">
            <UploadCloud className="h-4 w-4" />
            Upload File
          </span>
        </button>
        <button
          onClick={() => {
            setActiveTab("paste");
            setError(null);
          }}
          className={`flex-1 py-4 text-center text-xs font-bold uppercase tracking-wider transition-all duration-150 rounded-none border-b-2 cursor-pointer ${
            activeTab === "paste"
              ? "text-[#1A1A1A] dark:text-[#EAE6DF] border-[#1A1A1A] dark:border-[#EAE6DF] bg-white dark:bg-gray-900"
              : "text-slate-400 dark:text-slate-500 hover:text-[#1A1A1A] dark:hover:text-white border-transparent"
          }`}
        >
          <span className="flex items-center justify-center gap-2">
            <FileText className="h-4 w-4" />
            Plain Text
          </span>
        </button>
      </div>

      <div className="p-6">
        {error && (
          <div className="mb-4 flex items-start gap-2.5 p-3.5 bg-orange-50/50 dark:bg-orange-950/20 text-orange-900 dark:text-orange-200 border border-orange-150 dark:border-orange-900/40 text-[11px] font-mono leading-relaxed rounded-none">
            <AlertTriangle className="h-4 w-4 shrink-0 text-orange-600" />
            <p>{error}</p>
          </div>
        )}

        {activeTab === "upload" ? (
          <div className="space-y-4">
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border border-dashed p-8 flex flex-col items-center justify-center gap-4 cursor-pointer transition-all duration-150 rounded-none ${
                dragActive
                  ? "border-[#1A1A1A] dark:border-white bg-[#FDFCFB] dark:bg-stone-900"
                  : "border-[#E5E1DA] dark:border-gray-800 hover:border-stone-500 dark:hover:border-stone-400 bg-transparent"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg,.webp"
                onChange={handleFileChange}
              />

              <div className="h-10 w-10 bg-stone-100 dark:bg-stone-850 flex items-center justify-center text-[#1A1A1A] dark:text-stone-300">
                <UploadCloud className="h-5 w-5" />
              </div>

              <div className="text-center space-y-1.5">
                <p className="text-xs font-serif text-[#1A1A1A] dark:text-white">
                  Drag and drop your file here, or{" "}
                  <span className="underline font-bold font-sans tracking-wide cursor-pointer text-[#1A1A1A] dark:text-gray-200">browse folders</span>
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                  Accepts PDF, DOCX, DOC, TXT, PNG, JPG or WEBP — Max 8MB
                </p>
              </div>
            </div>

            {file && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-[#FDFCFB] dark:bg-[#1A1A1A] border border-[#E5E1DA] dark:border-gray-850 rounded-none gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {imagePreviewUrl ? (
                    <div className="h-10 w-10 relative shrink-0 border border-[#E5E1DA] dark:border-gray-800 bg-black overflow-hidden select-none">
                      <img
                        src={imagePreviewUrl}
                        alt="Uploaded preview"
                        className="h-full w-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ) : (
                    <div className="h-8 w-8 bg-stone-100 dark:bg-stone-900 text-slate-800 dark:text-stone-300 flex items-center justify-center font-mono font-bold text-[10px] uppercase border border-[#E5E1DA] dark:border-gray-800 rounded-none">
                      {file.name.split(".").pop()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-bold text-gray-900 dark:text-white truncate">
                      {file.name}
                    </p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 justify-end">
                  <button
                    onClick={clearSelectedFile}
                    className="flex items-center gap-1.5 text-[10px] uppercase font-mono font-bold tracking-widest text-red-650 dark:text-red-400 hover:text-red-750 dark:hover:text-red-300 py-2 px-3 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-none cursor-pointer duration-150"
                    title="Delete uploaded document"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500 dark:text-red-400" />
                    <span>Delete</span>
                  </button>
                  <button
                    onClick={executeUploadAnalysis}
                    className="flex items-center gap-1.5 bg-[#1A1A1A] hover:bg-stone-850 dark:bg-[#EAE6DF] dark:hover:bg-white dark:text-[#1A1A1A] text-white rounded-none px-4 py-2 text-[10px] uppercase tracking-widest font-bold cursor-pointer transition-all duration-150"
                  >
                    Analyze
                    <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">
                Paste Complete Resume Text
              </label>
              <textarea
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                rows={10}
                placeholder="Paste professional background down to certification items for precise deep learning scanning..."
                className="w-full text-xs rounded-none border border-[#E5E1DA] dark:border-gray-800 p-4 bg-white dark:bg-gray-950 text-gray-800 dark:text-gray-200 focus:outline-none focus:border-[#1A1A1A] dark:focus:border-[#EAE6DF] duration-150 font-mono leading-relaxed"
              ></textarea>
            </div>

            <div className="flex justify-between items-center bg-[#FDFCFB] dark:bg-[#1C1A19]/50 p-3 border border-[#E5E1DA] dark:border-gray-800 rounded-none">
              <span className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Words: {pasteText ? pasteText.trim().split(/\s+/).length : 0}
              </span>
              <button
                onClick={executePasteAnalysis}
                disabled={!pasteText.trim()}
                className="flex items-center gap-1.5 bg-[#1A1A1A] hover:bg-stone-850 dark:bg-[#EAE6DF] dark:hover:bg-white dark:text-[#1A1A1A] disabled:bg-stone-200 dark:disabled:bg-stone-900 disabled:text-stone-400 text-white rounded-none px-4 py-2 text-[10px] uppercase tracking-widest font-bold cursor-pointer transition-all duration-150"
              >
                Scan Text
                <Send className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
