import { useEffect, useRef, useState } from "react";
import { Download, Eye, EyeOff, RotateCcw, Sparkles } from "lucide-react";
import { downloadCanvasImage, renderComposite } from "../lib/tryonEngine";

export default function TryOnStudio({
  photo,
  anchors,
  allFrames = [],
  selectedFrameName = "",
  onSelectFrame,
  adjustments,
  onChangeAdjustments,
  onResetAdjustments,
  title = "Coba Kacamata di Wajahmu",
  subtitle = "VIRTUAL EYEWEAR TRY-ON",
  compact = false,
}) {
  const canvasRef = useRef(null);
  const [hideGlassesPreview, setHideGlassesPreview] = useState(false);

  const selectedFrame = allFrames.find((f) => f.name === selectedFrameName) || null;

  // Urutkan: Tanpa Kacamata -> Frame Rekomendasi -> Frame Lainnya
  const recommended = allFrames.filter((f) => f.is_recommended);
  const others = allFrames.filter((f) => !f.is_recommended);
  const orderedFrames = [
    { name: "", overlay_url: "", image_url: "", is_recommended: false },
    ...recommended,
    ...others,
  ];

  useEffect(() => {
    let cancelled = false;
    if (!canvasRef.current || !photo) return;

    const overlayUrl = hideGlassesPreview ? "" : selectedFrame?.overlay_url || "";
    renderComposite(
      canvasRef.current,
      photo,
      anchors,
      overlayUrl,
      selectedFrame?.name || "",
      adjustments
    ).catch((err) => {
      if (!cancelled) console.error("Try-On composite error:", err);
    });

    return () => {
      cancelled = true;
    };
  }, [photo, anchors, selectedFrame, adjustments, hideGlassesPreview]);

  if (!photo || !anchors) return null;

  const scalePct = Math.round((adjustments?.scale ?? 1.0) * 100);
  const offsetYVal = Math.round(adjustments?.offsetY ?? 0);

  return (
    <div className={compact ? "" : "mt-10 pt-8 border-t border-[#ECE4D8]"}>
      {/* Studio Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#BD8755] mb-1.5">
            {subtitle}
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1917]">
            {title.split("Wajahmu")[0]}
            {title.includes("Wajahmu") && (
              <span className="text-[#BD8755]">Wajahmu</span>
            )}
          </h3>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onMouseDown={() => setHideGlassesPreview(true)}
            onMouseUp={() => setHideGlassesPreview(false)}
            onMouseLeave={() => setHideGlassesPreview(false)}
            onTouchStart={() => setHideGlassesPreview(true)}
            onTouchEnd={() => setHideGlassesPreview(false)}
            onClick={() => setHideGlassesPreview((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F5F1EB] border border-[#E5DACB] text-xs font-semibold text-[#57534E] hover:border-[#BD8755] hover:text-[#1C1917] transition-colors cursor-pointer"
            title="Bandingkan tampilan tanpa & dengan kacamata"
          >
            {hideGlassesPreview ? (
              <>
                <Eye className="w-3.5 h-3.5 text-[#BD8755]" />
                <span>Tampilkan Frame</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5 text-[#78716C]" />
                <span>Bandingkan Asli</span>
              </>
            )}
          </button>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF3EA] border border-[#E6D3BC] text-xs font-bold text-[#8E5F33]">
            <Sparkles className="w-3.5 h-3.5 text-[#BD8755]" />
            <span>
              {selectedFrameName ? selectedFrameName : "Tanpa Kacamata"}
            </span>
          </span>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Canvas Stage */}
        <div className="lg:col-span-7">
          <div className="relative rounded-2xl bg-[#1C1917] overflow-hidden aspect-[4/3] flex items-center justify-center shadow-inner border border-[#2C2825]">
            <canvas
              ref={canvasRef}
              className="w-full h-full object-contain block"
            />
            {hideGlassesPreview && (
              <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/70 text-white text-[11px] font-semibold backdrop-blur-xs">
                Foto Asli (Tanpa Frame)
              </span>
            )}
          </div>
        </div>

        {/* Controls Panel */}
        <div className="lg:col-span-5 rounded-2xl bg-[#FAF8F4] border border-[#EAE2D6] p-5 space-y-5">
          <p className="text-xs text-[#78716C] leading-relaxed">
            Frame berlabel <strong className="text-[#9E6734]">Rekomendasi</strong>{" "}
            dipilih sesuai bentuk wajahmu. Pilih model apa saja untuk melihat
            kecocokannya secara langsung.
          </p>

          {/* 9-Frame Visual Selector Grid */}
          <div className="grid grid-cols-3 gap-2.5 max-h-[268px] overflow-y-auto pr-1">
            {orderedFrames.map((frame) => {
              const isActive = frame.name === selectedFrameName;
              return (
                <button
                  key={frame.name || "__none__"}
                  type="button"
                  onClick={() => {
                    setHideGlassesPreview(false);
                    onSelectFrame(frame.name);
                  }}
                  className={`relative flex flex-col items-center gap-1.5 p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#FDF8F2] border-[#BD8755] ring-2 ring-[#BD8755]/20 shadow-xs"
                      : "bg-white border-[#EAE2D7] hover:border-[#D5B99B]"
                  }`}
                >
                  {frame.image_url ? (
                    <img
                      src={frame.image_url}
                      alt={frame.name}
                      loading="lazy"
                      className="w-full h-11 object-contain"
                    />
                  ) : (
                    <div className="w-full h-11 rounded-lg bg-[#F3EFE9] flex items-center justify-center text-[#A8A29E] font-bold text-sm">
                      ✕
                    </div>
                  )}

                  <span className="text-[11px] font-bold text-[#292524] leading-tight">
                    {frame.name || "Tanpa Frame"}
                  </span>

                  {frame.is_recommended && (
                    <span className="px-2 py-0.5 rounded-full bg-[#F5E6D3] text-[#9A6331] text-[9px] font-extrabold uppercase tracking-wider">
                      Rekomendasi
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Sliders */}
          <div className="pt-4 border-t border-[#EAE2D6] space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <label htmlFor="tryon-scale-slider" className="text-[#44403C]">
                  Ukuran Frame
                </label>
                <span className="text-[#BD8755] font-bold">{scalePct}%</span>
              </div>
              <input
                id="tryon-scale-slider"
                type="range"
                min={80}
                max={130}
                step={1}
                value={scalePct}
                onChange={(e) =>
                  onChangeAdjustments({
                    ...adjustments,
                    scale: Number(e.target.value) / 100,
                  })
                }
                className="w-full bronze-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <label htmlFor="tryon-offset-slider" className="text-[#44403C]">
                  Posisi Atas / Bawah
                </label>
                <span className="text-[#BD8755] font-bold">
                  {offsetYVal > 0 ? `+${offsetYVal}` : offsetYVal} px
                </span>
              </div>
              <input
                id="tryon-offset-slider"
                type="range"
                min={-20}
                max={20}
                step={1}
                value={offsetYVal}
                onChange={(e) =>
                  onChangeAdjustments({
                    ...adjustments,
                    offsetY: Number(e.target.value),
                  })
                }
                className="w-full bronze-slider"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setHideGlassesPreview(false);
                onResetAdjustments();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[#F0EBE4] text-[#7A5E42] text-xs font-bold hover:bg-[#E5D9C9] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Posisi</span>
            </button>

            <button
              type="button"
              onClick={() =>
                downloadCanvasImage(
                  canvasRef.current,
                  hideGlassesPreview ? "asli" : selectedFrameName
                )
              }
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[#1C1917] text-white text-xs font-bold hover:bg-[#BD8755] transition-colors cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Simpan Try-On</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
