import { NavLink, Link } from "react-router-dom";
import { Glasses, ScanFace, Sparkles } from "lucide-react";
import { useFaceShape } from "../context/FaceShapeContext";

export default function Layout({ children }) {
  const { detectedShape } = useFaceShape();

  const navLinkClass = ({ isActive }) =>
    `px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
      isActive
        ? "bg-[#1C1917] text-white shadow-sm"
        : "text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3EFE8]"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F3] text-[#1C1917]">
      {/* Sticky Translucent Navbar */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-[#EAE3D7]/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="w-9 h-9 rounded-xl bg-[#1C1917] text-[#E6C7A3] flex items-center justify-center shadow-sm group-hover:bg-[#BD8755] group-hover:text-white transition-colors">
              <Glasses className="w-5 h-5" />
            </span>
            <span className="text-2xl font-extrabold tracking-tight text-[#1C1917]">
              FaceShape<span className="text-[#BD8755]">.</span>
            </span>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/deteksi" className={navLinkClass}>
              Deteksi Wajah
            </NavLink>
            <NavLink to="/rekomendasi" className={navLinkClass}>
              Rekomendasi
            </NavLink>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {detectedShape ? (
              <Link
                to="/rekomendasi"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F8F1E7] border border-[#E5D2BA] text-xs font-bold text-[#8E5F33] hover:bg-[#F2E5D4] transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#BD8755]" />
                <span>Wajahmu: {detectedShape}</span>
              </Link>
            ) : (
              <Link
                to="/deteksi"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#BD8755] text-white text-xs font-bold hover:bg-[#A67344] transition-colors shadow-sm"
              >
                <ScanFace className="w-3.5 h-3.5" />
                <span>Mulai Scan</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">{children}</main>

      <footer className="mt-auto bg-[#1C1917] text-[#A8A29E] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-white text-sm">
              FaceShape<span className="text-[#BD8755]">.</span>
            </span>
            <span className="text-[#78716C]">•</span>
            <span>Smart Eyewear Recommendation & Virtual Try-On</span>
          </div>
          <p className="text-[#78716C]">
            © 2026 FaceShape — Powered by MediaPipe 468 & E17 SVM
          </p>
        </div>
      </footer>
    </div>
  );
}
