import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Glasses,
  ScanFace,
  Sparkles,
} from "lucide-react";
import { useFaceShape } from "../context/FaceShapeContext";
import TryOnStudio from "../components/TryOnStudio";

export default function RecommendationPage() {
  const {
    allFrames,
    capturedPhoto,
    eyewearAnchors,
    detectedShape,
    shapeDescription,
    recommendations,
    selectedFrameName,
    adjustments,
    updateSelectedFrame,
    updateAdjustments,
    resetAdjustments,
  } = useFaceShape();

  const [viewMode, setViewMode] = useState("recommended");
  const tryOnPanelRef = useRef(null);

  const hasTryOnPhoto = Boolean(capturedPhoto && eyewearAnchors);

  const handleTryFrame = (frameName) => {
    updateSelectedFrame(frameName);
    tryOnPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (!detectedShape) {
    return (
      <div className="max-w-3xl mx-auto w-full px-5 sm:px-8 py-16">
        <div className="bg-white rounded-3xl border border-[#EAE2D6] p-10 sm:p-14 text-center shadow-xs space-y-5">
          <div className="w-20 h-20 rounded-2xl bg-[#F8F1E7] text-[#BD8755] flex items-center justify-center mx-auto">
            <Glasses className="w-9 h-9" />
          </div>
          <h1 className="text-3xl font-extrabold text-[#1C1917]">
            Belum Ada Hasil Deteksi
          </h1>
          <p className="text-sm sm:text-base text-[#78716C] max-w-md mx-auto leading-relaxed">
            Silakan lakukan deteksi bentuk wajah terlebih dahulu agar kami dapat
            menyiapkan rekomendasi kacamata personal dan Virtual Try-On untukmu.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/deteksi"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#1C1917] text-white text-sm font-bold hover:bg-[#BD8755] transition-colors shadow-sm"
            >
              <ScanFace className="w-4 h-4" />
              <span>Mulai Deteksi Wajah</span>
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F2EDE6] text-[#57534E] text-sm font-semibold hover:bg-[#E7DED1] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Home</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto w-full px-5 sm:px-8 py-10 lg:py-14 space-y-10">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#BD8755]">
          Personalized Eyewear Recommendation
        </p>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1C1917]">
          Rekomendasi Kacamata{" "}
          <span className="font-serif italic text-[#BD8755] font-bold">
            untukmu
          </span>
        </h1>
        <p className="text-sm sm:text-base text-[#68625C]">
          Disusun khusus berdasarkan hasil klasifikasi bentuk wajah{" "}
          <strong className="text-[#1C1917]">E17 SVM</strong>.
        </p>
      </div>

      {/* Detected Shape Banner */}
      <section className="bg-white rounded-3xl border border-[#EAE2D6] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-5 shadow-xs">
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#F8F1E7] border border-[#EAD8C2] text-[#BD8755] flex items-center justify-center shrink-0">
          <Glasses className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#9A7249]">
            Bentuk Wajah Terdeteksi
          </span>
          <h2 className="font-serif italic text-3xl sm:text-4xl font-bold text-[#BD8755]">
            {detectedShape}
          </h2>
          <p className="text-sm text-[#68625C] leading-relaxed max-w-3xl">
            {shapeDescription}
          </p>
        </div>
      </section>

      {/* Embedded Virtual Try-On Panel (appears if photo was captured) */}
      {hasTryOnPhoto && (
        <section
          ref={tryOnPanelRef}
          className="bg-white rounded-3xl border border-[#EAE2D6] p-6 sm:p-8 shadow-xs"
        >
          <TryOnStudio
            photo={capturedPhoto}
            anchors={eyewearAnchors}
            allFrames={allFrames}
            selectedFrameName={selectedFrameName}
            onSelectFrame={updateSelectedFrame}
            adjustments={adjustments}
            onChangeAdjustments={updateAdjustments}
            onResetAdjustments={resetAdjustments}
            title="Pratinjau Kacamata di Wajahmu"
            compact
          />
        </section>
      )}

      {/* Recommendations & Full Catalog Tabs */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1917]">
              {viewMode === "recommended"
                ? "Model Frame yang Direkomendasikan"
                : "Seluruh Koleksi Frame (9 Model)"}
            </h2>
            <p className="text-sm text-[#78716C] mt-1">
              {viewMode === "recommended"
                ? "3 pilihan frame terbaik untuk menyeimbangkan proporsi wajahmu."
                : "Eksplorasi seluruh koleksi frame kacamata yang tersedia untuk Virtual Try-On."}
            </p>
          </div>

          <div className="inline-flex rounded-full bg-[#EFEAE2] p-1 self-start">
            <button
              type="button"
              onClick={() => setViewMode("recommended")}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                viewMode === "recommended"
                  ? "bg-[#1C1917] text-white shadow-xs"
                  : "text-[#68625C] hover:text-[#1C1917]"
              }`}
            >
              Rekomendasi ({recommendations.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode("all")}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                viewMode === "all"
                  ? "bg-[#1C1917] text-white shadow-xs"
                  : "text-[#68625C] hover:text-[#1C1917]"
              }`}
            >
              Semua Koleksi ({allFrames.length})
            </button>
          </div>
        </div>

        {viewMode === "recommended" ? (
          <div className="grid md:grid-cols-3 gap-6">
            {recommendations.map((item) => {
              const isSelected = hasTryOnPhoto && selectedFrameName === item.name;
              return (
                <article
                  key={item.name}
                  className={`bg-white rounded-2xl border overflow-hidden flex flex-col transition-all ${
                    isSelected
                      ? "border-[#BD8755] ring-2 ring-[#BD8755]/20 shadow-md"
                      : "border-[#EAE2D6] hover:border-[#D5B99B] shadow-xs"
                  }`}
                >
                  <div className="h-52 bg-gradient-to-br from-[#F7F1E9] to-[#EFE6D9] p-5 flex items-center justify-center">
                    <img
                      src={item.image_url}
                      alt={`Kacamata ${item.name}`}
                      loading="lazy"
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-md bg-[#FAF2E8] text-[#A26E3F] text-[10px] font-extrabold uppercase tracking-wider">
                        {item.category}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                          <Check className="w-3.5 h-3.5" /> Aktif
                        </span>
                      )}
                    </div>

                    <h3 className="text-xl font-extrabold text-[#1C1917] mt-3 mb-2">
                      {item.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#68625C] leading-relaxed">
                      {item.description}
                    </p>

                    <div className="mt-4 pt-4 border-t border-[#F0E9DF] flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#BD8755]">
                        Alasan Rekomendasi
                      </p>
                      <p className="text-xs text-[#68625C] leading-relaxed mt-1.5">
                        {item.reason}
                      </p>
                    </div>

                    {hasTryOnPhoto ? (
                      <button
                        type="button"
                        onClick={() => handleTryFrame(item.name)}
                        className={`mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#BD8755] text-white"
                            : "bg-[#1C1917] text-white hover:bg-[#BD8755]"
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          {isSelected ? "Sedang Dicoba ✓" : "Coba di Wajahmu"}
                        </span>
                      </button>
                    ) : (
                      <Link
                        to="/deteksi"
                        className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#1C1917] text-white text-xs font-bold hover:bg-[#BD8755] transition-colors"
                      >
                        <ScanFace className="w-3.5 h-3.5" />
                        <span>Ambil Foto untuk Try-On</span>
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-5">
            {allFrames.map((frame) => {
              const isSelected = hasTryOnPhoto && selectedFrameName === frame.name;
              return (
                <article
                  key={frame.name}
                  className={`bg-white rounded-2xl border overflow-hidden flex flex-col transition-all ${
                    isSelected
                      ? "border-[#BD8755] ring-2 ring-[#BD8755]/20 shadow-md"
                      : "border-[#EAE2D6] hover:border-[#D5B99B]"
                  }`}
                >
                  <div className="h-44 bg-[#F5EFE7] p-4 flex items-center justify-center relative">
                    <img
                      src={frame.image_url}
                      alt={frame.name}
                      loading="lazy"
                      className="w-full h-full object-contain"
                    />
                    {frame.is_recommended && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#BD8755] text-white text-[10px] font-bold">
                        Rekomendasi
                      </span>
                    )}
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-[#1C1917]">
                      {frame.name}
                    </h3>
                    {hasTryOnPhoto ? (
                      <button
                        type="button"
                        onClick={() => handleTryFrame(frame.name)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#BD8755] text-white"
                            : "bg-[#1C1917] text-white hover:bg-[#BD8755]"
                        }`}
                      >
                        {isSelected ? "Aktif ✓" : "Coba"}
                      </button>
                    ) : (
                      <Link
                        to="/deteksi"
                        className="px-3.5 py-2 rounded-lg bg-[#F0EBE4] text-[#7A5E42] text-xs font-bold hover:bg-[#E4D7C6]"
                      >
                        Scan Dulu
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Footer Nav Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
        <Link
          to="/deteksi"
          className="px-6 py-3.5 rounded-xl bg-[#F0EBE4] text-[#7A5E42] text-sm font-bold hover:bg-[#E4D7C6] transition-colors"
        >
          Deteksi Ulang
        </Link>
        <Link
          to="/"
          className="px-6 py-3.5 rounded-xl bg-[#1C1917] text-white text-sm font-bold hover:bg-[#BD8755] transition-colors"
        >
          Kembali ke Home
        </Link>
      </div>
    </div>
  );
}
