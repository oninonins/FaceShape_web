import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Glasses,
  ScanFace,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { useFaceShape } from "../context/FaceShapeContext";

const SHAPE_INFO = [
  {
    name: "Heart",
    tagline: "Dahi proporsional lebar dengan dagu meruncing lembut.",
    bestFrames: ["Aviator", "Round Frame", "Oval Frame"],
    previewImage: "/static/images/overlays/aviator-gold.png",
  },
  {
    name: "Oblong",
    tagline: "Proporsi wajah memanjang dengan garis pipi lurus.",
    bestFrames: ["Oversized", "Wayfarer", "Square Frame"],
    previewImage: "/static/images/overlays/oversized-square.png",
  },
  {
    name: "Oval",
    tagline: "Proporsi seimbang dan fleksibel untuk berbagai gaya frame.",
    bestFrames: ["Wayfarer", "Square Frame", "Cat Eye"],
    previewImage: "/static/images/overlays/wayfarer-black.png",
  },
  {
    name: "Round",
    tagline: "Kontur pipi penuh dan lembut dengan lebar & panjang seimbang.",
    bestFrames: ["Rectangle", "Square Frame", "Geometric"],
    previewImage: "/static/images/overlays/rectangle-metal.png",
  },
  {
    name: "Square",
    tagline: "Rahang tegas dan dahi lebar dengan sudut wajah terdefinisi.",
    bestFrames: ["Round Frame", "Oval Frame", "Cat Eye"],
    previewImage: "/static/images/overlays/round-tortoise.png",
  },
];

const STEPS = [
  {
    num: "01",
    icon: Camera,
    title: "Auto Capture Cerdas",
    desc: "Sistem memeriksa pose frontal, jarak kamera, dan pencahayaan secara real-time lalu memotret otomatis saat posisimu stabil.",
  },
  {
    num: "02",
    icon: ScanFace,
    title: "Analisis 13 Fitur Wajah",
    desc: "468 landmark wajah MediaPipe diekstrak menjadi 13 rasio geometris hibrida dan diklasifikasi menggunakan model E17 SVM.",
  },
  {
    num: "03",
    icon: Glasses,
    title: "Virtual Try-On Instan",
    desc: "Rekomendasi kacamata langsung terpasang otomatis di wajahmu lengkap dengan pengaturan ukuran, posisi, dan unduh foto.",
  },
];

export default function HomePage() {
  const [activeShapeIdx, setActiveShapeIdx] = useState(0);
  const { allFrames } = useFaceShape();
  const activeShape = SHAPE_INFO[activeShapeIdx];

  return (
    <div className="flex flex-col">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-[480px] h-[480px] rounded-full bg-[#BD8755]/10 blur-3xl"
        />

        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24 grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Content */}
          <div className="lg:col-span-7 space-y-7">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E7DDD0] shadow-xs text-[11px] font-bold uppercase tracking-[0.2em] text-[#A26E3F]">
              <Sparkles className="w-3.5 h-3.5 text-[#BD8755]" />
              <span>Smart Face Shape Analysis</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-extrabold tracking-tight leading-[1.08] text-[#1C1917]">
              Temukan Kacamata{" "}
              <span className="font-serif italic font-bold text-[#BD8755] tracking-normal">
                yang Cocok
              </span>{" "}
              untuk Wajahmu.
            </h1>

            <p className="text-base sm:text-lg text-[#68625C] leading-relaxed max-w-xl">
              Kenali bentuk wajahmu secara akurat lewat kamera, dapatkan
              rekomendasi model frame personal, dan coba langsung melalui{" "}
              <strong className="text-[#1C1917] font-semibold">
                Virtual Try-On
              </strong>{" "}
              dalam hitungan detik.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to="/deteksi"
                className="inline-flex items-center gap-2.5 px-7 py-4 rounded-xl bg-[#1C1917] text-white text-sm font-bold hover:bg-[#BD8755] transition-all duration-200 shadow-md hover:shadow-lg"
              >
                <ScanFace className="w-4 h-4" />
                <span>Mulai Deteksi Wajah</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <a
                href="#cara-kerja"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-xl bg-white border border-[#E5DBD0] text-[#44403C] text-sm font-semibold hover:border-[#BD8755] hover:text-[#BD8755] transition-colors"
              >
                Cara Kerja
              </a>
            </div>

            {/* Trust / Tech metrics */}
            <div className="pt-4 grid grid-cols-3 gap-4 max-w-lg border-t border-[#E8E0D5]">
              <div>
                <p className="text-xl font-extrabold text-[#1C1917]">5 Kelas</p>
                <p className="text-xs text-[#78716C] mt-0.5">
                  Heart • Oblong • Oval • Round • Square
                </p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-[#1C1917]">9 Frame</p>
                <p className="text-xs text-[#78716C] mt-0.5">
                  Koleksi Virtual Try-On Instan
                </p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-[#1C1917]">13 Fitur</p>
                <p className="text-xs text-[#78716C] mt-0.5">
                  Model E17 SVM • MediaPipe 468
                </p>
              </div>
            </div>
          </div>

          {/* Right Interactive Optical Showcase Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl bg-white border border-[#EAE2D6] p-6 sm:p-7 shadow-[0_20px_60px_-20px_rgba(28,25,23,0.12)]">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9C7046]">
                  Pratinjau 5 Bentuk Wajah
                </span>
                <span className="text-xs font-semibold text-[#78716C]">
                  {allFrames.length || 9} Koleksi Frame
                </span>
              </div>

              {/* Interactive Shape Selector Pills */}
              <div className="flex flex-wrap gap-1.5 mb-5">
                {SHAPE_INFO.map((shape, idx) => (
                  <button
                    key={shape.name}
                    type="button"
                    onClick={() => setActiveShapeIdx(idx)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      idx === activeShapeIdx
                        ? "bg-[#1C1917] text-white shadow-xs"
                        : "bg-[#F5F1EB] text-[#6B6259] hover:bg-[#EAE1D5]"
                    }`}
                  >
                    {shape.name}
                  </button>
                ))}
              </div>

              {/* Featured Eyewear Visual */}
              <div className="relative rounded-2xl bg-gradient-to-br from-[#F7F1E9] to-[#EDE2D3] p-6 flex items-center justify-center aspect-[4/3] overflow-hidden">
                <div
                  aria-hidden="true"
                  className="absolute w-52 h-52 rounded-full border border-white/60"
                />
                <img
                  src={activeShape.previewImage}
                  alt={`Rekomendasi frame untuk wajah ${activeShape.name}`}
                  className="relative z-10 w-[82%] max-h-[65%] object-contain drop-shadow-[0_14px_20px_rgba(28,25,23,0.18)] transition-all duration-300"
                />
                <span className="absolute bottom-3 left-3 z-10 px-3 py-1 rounded-full bg-white/90 backdrop-blur-xs text-[11px] font-bold text-[#1C1917] shadow-xs">
                  Wajah {activeShape.name}
                </span>
              </div>

              <div className="mt-5 space-y-3">
                <p className="text-sm text-[#57534E] leading-relaxed">
                  {activeShape.tagline}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-[#8C7B6B]">
                    Cocok dengan:
                  </span>
                  {activeShape.bestFrames.map((f) => (
                    <span
                      key={f}
                      className="px-2.5 py-1 rounded-md bg-[#F8F3EC] border border-[#EADBC8] text-[11px] font-bold text-[#8E5F33]"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Workflow Section */}
      <section
        id="cara-kerja"
        className="bg-white border-y border-[#ECE4D9] py-16 lg:py-20"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#BD8755] mb-2">
              Alur Kerja Sistem
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1C1917]">
              Dari Scan Kamera ke{" "}
              <span className="text-[#BD8755]">Try-On Kacamata</span> dalam 3
              Langkah
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="rounded-2xl bg-[#FAF8F4] border border-[#ECE4D8] p-7 hover:border-[#D9C2A7] transition-colors"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-xl bg-white border border-[#EAE0D3] flex items-center justify-center text-[#BD8755] shadow-2xs">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-serif text-3xl font-bold text-[#D9C7B2]">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#1C1917] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#68625C] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Bottom CTA Banner */}
          <div className="mt-12 rounded-2xl bg-[#1C1917] text-white p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#E6C7A3]">
                <CheckCircle2 className="w-4 h-4" />
                <span>Real-time Quality Gating • Tanpa Upload Manual</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Siap mencoba frame terbaik untuk bentuk wajahmu?
              </h3>
              <p className="text-sm text-[#A8A29E]">
                Aktifkan kamera, posisikan wajah di bingkai oval, dan biarkan
                Auto Capture bekerja untukmu.
              </p>
            </div>

            <Link
              to="/deteksi"
              className="shrink-0 inline-flex items-center gap-2.5 px-7 py-4 rounded-xl bg-[#BD8755] text-white text-sm font-bold hover:bg-[#D19A67] transition-colors shadow-md"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Buka Studio Deteksi</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
