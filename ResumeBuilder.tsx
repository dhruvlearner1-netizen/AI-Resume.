import React, { useState, useEffect } from "react";
import { Resume, WorkExperience, Education, Project } from "../types";
import { 
  Sparkles, Plus, Trash2, Save, Download, FileText, Layout, ArrowLeft, ArrowRight,
  Eye, RefreshCw, Briefcase, BookOpen, ToggleLeft, Layers, Image, Award, Terminal 
} from "lucide-react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

// Sanitizer helpers for html2canvas/jsPDF compatibility
function convertOklchInString(cssValue: string): string {
  if (!cssValue) return cssValue;
  // MATCH: oklch(0.5 0.12 150) or oklch(0.5 0.12 150 / 0.4) or oklch(0.5, 0.12, 150, 0.4)
  const regex = /oklch\s*\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:deg)?(?:\s*[\s/,\s]+\s*([\d.%]+))?\s*\)/gi;
  
  return cssValue.replace(regex, (match, LStr, CStr, HStr, AStr) => {
    try {
      const L = parseFloat(LStr);
      const C = parseFloat(CStr);
      const H = parseFloat(HStr);
      let A = AStr !== undefined ? AStr : "1";

      if (A.endsWith("%")) {
        A = (parseFloat(A) / 100).toString();
      }
      const alpha = parseFloat(A);

      // Conversions: OKLCH -> OKLab -> LMS -> Linear sRGB -> sRGB
      const hRad = (H * Math.PI) / 180;
      const a = C * Math.cos(hRad);
      const b = C * Math.sin(hRad);

      const l_ = L + 0.3963377774 * a + 0.215803757 * b;
      const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
      const s_ = L - 0.0894841775 * a - 1.291485548 * b;

      const l = Math.pow(Math.max(0, l_), 3);
      const m = Math.pow(Math.max(0, m_), 3);
      const s = Math.pow(Math.max(0, s_), 3);

      let rNorm = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
      let gNorm = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
      let bNorm = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

      const gamma = (c: number) => {
        return c > 0.0031308 ? 1.055 * Math.pow(c, 1 / 2.4) - 0.055 : 12.92 * c;
      };

      const R = Math.min(255, Math.max(0, Math.round(gamma(rNorm) * 255)));
      const G = Math.min(255, Math.max(0, Math.round(gamma(gNorm) * 255)));
      const B = Math.min(255, Math.max(0, Math.round(gamma(bNorm) * 255)));

      if (alpha === 1) {
        return `rgb(${R}, ${G}, ${B})`;
      } else {
        return `rgba(${R}, ${G}, ${B}, ${alpha})`;
      }
    } catch (e) {
      console.warn("Failed oklch conversion:", match, e);
      return "rgb(124, 58, 237)"; // Tailwind default violet fallback
    }
  });
}

function cleanColorMixAndAdvanced(cssValue: string): string {
  if (!cssValue) return cssValue;
  let result = cssValue;

  // Resolve color-mix
  const mixRegex = /color-mix\s*\(\s*in\s+\w+\s*,\s*([^,)]+)(?:\s+([\d.%]+))?\s*,\s*([^)]+)\)/gi;
  result = result.replace(mixRegex, (match, col1, percent, col2) => {
    const c1 = col1.trim();
    const c2 = col2.trim();
    const pct = percent ? parseFloat(percent) : 50;
    const alpha = pct / 100;

    if (c2.includes("transparent")) {
      if (c1.startsWith("rgb(")) {
        return c1.replace("rgb(", "rgba(").replace(")", `, ${alpha})`);
      }
      return `rgba(124, 58, 237, ${alpha})`;
    }
    
    if (c1.startsWith("rgb") || c1.startsWith("#")) {
      return c1;
    }
    return "#7c3aed";
  });

  // Replace lab & lch
  result = result.replace(/lab\s*\([^)]+\)/gi, "#7c3aed");
  result = result.replace(/lch\s*\([^)]+\)/gi, "#7c3aed");

  return result;
}

function sanitizeColorString(cssValue: string): string {
  if (!cssValue) return cssValue;
  let result = convertOklchInString(cssValue);
  result = cleanColorMixAndAdvanced(result);
  return result;
}

interface ResumeBuilderProps {
  userEmail: string;
  subscriptionType: "free" | "pro" | "jarvis";
  onNotification: (msg: string, type: "success" | "error") => void;
}

const TEMPLATES = [
  { id: "professional", name: "Professional Traditional", tier: "free" },
  { id: "executive", name: "Executive Editorial", tier: "pro" },
  { id: "ats", name: "Strict ATS Compliant", tier: "free" },
  { id: "modern", name: "Modern Sidebar Teal", tier: "pro" },
  { id: "creative", name: "Creative Lavender Portrait", tier: "pro" },
  { id: "futuristic", name: "AI Cosmic Hologram", tier: "pro" },
  { id: "jarvis", name: "JARVIS Advanced HUD", tier: "jarvis" }
];

export default function ResumeBuilder({ userEmail, subscriptionType, onNotification }: ResumeBuilderProps) {
  // Load standard built resumes
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [currentResume, setCurrentResume] = useState<Partial<Resume> | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState<"list" | "basic" | "experience" | "education" | "skills" | "preview">("list");
  
  // Experience subform states
  const [expCompany, setExpCompany] = useState("");
  const [expPosition, setExpPosition] = useState("");
  const [expStart, setExpStart] = useState("");
  const [expEnd, setExpEnd] = useState("");
  const [expDesc, setExpDesc] = useState("");

  // Education subform states
  const [eduSchool, setEduSchool] = useState("");
  const [eduDegree, setEduDegree] = useState("");
  const [eduField, setEduField] = useState("");
  const [eduGrad, setEduGrad] = useState("");
  const [eduGpa, setEduGpa] = useState("");

  // Projects subform states
  const [projTitle, setProjTitle] = useState("");
  const [projTech, setProjTech] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projGithub, setProjGithub] = useState("");
  const [projLive, setProjLive] = useState("");

  useEffect(() => {
    fetchResumes();
  }, [userEmail]);

  const fetchResumes = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/resumes?email=${encodeURIComponent(userEmail)}`);
      if (res.ok) {
        const data = await res.json();
        setResumes(data);
      }
    } catch {
      onNotification("Failed to fetch resumes history", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew = () => {
    setCurrentResume({
      fullName: "",
      profilePhoto: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
      phone: "",
      email: userEmail,
      address: "",
      linkedin: "",
      portfolio: "",
      careerSummary: "",
      experience: [],
      education: [],
      projects: [],
      skills: [],
      certifications: [],
      languages: [],
      awards: [],
      references: "",
      templateId: "professional"
    });
    setActiveStep("basic");
  };

  const handleEditResume = (resObj: Resume) => {
    setCurrentResume(resObj);
    setActiveStep("basic");
  };

  const handleDeleteResume = async (id: string) => {
    if (!window.confirm("Permanently delete this built resume? This is irreversible.")) return;

    try {
      setLoading(true);
      const res = await fetch(`/api/resumes/${id}`, {
        method: "DELETE",
        headers: { "x-user-email": userEmail }
      });
      if (res.ok) {
        onNotification("Visual Resume deleted successfully.", "success");
        setResumes(prev => prev.filter(r => r.id !== id));
      } else {
        throw new Error();
      }
    } catch {
      onNotification("Failed to delete built resume", "error");
    } finally {
      setLoading(false);
    }
  };

  const addExperienceEntry = () => {
    if (!expCompany || !expPosition) {
      alert("Please specify Company and Position titles.");
      return;
    }
    const newExp: WorkExperience = {
      id: `exp_${Date.now()}`,
      company: expCompany,
      position: expPosition,
      startDate: expStart,
      endDate: expEnd || "Present",
      description: expDesc
    };
    setCurrentResume(prev => ({
      ...prev,
      experience: [...(prev?.experience || []), newExp]
    }));
    // reset states
    setExpCompany("");
    setExpPosition("");
    setExpStart("");
    setExpEnd("");
    setExpDesc("");
  };

  const addEducationEntry = () => {
    if (!eduSchool || !eduDegree) {
      alert("School name and Degree title are required.");
      return;
    }
    const newEdu: Education = {
      id: `edu_${Date.now()}`,
      school: eduSchool,
      degree: eduDegree,
      field: eduField,
      graduationDate: eduGrad,
      gpa: eduGpa
    };
    setCurrentResume(prev => ({
      ...prev,
      education: [...(prev?.education || []), newEdu]
    }));
    setEduSchool("");
    setEduDegree("");
    setEduField("");
    setEduGrad("");
    setEduGpa("");
  };

  const addProjectEntry = () => {
    if (!projTitle) {
      alert("Project title is required.");
      return;
    }
    const newProj: Project = {
      id: `proj_${Date.now()}`,
      title: projTitle,
      techStack: projTech,
      description: projDesc,
      github: projGithub,
      liveLink: projLive
    };
    setCurrentResume(prev => ({
      ...prev,
      projects: [...(prev?.projects || []), newProj]
    }));
    setProjTitle("");
    setProjTech("");
    setProjDesc("");
    setProjGithub("");
    setProjLive("");
  };

  const removeItem = (type: "experience" | "education" | "projects", itemId: string) => {
    setCurrentResume(prev => ({
      ...prev,
      [type]: (prev?.[type] as any[])?.filter(item => item.id !== itemId) || []
    }));
  };

  const handleSaveResume = async () => {
    if (!currentResume) return;
    try {
      setLoading(true);
      onNotification("Saving compile records to secure database...", "success");
      const res = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...currentResume,
          userEmail
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to commit resume data");

      onNotification("Built visual resume saved successfully!", "success");
      
      // Update our currentResume with the persisted saved id
      setCurrentResume(data);
      // Fetch the updated list of resumes in the background
      fetchResumes();
    } catch (err: any) {
      onNotification(err.message || "Unable to save built resume", "error");
    } finally {
      setLoading(false);
    }
  };

  // Render layout and download as a proper high-fidelity PDF immediately
  const handlePrintPDF = async () => {
    if (!currentResume) return;
    try {
      setLoading(true);
      onNotification("Compiling design coordinates and rendering high-fidelity PDF...", "success");
      
      const element = document.querySelector(".print-canvas-wrapper");
      if (!element) {
        throw new Error("Resume container frame not found in page structure.");
      }

      // Render the layout container precisely
      const canvas = await html2canvas(element as HTMLElement, {
        scale: 2, // Sharp printing scaling factor
        useCORS: true, // Allow cross-domain Unsplash avatars or logos
        allowTaint: true,
        backgroundColor: null, // Default layout colors
        logging: false,
        onclone: (clonedDoc) => {
          // 1. Sanitize all style tags to convert oklch, color-mix, lab, lch inside the stylesheet rules
          const styles = clonedDoc.querySelectorAll("style");
          styles.forEach(styleTag => {
            if (styleTag.textContent) {
              styleTag.textContent = sanitizeColorString(styleTag.textContent);
            }
          });

          // 2. Parallel walk the elements in the live frame and cloned frame,
          // reading computed values of colors and resolving them to standard RGB representations
          const originalElements = [element, ...Array.from(element.querySelectorAll("*"))];
          const clonedElement = clonedDoc.querySelector(".print-canvas-wrapper");
          if (clonedElement) {
            const clonedElements = [clonedElement, ...Array.from(clonedElement.querySelectorAll("*"))];
            for (let i = 0; i < originalElements.length; i++) {
              const orig = originalElements[i] as HTMLElement;
              const clone = clonedElements[i] as HTMLElement;
              if (!orig || !clone) continue;

              try {
                const computed = window.getComputedStyle(orig);
                const props = [
                  "color",
                  "backgroundColor",
                  "borderColor",
                  "borderTopColor",
                  "borderBottomColor",
                  "borderLeftColor",
                  "borderRightColor",
                  "outlineColor",
                  "fill",
                  "stroke",
                  "background",
                  "boxShadow"
                ];

                for (const prop of props) {
                  const val = computed[prop as any] as string;
                  if (val && (val.includes("oklch") || val.includes("color-mix") || val.includes("lab(") || val.includes("lch("))) {
                    clone.style[prop as any] = sanitizeColorString(val);
                  }
                }
              } catch (err) {
                // Ignore style-reading edge cases safely
              }
            }
          }
        }
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.98);
      
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "pt",
        format: "letter"
      });

      const pdfWidth = 612; // Standard Letter width
      const pdfPageHeight = 792; // Standard Letter height
      const calculatedHeight = (canvas.height * pdfWidth) / canvas.width;
      
      let remainingHeight = calculatedHeight;
      let verticalOffset = 0;

      // Draw onto PDF document. Supports multiple pages flawlessly.
      pdf.addImage(imgData, "JPEG", 0, verticalOffset, pdfWidth, calculatedHeight, undefined, "FAST");
      remainingHeight -= pdfPageHeight;

      while (remainingHeight >= 0) {
        verticalOffset = remainingHeight - calculatedHeight;
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", 0, verticalOffset, pdfWidth, calculatedHeight, undefined, "FAST");
        remainingHeight -= pdfPageHeight;
      }

      const safeName = currentResume.fullName?.replace(/\s+/g, "_") || "Visual";
      pdf.save(`${safeName}_Resume.pdf`);
      onNotification("Visual Resume compiled and downloaded as PDF successfully!", "success");
    } catch (err: any) {
      console.error("PDF engine crash error:", err);
      onNotification(err.message || "Failed to convert styling to downloadable PDF.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadDOCX = () => {
    if (!currentResume) return;
    try {
      setLoading(true);
      onNotification("Compiling Microsoft Word document schemas...", "success");
      const tempId = currentResume.templateId || "professional";
      
      // Choose styling based on active template for the Word doc
      let bodyStyle = "font-family: 'Calibri', Arial, sans-serif; font-size: 11pt; color: #1e293b; background-color: #ffffff; padding: 25px;";
      let headerStyle = "border-b: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 15px;";
      let h1Style = "color: #0f172a; font-size: 24pt; font-family: 'Georgia', serif; font-weight: bold; text-transform: uppercase; margin: 0 0 5px 0;";
      let sectionHeaderStyle = "color: #1e3a8a; font-size: 13pt; font-weight: bold; border-bottom: 2px solid #cbd5e1; margin-top: 22px; margin-bottom: 12px; text-transform: uppercase; padding-bottom: 3px;";
      let companyStyle = "font-weight: bold; color: #1e3a8a;";
      let positionStyle = "font-weight: bold; font-style: italic; color: #0f172a;";
      
      if (tempId === "futuristic") {
        bodyStyle = "font-family: 'Consolas', 'Courier New', monospace; font-size: 10pt; color: #10b981; background-color: #020617; padding: 25px;";
        headerStyle = "border-bottom: 2px solid #10b981; padding-bottom: 10px; margin-bottom: 20px;";
        h1Style = "color: #ffffff; font-size: 26pt; font-weight: bold; margin: 0;";
        sectionHeaderStyle = "color: #34d399; font-size: 11pt; font-weight: bold; border-left: 4px solid #10b981; padding-left: 8px; margin-top: 25px; margin-bottom: 12px;";
        companyStyle = "font-weight: bold; color: #ffffff;";
        positionStyle = "font-weight: bold; color: #34d399;";
      } else if (tempId === "jarvis") {
        bodyStyle = "font-family: 'Consolas', 'Courier New', monospace; font-size: 10pt; color: #22d3ee; background-color: #030712; padding: 25px;";
        headerStyle = "border-bottom: 2px solid #22d3ee; padding-bottom: 10px; margin-bottom: 20px;";
        h1Style = "color: #ffffff; font-size: 28pt; font-weight: 900; margin: 0;";
        sectionHeaderStyle = "color: #22d3ee; font-size: 12pt; font-weight: bold; border-bottom: 1px solid #22d3ee; margin-top: 25px; margin-bottom: 15px;";
        companyStyle = "font-weight: bold; color: #ffffff;";
        positionStyle = "font-weight: bold; color: #22d3ee;";
      } else if (tempId === "creative") {
        bodyStyle = "font-family: 'Segoe UI', Arial, sans-serif; font-size: 11pt; color: #4338ca; background-color: #fafafa; padding: 25px;";
        headerStyle = "border-bottom: 2px solid #818cf8; padding-bottom: 8px; margin-bottom: 18px;";
        h1Style = "color: #312e81; font-size: 24pt; font-weight: bold; margin: 0;";
        sectionHeaderStyle = "color: #4f46e5; font-size: 13pt; font-weight: bold; text-transform: uppercase; border-bottom: 1.5px solid #ddd6fe; margin-top: 22px; margin-bottom: 10px; padding-bottom: 2px;";
        companyStyle = "font-weight: bold; color: #4f46e5;";
        positionStyle = "font-weight: bold; color: #1e1b4b;";
      } else if (tempId === "modern") {
        bodyStyle = "font-family: 'Segoe UI', Arial, sans-serif; font-size: 11pt; color: #334155; background-color: #ffffff; padding: 25px;";
        headerStyle = "border-bottom: 2px solid #0d9488; padding-bottom: 8px; margin-bottom: 18px;";
        h1Style = "color: #0f172a; font-size: 24pt; font-weight: 900; margin: 0; text-transform: uppercase;";
        sectionHeaderStyle = "color: #0d9488; font-size: 12pt; font-weight: bold; text-transform: uppercase; border-bottom: 2px solid #ccfbf1; margin-top: 22px; margin-bottom: 10px; padding-bottom: 2px;";
        companyStyle = "font-weight: bold; color: #0d9488;";
        positionStyle = "font-weight: bold; color: #0f172a;";
      }

      const experienceRows = (currentResume.experience || []).map(exp => `
        <div style="margin-bottom: 15px;">
          <table width="100%" style="border-collapse: collapse; margin-bottom: 2px;">
            <tr>
              <td style="${positionStyle} font-size: 11pt; text-align: left;">${exp.position}</td>
              <td style="font-size: 9.5pt; text-align: right; color: #64748b;">${exp.startDate} - ${exp.endDate}</td>
            </tr>
            <tr>
              <td colspan="2" style="${companyStyle} font-size: 10pt; text-align: left; margin-top: 2px;">${exp.company}</td>
            </tr>
          </table>
          <p style="margin: 4px 0 0 0; line-height: 1.4; font-size: 10pt;">${exp.description}</p>
        </div>
      `).join("");

      const educationRows = (currentResume.education || []).map(edu => `
        <div style="margin-bottom: 10px;">
          <table width="100%" style="border-collapse: collapse;">
            <tr>
              <td style="font-weight: bold; font-size: 11pt; text-align: left;">${edu.degree} inside ${edu.field}</td>
              <td style="font-size: 9.5pt; text-align: right; color: #64748b;">${edu.graduationDate}</td>
            </tr>
            <tr>
              <td colspan="2" style="font-style: italic; font-size: 10pt; text-align: left;">${edu.school} ${edu.gpa ? ` (GPA: ${edu.gpa})` : ""}</td>
            </tr>
          </table>
        </div>
      `).join("");

      const projectsRows = (currentResume.projects || []).map(proj => `
        <div style="margin-bottom: 10px;">
          <p style="margin: 0; font-weight: bold; font-size: 11pt;">${proj.title} <span style="font-weight: normal; font-size: 9.5pt; color: #64748b;">(${proj.techStack})</span></p>
          <p style="margin: 3px 0 0 0; font-size: 10pt;">${proj.description}</p>
        </div>
      `).join("");

      const skillsJoined = (currentResume.skills || []).join(" • ");
      const certsJoined = (currentResume.certifications || []).join(", ");
      const awardsJoined = (currentResume.awards || []).join(", ");

      const htmlString = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" 
              xmlns:w="urn:schemas-microsoft-com:office:word" 
              xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8">
          <title>${currentResume.fullName}</title>
          <!--[if gte mso 9]>
          <xml>
            <w:WordDocument>
              <w:View>Print</w:View>
              <w:Zoom>100</w:Zoom>
              <w:DoNotOptimizeForBrowser/>
            </w:WordDocument>
          </xml>
          <![endif]-->
          <style>
            @page {
              size: 8.5in 11in;
              margin: 0.75in;
            }
            body {
              margin: 0;
              padding: 0;
            }
          </style>
        </head>
        <body style="${bodyStyle}">
          <div style="${headerStyle}">
            <table width="100%" style="border-collapse: collapse;">
              <tr>
                <td style="text-align: left; vertical-align: top;">
                  <h1 style="${h1Style}">${currentResume.fullName || "Candidate Resume"}</h1>
                  <p style="margin: 4px 0; font-size: 10pt; color: #64748b;">${currentResume.address || ""}</p>
                </td>
                <td style="text-align: right; vertical-align: top; font-size: 9.5pt; color: #64748b; line-height: 1.4;">
                  <p style="margin: 0;"><strong>Phone:</strong> ${currentResume.phone || ""}</p>
                  <p style="margin: 0;"><strong>Email:</strong> ${currentResume.email || ""}</p>
                  ${currentResume.linkedin ? `<p style="margin: 0;"><strong>LinkedIn:</strong> ${currentResume.linkedin}</p>` : ""}
                </td>
              </tr>
            </table>
          </div>

          <div style="margin-bottom: 20px;">
            <h2 style="${sectionHeaderStyle}">Summary of Credentials</h2>
            <p style="margin: 0; line-height: 1.4; font-size: 10pt;">${currentResume.careerSummary || ""}</p>
          </div>

          ${experienceRows ? `
          <div style="margin-bottom: 20px;">
            <h2 style="${sectionHeaderStyle}">Work Chronology</h2>
            ${experienceRows}
          </div>` : ""}

          ${educationRows ? `
          <div style="margin-bottom: 20px;">
            <h2 style="${sectionHeaderStyle}">Institutional Logs</h2>
            ${educationRows}
          </div>` : ""}

          ${projectsRows ? `
          <div style="margin-bottom: 20px;">
            <h2 style="${sectionHeaderStyle}">Key Accomplishments</h2>
            ${projectsRows}
          </div>` : ""}

          ${skillsJoined ? `
          <div style="margin-bottom: 15px;">
            <h2 style="${sectionHeaderStyle}">Professional Matrix</h2>
            <p style="margin: 0; font-size: 10pt; line-height: 1.4;">${skillsJoined}</p>
          </div>` : ""}

          ${certsJoined || awardsJoined ? `
          <div style="margin-bottom: 15px;">
            <h2 style="${sectionHeaderStyle}">Accolades</h2>
            ${certsJoined ? `<p style="margin: 0 0 4px 0; font-size: 10pt;"><strong>Certifications:</strong> ${certsJoined}</p>` : ""}
            ${awardsJoined ? `<p style="margin: 0; font-size: 10pt;"><strong>Awards:</strong> ${awardsJoined}</p>` : ""}
          </div>` : ""}

          <div style="margin-top: 30px; font-size: 8.5pt; text-align: center; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 10px;">
            Generated via AI Visual Resume Compiler &bull; Private & Secure Account Matrix
          </div>
        </body>
        </html>
      `;

      const blob = new Blob([htmlString], { type: "application/msword;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${currentResume.fullName?.replace(/\s+/g, "_") || "Visual"}_Resume.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onNotification("Formatted Microsoft Word .docx compiled and downloaded successfully!", "success");
    } catch (err: any) {
      console.error("DOCX generation error:", err);
      onNotification("Failed to compile formatted DOCX document.", "error");
    } finally {
      setLoading(false);
    }
  };

  // Render visual templates
  const renderResumeTemplate = (resume: Partial<Resume>) => {
    const tempId = resume.templateId || "professional";

    if (tempId === "executive") {
      return (
        <div className="bg-white text-slate-900 p-8 font-serif border border-slate-200 text-left leading-relaxed text-xs max-w-4xl mx-auto rounded-none print:border-0 print:p-0 shadow">
          {/* Executive Header */}
          <div className="text-center border-b-2 border-slate-900 pb-4 mb-5">
            <h1 className="text-3xl font-extrabold tracking-tight font-serif uppercase text-slate-900">{resume.fullName || "John Executive"}</h1>
            <p className="text-xs uppercase tracking-widest text-violet-700 font-bold font-sans mt-1.5">Senior Leadership & Strategic Operations</p>
            <div className="text-[10px] text-slate-500 font-sans mt-2 space-x-2">
              <span>📞 {resume.phone}</span>
              <span>•</span>
              <span>✉️ {resume.email}</span>
              <span>•</span>
              <span>📍 {resume.address}</span>
            </div>
            {resume.linkedin && (
              <p className="text-[10px] text-slate-500 font-sans mt-1">
                LinkedIn: {resume.linkedin} {resume.portfolio ? `| Portfolio: ${resume.portfolio}` : ""}
              </p>
            )}
          </div>

          {/* Section: Executive Summary with a nice italicized block */}
          <div className="mb-5">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 border-l-4 border-slate-950 pl-2 mb-2">Executive Summary</h2>
            <p className="text-slate-800 italic leading-relaxed font-sans">{resume.careerSummary}</p>
          </div>

          {/* Section: Experience */}
          <div className="mb-5">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 border-l-4 border-slate-950 pl-2 mb-3">Key Leadership Chronology</h2>
            <div className="space-y-4">
              {resume.experience?.map((exp) => (
                <div key={exp.id} className="space-y-1">
                  <div className="flex justify-between items-baseline font-sans">
                    <span className="font-bold text-slate-900 text-xs">{exp.position}</span>
                    <span className="text-slate-500 text-[10px]">{exp.startDate} - {exp.endDate}</span>
                  </div>
                  <div className="text-violet-700 font-bold uppercase text-[9px] font-sans">{exp.company}</div>
                  <p className="text-slate-700 mt-1 whitespace-pre-line leading-relaxed text-[11px]">{exp.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Section: Education */}
          <div className="mb-5">
            <h2 className="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 border-l-4 border-slate-950 pl-2 mb-2.5">Academic Credentials</h2>
            <div className="space-y-2">
              {resume.education?.map((edu) => (
                <div key={edu.id} className="flex justify-between items-start font-sans">
                  <div>
                    <span className="font-bold text-slate-900">{edu.degree} in {edu.field}</span>
                    <span className="text-slate-650 block italic text-[10px]">{edu.school}</span>
                  </div>
                  <div className="text-right font-mono text-[10px]">
                    <span className="font-bold">{edu.graduationDate}</span>
                    {edu.gpa && <span className="block text-[9px] text-slate-500">GPA: {edu.gpa}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section: Skills & Matrix */}
          <div className="grid grid-cols-2 gap-4 border-t border-slate-200 pt-3">
            <div>
              <h2 className="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 mb-1.5">Executive Expertise</h2>
              <p className="font-sans text-[11px] text-slate-700">{(resume.skills || []).join(" • ")}</p>
            </div>
            <div>
              <h2 className="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 mb-1.5">Certifications</h2>
              <p className="font-sans text-[11px] text-slate-700">{(resume.certifications || []).join(", ")}</p>
            </div>
          </div>
        </div>
      );
    }

    if (tempId === "modern") {
      return (
        <div className="bg-white text-slate-800 font-sans border border-slate-200 text-left leading-relaxed text-xs max-w-4xl mx-auto rounded-none print:border-0 print:p-0 shadow flex min-h-[500px]">
          {/* Sidebar */}
          <div className="w-1/3 bg-slate-900 text-white p-6 space-y-6">
            <div className="text-center">
              <img
                src={resume.profilePhoto || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200"}
                className="h-24 w-24 rounded-full mx-auto border-2 border-teal-400 object-cover p-1 mb-3"
                referrerPolicy="no-referrer"
              />
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-teal-450">{resume.fullName}</h2>
              <p className="text-[10px] text-slate-400 font-mono mt-1">CV DESIGN PROFILE</p>
            </div>

            <div className="space-y-1 pt-4 border-t border-slate-800 text-[10px] font-mono leading-tight">
              <h3 className="text-teal-400 uppercase font-black tracking-widest text-[9px] mb-2">Coordinates</h3>
              <p className="text-slate-300">📞 {resume.phone}</p>
              <p className="text-slate-300">✉️ {resume.email}</p>
              <p className="text-slate-300">📍 {resume.address}</p>
              {resume.linkedin && <p className="text-slate-300 truncate">💻 {resume.linkedin}</p>}
            </div>

            <div className="space-y-2 pt-4 border-t border-slate-800">
              <h3 className="text-teal-400 uppercase font-black tracking-widest text-[9px] mb-2">Capabilities</h3>
              <div className="flex flex-wrap gap-1">
                {resume.skills?.map((skill, idx) => (
                  <span key={idx} className="bg-teal-950 text-teal-300 px-2 py-0.5 rounded text-[9px] font-bold border border-teal-500/20">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {resume.certifications && resume.certifications.length > 0 && (
              <div className="pt-4 border-t border-slate-800 space-y-2">
                <h3 className="text-teal-400 uppercase font-black tracking-widest text-[9px] mb-2">Credentials</h3>
                <p className="text-[10px] text-slate-300 font-sans">{(resume.certifications || []).join(", ")}</p>
              </div>
            )}
          </div>

          {/* Main Content */}
          <div className="w-2/3 p-6 space-y-5">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight leading-none uppercase">{resume.fullName || "John Doe"}</h1>
              <p className="text-teal-600 font-black tracking-widest uppercase text-[10px] mt-1.5 font-mono">Professional Summary</p>
              <p className="text-slate-650 mt-1.5 leading-relaxed text-[11.5px] font-medium">{resume.careerSummary}</p>
            </div>

            <div>
              <h2 className="text-xs font-black tracking-wider uppercase text-slate-900 border-b border-teal-500 pb-1 mb-2.5">Key Operations</h2>
              <div className="space-y-3.5">
                {resume.experience?.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex justify-between items-baseline font-bold text-slate-900">
                      <span className="text-[11.5px]">{exp.position}</span>
                      <span className="font-mono text-[9px] text-slate-450">{exp.startDate} - {exp.endDate}</span>
                    </div>
                    <p className="text-teal-600 font-semibold tracking-wide text-[10px] uppercase mt-0.5">{exp.company}</p>
                    <p className="text-slate-650 mt-1 whitespace-pre-line text-[11px] leading-relaxed font-semibold">{exp.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-xs font-black tracking-wider uppercase text-slate-900 border-b border-teal-500 pb-1 mb-2">Academic Logs</h2>
              <div className="space-y-2">
                {resume.education?.map((edu) => (
                  <div key={edu.id} className="flex justify-between items-start">
                    <div>
                      <span className="font-black text-slate-900 text-[10.5px]">{edu.degree} inside {edu.field}</span>
                      <span className="block text-slate-505 italic mt-0.5">{edu.school}</span>
                    </div>
                    <span className="text-right text-[10px] font-mono text-slate-500 mt-0.5">{edu.graduationDate}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (tempId === "creative") {
      return (
        <div className="bg-slate-50 text-slate-850 p-8 font-sans border border-slate-200 text-left leading-relaxed text-xs max-w-4xl mx-auto rounded-xl shadow-lg print:border-0 print:p-0">
          {/* Top Banner */}
          <div className="bg-gradient-to-r from-violet-100 to-indigo-100 rounded-2xl p-6.5 mb-6 shadow-sm border border-violet-200/40 relative">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="space-y-1">
                <h1 className="text-3xl font-black text-slate-900 tracking-tight">{resume.fullName || "Jane Creative"}</h1>
                <p className="text-xs font-bold font-mono tracking-widest text-indigo-600 uppercase">Expert Systems & Innovative Design</p>
                <p className="text-[10px] text-slate-500 pt-2 font-medium">📍 {resume.address} | ✉️ {resume.email} | 📞 {resume.phone}</p>
              </div>
              <img
                src={resume.profilePhoto || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200"}
                className="h-20 w-20 rounded-2xl border-2 border-indigo-400 object-cover shadow-md"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-4">
            {/* Left side column */}
            <div className="md:col-span-8 space-y-5">
              <div className="bg-white border border-slate-200/50 p-4.5 rounded-2xl shadow-sm">
                <h2 className="text-xs font-black uppercase text-indigo-600 tracking-widest mb-2 border-b border-violet-100 pb-1 flex items-center gap-1.5">
                  ✨ Professional Chronicle
                </h2>
                <div className="space-y-4">
                  {resume.experience?.map((exp) => (
                    <div key={exp.id} className="relative">
                      <div className="flex justify-between items-center text-slate-900 font-bold">
                        <span>{exp.position}</span>
                        <span className="text-[9.5px] bg-violet-50 text-indigo-650 border border-violet-100 px-2 py-0.5 rounded-full">{exp.startDate} - {exp.endDate}</span>
                      </div>
                      <p className="text-indigo-500 font-bold uppercase text-[9px] mt-0.5">{exp.company}</p>
                      <p className="text-slate-600 mt-1 whitespace-pre-line text-[11px] leading-relaxed font-semibold">{exp.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200/50 p-4.5 rounded-2xl shadow-sm">
                <h2 className="text-xs font-black uppercase text-indigo-600 tracking-widest mb-2 border-b border-violet-100 pb-1 flex items-center gap-1.5">
                  📚 Education Chronicle
                </h2>
                <div className="space-y-3">
                  {resume.education?.map((edu) => (
                    <div key={edu.id} className="flex justify-between items-center text-slate-700 font-semibold">
                      <div>
                        <span className="font-bold text-slate-900 block">{edu.degree} inside {edu.field}</span>
                        <span className="text-slate-500 text-[10px] block font-normal">{edu.school}</span>
                      </div>
                      <span className="text-xs font-mono font-bold text-indigo-500">{edu.graduationDate}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right side column */}
            <div className="md:col-span-4 space-y-5">
              <div className="bg-white border border-slate-200/50 p-4.5 rounded-2xl shadow-sm">
                <h2 className="text-xs font-black uppercase text-indigo-600 tracking-widest mb-2 border-b border-violet-100 pb-1">
                  💡 Cognitive Matrix
                </h2>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {resume.skills?.map((skill, idx) => (
                    <span key={idx} className="bg-indigo-50 text-indigo-650 text-[9.5px] font-bold px-2 py-1 rounded-xl border border-indigo-100/60 font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200/50 p-4.5 rounded-2xl shadow-sm">
                <h2 className="text-xs font-black uppercase text-indigo-600 tracking-widest mb-2 border-b border-violet-100 pb-1">
                  🏆 Accolades & Badges
                </h2>
                <div className="text-slate-600 text-[10.5px] leading-relaxed pt-1 font-semibold">
                  <p className="font-bold uppercase text-[9px] text-slate-450 mb-1">Certificates:</p>
                  <p className="mb-3 italic">{(resume.certifications || []).join(", ") || "None listed."}</p>
                  <p className="font-bold uppercase text-[9px] text-slate-455 mb-1">Awards:</p>
                  <p className="italic">{(resume.awards || []).join(", ") || "None listed."}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (tempId === "ats") {
      return (
        <div className="bg-white text-stone-900 p-8 font-sans border border-stone-200 text-left leading-relaxed text-xs max-w-4xl mx-auto rounded-none print:border-0 print:p-0 shadow">
          {/* Header */}
          <div className="text-center border-b border-stone-800 pb-3 mb-4 space-y-1">
            <h1 className="text-2xl font-bold tracking-tight uppercase">{resume.fullName || "John Doe"}</h1>
            <p className="text-[11px] font-mono">
              Phone: {resume.phone} | Email: {resume.email} | Address: {resume.address}
            </p>
            {resume.linkedin && <p className="text-[10px] text-stone-600 font-mono">LinkedIn: {resume.linkedin} | Portfolio: {resume.portfolio}</p>}
          </div>

          {/* Intro */}
          <div className="mb-4">
            <h2 className="font-bold text-sm uppercase underline decoration-stone-800 tracking-wider mb-1.5">Career Objective</h2>
            <p className="text-stone-750 font-medium">{resume.careerSummary || "Professional candidate"}</p>
          </div>

          {/* Experience */}
          <div className="mb-4">
            <h2 className="font-bold text-sm uppercase underline decoration-stone-800 tracking-wider mb-2">Professional Experience</h2>
            <div className="space-y-3">
              {resume.experience?.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between font-bold">
                    <span>{exp.position} - {exp.company}</span>
                    <span className="font-mono text-[10px]">{exp.startDate} - {exp.endDate}</span>
                  </div>
                  <p className="mt-1 font-medium text-stone-700 whitespace-pre-line">{exp.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Education */}
          <div className="mb-4">
            <h2 className="font-bold text-sm uppercase underline decoration-stone-800 tracking-wider mb-2">Education</h2>
            <div className="space-y-2">
              {resume.education?.map((edu) => (
                <div key={edu.id} className="flex justify-between items-start">
                  <div>
                    <span className="font-bold">{edu.degree} inside {edu.field}</span>
                    <span className="block text-stone-600 italic mt-0.5">{edu.school}</span>
                  </div>
                  <div className="text-right font-mono text-[10px]">
                    <span>{edu.graduationDate}</span>
                    {edu.gpa && <span className="block text-[9px] font-bold">GPA: {edu.gpa}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Skills */}
          <div className="mb-4">
            <h2 className="font-bold text-sm uppercase underline decoration-stone-800 tracking-wider mb-1.5">Core Skills</h2>
            <p className="font-semibold text-stone-750 font-mono">{(resume.skills || []).join(" | ")}</p>
          </div>

          {/* Extras */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h3 className="font-bold border-b border-stone-300 pb-0.5 uppercase text-[10px] mb-1.5">Certifications</h3>
              <p className="text-[11px] text-stone-700">{(resume.certifications || []).join(", ")}</p>
            </div>
            <div>
              <h3 className="font-bold border-b border-stone-300 pb-0.5 uppercase text-[10px] mb-1.5">Awards</h3>
              <p className="text-[11px] text-stone-700">{(resume.awards || []).join(", ")}</p>
            </div>
          </div>
        </div>
      );
    }

    if (tempId === "futuristic") {
      return (
        <div className="bg-slate-950 text-emerald-400 p-8 font-mono border-2 border-emerald-500/30 text-left text-xs max-w-4xl mx-auto rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.1)] relative overflow-hidden print:bg-white print:text-black">
          {/* Neon Grid decoration */}
          <div className="absolute top-0 right-0 p-2 bg-emerald-500/20 text-[9px] uppercase tracking-widest border-bl border-emerald-500/30">
            SYSTEM NODE: CV_998
          </div>

          {/* Header */}
          <div className="border-b-2 border-emerald-500/30 pb-4 mb-6 relative">
            <h1 className="text-3xl font-black uppercase text-white tracking-widest">{resume.fullName || "GENETIC_UNIT_01"}</h1>
            <p className="text-emerald-400 font-mono uppercase text-[11px] mt-2">
              ▲ TEL: {resume.phone} // EMAIL: {resume.email} // ADDR: {resume.address}
            </p>
            <div className="flex gap-4 mt-1 text-[9px] text-slate-500 uppercase font-bold">
              <span>Linkedin: {resume.linkedin}</span>
              <span>Portfolio: {resume.portfolio}</span>
            </div>
          </div>

          {/* Core overview summary */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-8 space-y-6">
              <div>
                <h2 className="text-xs font-black uppercase text-white tracking-widest flex items-center gap-1 mb-2">
                  <Terminal className="h-4 w-4" /> [01] SYSTEM SUMMARY
                </h2>
                <p className="text-slate-400 leading-relaxed font-semibold">{resume.careerSummary}</p>
              </div>

              <div>
                <h2 className="text-xs font-black uppercase text-white tracking-widest flex items-center gap-1 mb-3">
                  <Terminal className="h-4 w-4" /> [02] WORK CHRONOLOGY
                </h2>
                <div className="space-y-4">
                  {resume.experience?.map((exp) => (
                    <div key={exp.id} className="border-l border-emerald-500/30 pl-3">
                      <h3 className="font-bold text-white uppercase text-xs">{exp.position} @ {exp.company}</h3>
                      <span className="text-[9px] text-emerald-400/70 font-bold uppercase">{exp.startDate} - {exp.endDate}</span>
                      <p className="text-slate-400 mt-1 whitespace-pre-line leading-relaxed font-medium">{exp.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="md:col-span-4 space-y-6">
              <div>
                <h2 className="text-xs font-black uppercase text-white tracking-widest flex items-center gap-1 mb-3">
                  <Terminal className="h-4 w-4" /> [03] TECH INDEX
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {resume.skills?.map((skill, idx) => (
                    <span key={idx} className="bg-emerald-950/40 text-[9px] border border-emerald-500/20 px-2 py-0.5 text-emerald-300 font-bold">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-xs font-black uppercase text-white tracking-widest flex items-center gap-1 mb-3">
                  <Terminal className="h-4 w-4" /> [04] EDUCATION LOGS
                </h2>
                <div className="space-y-3">
                  {resume.education?.map((edu) => (
                    <div key={edu.id}>
                      <span className="font-bold text-emerald-300">{edu.degree}</span>
                      <p className="text-slate-400 text-[10px]">{edu.school} // {edu.graduationDate}</p>
                      {edu.gpa && <p className="text-[9px] text-yellow-500">GPA_EVAL: {edu.gpa}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (tempId === "jarvis") {
      return (
        <div className="bg-slate-950 text-cyan-400 p-8 font-mono border-2 border-cyan-500 text-left text-xs max-w-4xl mx-auto rounded-none shadow-[0_0_25px_rgba(34,211,238,0.25)] relative overflow-hidden print:bg-white print:text-black">
          {/* Graphic HUD details */}
          <div className="absolute top-0 right-0 p-3 bg-cyan-950/70 text-[9px] uppercase tracking-widest border-bl border-cyan-500 font-bold flex items-center gap-2">
            <span className="inline-block h-2 w-2 bg-cyan-400 rounded-full animate-ping"></span>
            JARVIS LINK ENGAGED
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            {/* Left sidebar info column */}
            <div className="md:col-span-4 border-r border-cyan-500/30 pr-6 space-y-6">
              {/* Profile Image avatar */}
              <div className="text-center relative">
                <img
                  src={resume.profilePhoto || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200"}
                  className="h-28 w-28 rounded-full mx-auto border-2 border-cyan-500 object-cover p-1 filter drop-shadow-[0_0_8px_rgba(6,182,212,0.4)]"
                  referrerPolicy="no-referrer"
                />
                <span className="text-[9px] text-slate-500 block uppercase font-bold tracking-widest mt-2">{resume.fullName} // BIOMETRICS</span>
              </div>

              {/* Bio coordinates info */}
              <div className="space-y-3 pt-4 border-t border-cyan-500/20">
                <h3 className="text-white uppercase font-bold text-[10px] tracking-widest border-b border-cyan-500/40 pb-1">Holo Coordinates</h3>
                <p className="text-[11px] leading-relaxed text-slate-350">
                  TEL: {resume.phone}<br/>
                  EMAIL: {resume.email}<br/>
                  LOC: {resume.address}<br/>
                  LNK: {resume.linkedin || "N/A"}
                </p>
              </div>

              {/* Cognitive Competences (Skills) */}
              <div className="space-y-2">
                <h3 className="text-white uppercase font-bold text-[10px] tracking-widest border-b border-cyan-500/40 pb-1">COGNITIVE COMPUTES</h3>
                <div className="space-y-1 font-mono text-[9px] font-bold">
                  {resume.skills?.map((skill, index) => (
                    <div key={index} className="flex items-center justify-between bg-cyan-950/20 border border-cyan-500/20 px-2 py-1">
                      <span>{skill.toUpperCase()}</span>
                      <span className="text-cyan-300">95% SECURE</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right main cockpit feed */}
            <div className="md:col-span-8 space-y-6">
              <div className="border-b border-cyan-500 pb-3">
                <h1 className="text-4xl font-black uppercase text-white tracking-widest">{resume.fullName || "CANDIDATE"}</h1>
                <span className="text-xs text-cyan-300 block font-bold tracking-widest mt-1">▲ SPECTRUM PROFILE // INTELLIGENCE MATRIX</span>
              </div>

              {/* Summary */}
              <div>
                <h3 className="text-white uppercase font-bold text-xs tracking-widest mb-2 flex items-center gap-1.5 font-mono">
                  &gt; OVERVIEW SUMMARY
                </h3>
                <p className="text-slate-400 leading-relaxed font-semibold">{resume.careerSummary}</p>
              </div>

              {/* Work chronology */}
              <div>
                <h3 className="text-white uppercase font-bold text-xs tracking-widest mb-3 flex items-center gap-1.5 font-mono">
                  &gt; CHRONICLED ENDEAVORS
                </h3>
                <div className="space-y-4">
                  {resume.experience?.map((exp) => (
                    <div key={exp.id} className="border border-cyan-500/20 bg-cyan-950/10 p-3 h-full rounded-none">
                      <div className="flex justify-between items-center text-white">
                        <span className="font-bold text-xs uppercase">{exp.position}</span>
                        <span className="text-[9px] text-cyan-300 font-bold font-mono uppercase">{exp.startDate} - {exp.endDate}</span>
                      </div>
                      <span className="text-slate-500 uppercase text-[9px] block font-mono mt-0.5">{exp.company}</span>
                      <p className="text-slate-400 mt-2 whitespace-pre-line leading-relaxed pb-1 font-medium">{exp.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Education */}
              <div>
                <h3 className="text-white uppercase font-bold text-xs tracking-widest mb-2 flex items-center gap-1.5 font-mono">
                  &gt; INSTITUTIONAL LOGS
                </h3>
                <div className="space-y-2">
                  {resume.education?.map((edu) => (
                    <div key={edu.id} className="bg-slate-900/40 p-2.5 border border-slate-800 flex justify-between items-center">
                      <div>
                        <span className="font-bold text-white">{edu.degree} inside {edu.field}</span>
                        <p className="text-slate-500 text-[10px] mt-0.5">{edu.school}</p>
                      </div>
                      <span className="text-[10px] text-cyan-300 font-semibold">{edu.graduationDate} eval {edu.gpa ? `gpa ${edu.gpa}` : ""}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Default: Professional Traditional
    return (
      <div className="bg-white text-slate-850 p-8.5 font-sans border border-slate-200 text-left leading-relaxed text-xs max-w-4xl mx-auto rounded-none print:border-0 print:p-0 shadow-md">
        <div className="flex justify-between items-start border-b-2 border-slate-800 pb-4 mb-5">
          <div className="min-w-0">
            <h1 className="text-3xl font-serif font-black italic tracking-wide text-slate-900 leading-none">{resume.fullName || "Alexander Mercer"}</h1>
            <p className="text-xs font-semibold text-slate-500 mt-1 font-mono uppercase tracking-widest">{resume.careerSummary?.substring(0, 50) || "Corporate candidate"}</p>
          </div>
          <div className="text-right text-[11px] font-mono text-slate-500 leading-normal shrink-0">
            <p className="font-bold text-slate-800">Phone: {resume.phone}</p>
            <p>Email: {resume.email}</p>
            <p>Address: {resume.address}</p>
          </div>
        </div>

        <div className="mb-5">
          <h2 className="font-bold text-xs uppercase tracking-widest text-slate-950 border-b border-slate-300 pb-1 mb-1.5">Executive Summary</h2>
          <p className="text-slate-700 leading-relaxed font-medium">{resume.careerSummary}</p>
        </div>

        <div className="mb-5">
          <h2 className="font-bold text-xs uppercase tracking-widest text-slate-950 border-b border-slate-300 pb-1 mb-2.5">Work Chronology</h2>
          <div className="space-y-4">
            {resume.experience?.map((exp) => (
              <div key={exp.id}>
                <div className="flex justify-between items-center text-slate-900">
                  <span className="font-extrabold text-[12px]">{exp.position} @ {exp.company}</span>
                  <span className="font-mono text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-600 font-bold">{exp.startDate} - {exp.endDate}</span>
                </div>
                <p className="text-slate-650 mt-1.5 whitespace-pre-line leading-relaxed font-semibold">{exp.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-5">
          <h2 className="font-bold text-xs uppercase tracking-widest text-slate-950 border-b border-slate-300 pb-1 mb-2">Education</h2>
          <div className="space-y-2">
            {resume.education?.map((edu) => (
              <div key={edu.id} className="flex justify-between items-center">
                <div>
                  <span className="font-extrabold text-slate-900">{edu.degree} in {edu.field}</span>
                  <span className="text-slate-500 font-semibold italic block">{edu.school}</span>
                </div>
                <div className="text-right font-mono text-[10px]">
                  <span className="font-bold block text-slate-650">Graduation: {edu.graduationDate}</span>
                  {edu.gpa && <span className="text-[9px] bg-yellow-50 text-amber-800 font-bold px-1.5 rounded">GPA: {edu.gpa}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <h2 className="font-bold text-xs uppercase tracking-widest text-slate-950 border-b border-slate-300 pb-1 mb-1.5">Skills</h2>
            <p className="font-mono text-[11px] font-bold text-slate-700">{(resume.skills || []).join(", ")}</p>
          </div>
          <div>
            <h2 className="font-bold text-xs uppercase tracking-widest text-slate-950 border-b border-slate-300 pb-1 mb-1.5">Certifications</h2>
            <p className="text-[11px] font-semibold text-slate-600">{(resume.certifications || []).join(", ")}</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Step Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/60 border border-slate-800 p-5 rounded-2xl no-print">
        <div>
          <span className="text-[9px] font-mono tracking-widest bg-violet-950 text-violet-400 border border-violet-900/30 font-bold uppercase px-2 py-0.5 rounded">
            Interactive Editor Module
          </span>
          <h2 className="text-base font-bold text-white uppercase tracking-wider mt-1.5">AI Visual Resume Compiler</h2>
          <p className="text-xs text-slate-400 leading-relaxed font-semibold">
            {activeStep === "list" && `Create high visual quality resumes and swap layouts on-the-fly. Saved Records Compilations: ${resumes.length}`}
            {activeStep === "basic" && "Step 1/5: Let we capture your essential candidate descriptors."}
            {activeStep === "experience" && "Step 2/5: Chronicle work histories, achievements and metrics."}
            {activeStep === "education" && "Step 3/5: Outline school credentials, degrees and academic marks."}
            {activeStep === "skills" && "Step 4/5: Catalog skills matrix, certifications and awards databases."}
            {activeStep === "preview" && "Step 5/5: Swap stylish layouts, print PDFs and update built resume."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeStep !== "list" && (
            <button
              onClick={() => {
                if (activeStep === "basic") setActiveStep("list");
                else if (activeStep === "experience") setActiveStep("basic");
                else if (activeStep === "education") setActiveStep("experience");
                else if (activeStep === "skills") setActiveStep("education");
                else if (activeStep === "preview") setActiveStep("skills");
              }}
              className="px-3.5 py-2 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
          )}

          {activeStep === "list" && (
            <button
              onClick={handleCreateNew}
              className="px-4 py-2.5 bg-violet-600 hover:bg-violet-750 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-violet-500/10 cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" /> Build New Resume
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="py-12 flex flex-col items-center justify-center space-y-3 font-mono no-print">
          <RefreshCw className="h-7 w-7 text-violet-400 animate-spin" />
          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Accessing compile servers...</span>
        </div>
      )}

      {/* STEP 0: Resume list management */}
      {!loading && activeStep === "list" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 no-print">
          {resumes.map((resumeItem) => (
            <div key={resumeItem.id} className="bg-slate-900 border border-slate-850 hover:border-slate-750 p-5 rounded-2xl flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <span className="text-[9px] uppercase font-mono bg-slate-950 px-2 py-0.5 border border-slate-850 text-slate-500 font-bold">
                  {resumeItem.templateId} Layout
                </span>
                <h3 className="text-sm font-bold text-white">{resumeItem.fullName}</h3>
                <p className="text-xs text-slate-400 font-semibold tracking-wide truncate">{resumeItem.email}</p>
                <div className="flex gap-2 text-[9px] font-bold text-slate-500 mt-2">
                  <span>Exp: {resumeItem.experience?.length || 0}</span>
                  <span>Edu: {resumeItem.education?.length || 0}</span>
                  <span>Skills: {resumeItem.skills?.length || 0}</span>
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-850/60 font-medium">
                <button
                  onClick={() => handleEditResume(resumeItem)}
                  className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-750 border border-slate-800 text-slate-200 text-xs text-center rounded-lg font-bold cursor-pointer transition"
                >
                  Edit
                </button>
                <button
                  onClick={() => {
                    setCurrentResume(resumeItem);
                    setActiveStep("preview");
                  }}
                  className="flex-1 py-1.5 bg-violet-600/20 hover:bg-violet-600/30 border border-violet-800/30 text-violet-400 text-xs text-center rounded-lg font-bold cursor-pointer transition"
                >
                  Preview Layout
                </button>
                <button
                  onClick={() => handleDeleteResume(resumeItem.id)}
                  className="p-1.5 border border-red-900/40 text-red-500 hover:bg-red-950/20 rounded-lg cursor-pointer transition"
                  title="Wipe state"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          {resumes.length === 0 && (
            <div className="col-span-full py-16 bg-slate-900/40 border border-slate-800 rounded-2xl text-center space-y-3">
              <span className="text-3xl">📄</span>
              <h3 className="text-sm font-bold text-slate-300 uppercase tracking-widest">Compiler database empty</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto font-semibold leading-relaxed">
                Compile your accomplishments now. Tap the construct button above to set up basic records and design beautiful PDFs.
              </p>
            </div>
          )}
        </div>
      )}

      {/* STEP 1: Basic Identifiers Info */}
      {activeStep === "basic" && currentResume && (
        <div className="bg-slate-900 border border-slate-850 rounded-2xl p-6 space-y-4 no-print text-left">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">Step 1: Contact coordinates & avatar</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Candidate Name</label>
              <input
                type="text"
                required
                value={currentResume.fullName}
                onChange={(e) => setCurrentResume(prev => ({ ...prev, fullName: e.target.value }))}
                placeholder="John Doe"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100 placeholder:text-slate-650"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Avatar / Photo URL</label>
              <input
                type="text"
                value={currentResume.profilePhoto}
                onChange={(e) => setCurrentResume(prev => ({ ...prev, profilePhoto: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100 placeholder:text-slate-650 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Phone Coordinates</label>
              <input
                type="text"
                value={currentResume.phone}
                onChange={(e) => setCurrentResume(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="+1 234 567 890"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Email Coordinates</label>
              <input
                type="email"
                value={currentResume.email}
                onChange={(e) => setCurrentResume(prev => ({ ...prev, email: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100 font-mono"
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Physical Address</label>
              <input
                type="text"
                value={currentResume.address}
                onChange={(e) => setCurrentResume(prev => ({ ...prev, address: e.target.value }))}
                placeholder="San Francisco, CA"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Linkedin Link</label>
              <input
                type="text"
                value={currentResume.linkedin}
                onChange={(e) => setCurrentResume(prev => ({ ...prev, linkedin: e.target.value }))}
                placeholder="linkedin.com/in/username"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Portfolio / Github</label>
              <input
                type="text"
                value={currentResume.portfolio}
                onChange={(e) => setCurrentResume(prev => ({ ...prev, portfolio: e.target.value }))}
                placeholder="github.com/username"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100 font-mono"
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono block">Executive Narrative / Summary</label>
              <textarea
                value={currentResume.careerSummary}
                onChange={(e) => setCurrentResume(prev => ({ ...prev, careerSummary: e.target.value }))}
                placeholder="Write a persuasive 3-4 sentence professional pitch emphasizing metrics and specialized focus..."
                rows={4}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100 placeholder:text-slate-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              onClick={() => setActiveStep("experience")}
              className="px-5 py-3 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              Continue to Experience <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Work Experience entry lists */}
      {activeStep === "experience" && currentResume && (
        <div className="bg-slate-900 border border-slate-850 rounded-2xl p-6.5 space-y-6 no-print text-left">
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">Step 2: Chronicle Work history</h3>
            <p className="text-xs text-slate-550 leading-relaxed font-semibold">Write detailed histories of roles. We strongly suggest aligning descriptions with the STAR framework (Situation, Task, Action, Result).</p>
          </div>

          {/* Current list in progress */}
          <div className="space-y-3">
            {currentResume.experience?.map((exp) => (
              <div key={exp.id} className="p-4 rounded-xl border border-slate-800 bg-slate-950/50 flex justify-between items-start gap-3">
                <div className="space-y-1 text-xs">
                  <h4 className="font-bold text-white">{exp.position} inside <span className="text-violet-400">{exp.company}</span></h4>
                  <span className="text-[10px] text-slate-500 block font-mono uppercase">{exp.startDate} - {exp.endDate}</span>
                  <p className="text-slate-450 mt-1 whitespace-pre-line leading-relaxed font-semibold">{exp.description}</p>
                </div>
                <button
                  onClick={() => removeItem("experience", exp.id)}
                  className="p-1.5 border border-slate-800 hover:border-red-900/35 text-slate-500 hover:text-red-500 rounded-lg transition shrink-0 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Construct new Entry block */}
          <div className="border border-slate-800 rounded-xl p-4 space-y-4 bg-slate-950/20 text-xs">
            <h4 className="font-bold text-slate-300 flex items-center gap-1.5"><Briefcase className="h-4 w-4" /> Add Experience Record</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-semibold">
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-slate-500 font-mono">Company / Organization</label>
                <input
                  type="text"
                  value={expCompany}
                  onChange={(e) => setExpCompany(e.target.value)}
                  placeholder="Stark Industries"
                  className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 font-mono text-slate-150"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-slate-500 font-mono">Job Position / Title</label>
                <input
                  type="text"
                  value={expPosition}
                  onChange={(e) => setExpPosition(e.target.value)}
                  placeholder="Senior Embedded Engineer"
                  className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-slate-150"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-slate-500 font-mono">Start Date</label>
                <input
                  type="text"
                  value={expStart}
                  onChange={(e) => setExpStart(e.target.value)}
                  placeholder="June 2022"
                  className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 font-mono text-slate-150"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-slate-500 font-mono">End Date</label>
                <input
                  type="text"
                  value={expEnd}
                  onChange={(e) => setExpEnd(e.target.value)}
                  placeholder="Present"
                  className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 font-mono text-slate-150"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-[9px] uppercase tracking-wider text-slate-500 font-mono block">Role Accomplishments (Metrics & Tech)</label>
                <textarea
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Developed firmware pipelines for flight core grids, resulting in 24% lower latency latency metrics. Coordinated loops with 5 core systems."
                  rows={4}
                  className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-slate-150 placeholder:text-slate-700"
                />
              </div>
            </div>

            <button
              onClick={addExperienceEntry}
              className="py-2.5 px-4 bg-slate-800 hover:bg-slate-750 border border-slate-805 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Save Experience Record
            </button>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              onClick={() => setActiveStep("education")}
              className="px-5 py-3 bg-violet-600 hover:bg-violet-750 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              Continue to Education <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Educational Logs entries */}
      {activeStep === "education" && currentResume && (
        <div className="bg-slate-900 border border-slate-850 rounded-2xl p-6 space-y-6 no-print text-left">
          <div className="space-y-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">Step 3: Higher Academic programs</h3>
            <p className="text-xs text-slate-500 font-semibold tracking-normal mt-1 mb-3">Add degree plans, university entries, major programs, and GPA certifications.</p>
          </div>

          {/* lists */}
          <div className="space-y-3">
            {currentResume.education?.map((edu) => (
              <div key={edu.id} className="p-4 rounded-xl border border-slate-800 bg-slate-950/50 flex justify-between items-start gap-4">
                <div className="space-y-1 text-xs">
                  <h4 className="font-bold text-white">{edu.degree} in <span className="text-cyan-400">{edu.field}</span></h4>
                  <span className="block text-slate-450 italic mt-0.5">{edu.school} ({edu.graduationDate})</span>
                  {edu.gpa && <span className="inline-block mt-1 font-mono text-[10px] text-amber-500 bg-amber-950/20 border border-amber-900/30 px-1.5 py-0.5 font-bold">GPA: {edu.gpa}</span>}
                </div>
                <button
                  onClick={() => removeItem("education", edu.id)}
                  className="p-1.5 border border-slate-800 hover:border-red-900/30 text-slate-500 hover:text-red-500 rounded-lg transition cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Subform construct */}
          <div className="border border-slate-800 rounded-xl p-4 space-y-4 bg-slate-950/20 text-xs">
            <h4 className="font-bold text-slate-300 flex items-center gap-1.5"><BookOpen className="h-4 w-4" /> Add Academic Credential</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-semibold">
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-slate-500 font-mono">Academy / University</label>
                <input
                  type="text"
                  value={eduSchool}
                  onChange={(e) => setEduSchool(e.target.value)}
                  placeholder="University of California, Berkeley"
                  className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-slate-150"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-slate-500 font-mono">Academic Degree</label>
                <input
                  type="text"
                  value={eduDegree}
                  onChange={(e) => setEduDegree(e.target.value)}
                  placeholder="Master of Science (M.S.)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-slate-150"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-slate-500 font-mono">Field of Study / Major</label>
                <input
                  type="text"
                  value={eduField}
                  onChange={(e) => setEduField(e.target.value)}
                  placeholder="Computer Engineering"
                  className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-slate-150"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider text-slate-500 font-mono block">Grad date / Year</label>
                  <input
                    type="text"
                    value={eduGrad}
                    onChange={(e) => setEduGrad(e.target.value)}
                    placeholder="May 2024"
                    className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 font-mono text-slate-150"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider text-slate-500 font-mono block">GPA Evaluation</label>
                  <input
                    type="text"
                    value={eduGpa}
                    onChange={(e) => setEduGpa(e.target.value)}
                    placeholder="3.88 / 4.0"
                    className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 font-mono text-slate-150"
                  />
                </div>
              </div>
            </div>

            <button
              onClick={addEducationEntry}
              className="py-2.5 px-4 bg-slate-800 hover:bg-slate-750 border border-slate-805 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Save Academic Credential
            </button>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              onClick={() => setActiveStep("skills")}
              className="px-5 py-3 bg-violet-600 hover:bg-violet-750 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              Continue to Skills & Extras <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Skills, Certifications catalogs */}
      {activeStep === "skills" && currentResume && (
        <div className="bg-slate-900 border border-slate-850 rounded-2xl p-6.5 space-y-6 no-print text-left">
          <div className="space-y-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">Step 4: Skill matrix & awards</h3>
            <p className="text-xs text-slate-500 font-semibold tracking-normal mt-1 mb-3">Add skills delimited by commas, awards lists, references and project details.</p>
          </div>

          {/* Sub project list */}
          <div className="space-y-4">
            <h4 className="font-bold text-slate-300 text-xs uppercase tracking-wider border-b border-slate-800 pb-1.5">Projects Portfolio</h4>
            <div className="space-y-2">
              {currentResume.projects?.map((p) => (
                <div key={p.id} className="p-3 border border-slate-805 bg-slate-950/40 text-xs flex justify-between items-start gap-4">
                  <div className="space-y-1">
                    <span className="font-bold text-white uppercase">{p.title} ({p.techStack})</span>
                    <p className="text-slate-400 mt-1 leading-relaxed font-semibold">{p.description}</p>
                  </div>
                  <button
                    onClick={() => removeItem("projects", p.id)}
                    className="p-1 border border-slate-800 text-slate-500 hover:text-red-500 rounded cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* construct projects */}
            <div className="p-4 border border-slate-800/80 bg-slate-950/20 text-xs space-y-4">
              <h5 className="font-bold text-slate-400">Add Project Element</h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-semibold">
                <div className="space-y-1">
                  <label className="text-[9px] font-mono uppercase text-slate-500">Project Title</label>
                  <input
                    type="text"
                    value={projTitle}
                    onChange={(e) => setProjTitle(e.target.value)}
                    placeholder="SaaS Stripe dashboard integrations"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-150"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-mono uppercase text-slate-500">Tech Stack</label>
                  <input
                    type="text"
                    value={projTech}
                    onChange={(e) => setProjTech(e.target.value)}
                    placeholder="React, Express, Tailwind"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-150"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[9px] font-mono uppercase text-slate-500">Description</label>
                  <textarea
                    value={projDesc}
                    onChange={(e) => setProjDesc(e.target.value)}
                    rows={2}
                    placeholder="Built full stack checkout drawer logic managing secure API sessions..."
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-150"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={addProjectEntry}
                className="py-1.5 px-3 border border-slate-800 bg-slate-950 hover:bg-slate-900 border border-slate-805 text-slate-200 hover:text-white rounded text-[11px] font-bold cursor-pointer"
              >
                ✓ Append Project
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Skills Delimited by Commas</label>
              <input
                type="text"
                placeholder="Python, React, TypeScript, Docker, GCP"
                onChange={(e) => {
                  const arr = e.target.value.split(",").map(s => s.trim()).filter(Boolean);
                  setCurrentResume(p => ({ ...p, skills: arr }));
                }}
                value={(currentResume.skills || []).join(", ")}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Certifications Delimited by Commas</label>
              <input
                type="text"
                placeholder="AWS Solution Architect, Scrum Master"
                onChange={(e) => {
                  const arr = e.target.value.split(",").map(s => s.trim()).filter(Boolean);
                  setCurrentResume(p => ({ ...p, certifications: arr }));
                }}
                value={(currentResume.certifications || []).join(", ")}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Languages Delimited by Commas</label>
              <input
                type="text"
                placeholder="English (Native), Spanish (Conversational)"
                onChange={(e) => {
                  const arr = e.target.value.split(",").map(s => s.trim()).filter(Boolean);
                  setCurrentResume(p => ({ ...p, languages: arr }));
                }}
                value={(currentResume.languages || []).join(", ")}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">Awards Delimited by Commas</label>
              <input
                type="text"
                placeholder="Dean's List 2023, Stark Innovator of Year"
                onChange={(e) => {
                  const arr = e.target.value.split(",").map(s => s.trim()).filter(Boolean);
                  setCurrentResume(p => ({ ...p, awards: arr }));
                }}
                value={(currentResume.awards || []).join(", ")}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100 font-mono"
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className="text-[10px] text-slate-500 font-bold uppercase font-mono">References</label>
              <input
                type="text"
                placeholder="Available on request or direct contact details..."
                value={currentResume.references}
                onChange={(e) => setCurrentResume(prev => ({ ...prev, references: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-100"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              onClick={() => setActiveStep("preview")}
              className="px-5 py-3 bg-violet-600 hover:bg-violet-750 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              Continue to Preview & Templates <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: Template layout choosing & save controls */}
      {activeStep === "preview" && currentResume && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-slate-900 border border-slate-850 p-5 rounded-2xl flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 no-print text-left">
            <div className="space-y-1 shrink-0">
              <label className="text-[10px] uppercase font-bold tracking-widest text-violet-400 font-mono block">Layout Template Swapper</label>
              <select
                value={currentResume.templateId}
                onChange={(e) => {
                  const selectedId = e.target.value;
                  // Removed subscription checks - All templates unlocked!
                  setCurrentResume(prev => ({ ...prev, templateId: selectedId }));
                }}
                className="mt-1 px-4 py-2 bg-slate-950 border border-slate-800 text-slate-100 text-xs rounded-xl font-bold font-mono focus:outline-none focus:ring-1 focus:ring-violet-500"
              >
                {TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-bold text-xs">
              <button
                onClick={handleDownloadDOCX}
                className="flex-1 lg:flex-initial py-2.5 px-3 bg-slate-800 hover:bg-slate-750 border border-slate-800 text-slate-200 text-center rounded-xl transition cursor-pointer"
              >
                Download Real DOCX
              </button>
              <button
                onClick={handlePrintPDF}
                className="flex-1 lg:flex-initial py-2.5 px-3 bg-cyan-600/10 hover:bg-cyan-600/20 border border-cyan-800/40 text-cyan-400 text-center rounded-xl transition cursor-pointer"
              >
                Export PDF (Print)
              </button>
              <button
                onClick={handleSaveResume}
                className="flex-1 lg:flex-initial py-2.5 px-4 bg-violet-600 hover:bg-violet-750 text-white rounded-xl transition shadow-lg shadow-violet-500/10 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Save className="h-4 w-4" /> Save Visual Record
              </button>
            </div>
          </div>

          {/* Render Active Print Frame */}
          <div className="print-canvas-wrapper select-text">
            {renderResumeTemplate(currentResume)}
          </div>
        </div>
      )}
    </div>
  );
}
