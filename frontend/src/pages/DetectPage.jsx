import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  ScanFace,
  Sparkles,
  Sun,
} from "lucide-react";
import { useFaceShape } from "../context/FaceShapeContext";
import TryOnStudio from "../components/TryOnStudio";
import {
  DEFAULT_ADJUSTMENTS,
  drawLiveFrameSync,
  lerpAnchors,
} from "../lib/tryonEngine";

const AUTO_CAPTURE_HOLD_MS = 2500;
const QUALITY_POLL_MS = 550;

const GUIDANCE_ITEMS = [
  {
    num: "01",
    title: "Posisi Wajah",
    desc: "Hadapkan wajah lurus ke kamera di dalam bingkai oval.",
  },
  {
    num: "02",
    title: "Kemiringan Kepala",
    desc: "Usahakan kepala tetap tegak dan tidak menoleh ke samping.",
  },
  {
    num: "03",
    title: "Pencahayaan Merata",
    desc: "Pastikan area wajah mendapat cahaya cukup dan tidak terlalu gelap.",
  },
  {
    num: "04",
    title: "Jarak Ideal",
    desc: "Posisikan wajah jelas di tengah layar, tidak terlalu jauh atau dekat.",
  },
];

export default function DetectPage() {
  const {
    allFrames,
    capturedPhoto: savedPhoto,
    eyewearAnchors: savedAnchors,
    detectedShape,
    shapeDescription,
    scores,
    selectedFrameName,
    adjustments,
    applyAnalysisResult,
    updateSelectedFrame,
    updateAdjustments,
    resetAdjustments,
  } = useFaceShape();

  // Camera & UI State
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraBadge, setCameraBadge] = useState("Kamera Mati");
  const [cameraMessage, setCameraMessage] = useState(
    "Izinkan akses kamera untuk memulai deteksi bentuk wajah."
  );
  const [statusState, setStatusState] = useState({
    type: "warning",
    message: "Menunggu kamera diaktifkan.",
  });
  const [autoCaptureEnabled, setAutoCaptureEnabled] = useState(true);
  const [isHoldingSteady, setIsHoldingSteady] = useState(false);
  const [flashActive, setFlashActive] = useState(false);

  const [qualityData, setQualityData] = useState(null);
  const [localPhoto, setLocalPhoto] = useState(savedPhoto || null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisDone, setAnalysisDone] = useState(Boolean(detectedShape && savedPhoto));
  const [errorBanner, setErrorBanner] = useState("");

  // Live Try-On Selection
  const [liveFrame, setLiveFrame] = useState({ name: "", overlay_url: "" });

  // Refs for stable non-re-rendering loops
  const videoRef = useRef(null);
  const liveCanvasRef = useRef(null);
  const resultSectionRef = useRef(null);
  const streamRef = useRef(null);
  const pollTimerRef = useRef(null);
  const checkingRef = useRef(false);
  const holdTimerRef = useRef(null);
  const frameCanvasRef = useRef(null);
  const autoCaptureRef = useRef(autoCaptureEnabled);
  const latestQualityRef = useRef(null);
  const liveFrameRef = useRef(liveFrame);
  const targetAnchorsRef = useRef(null);
  const smoothAnchorsRef = useRef(null);
  const rafRef = useRef(null);
  const isAnalyzingRef = useRef(false);

  useEffect(() => {
    autoCaptureRef.current = autoCaptureEnabled;
  }, [autoCaptureEnabled]);

  useEffect(() => {
    liveFrameRef.current = liveFrame;
  }, [liveFrame]);

  // Helper to cancel hold-still auto capture
  const cancelAutoCaptureHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setIsHoldingSteady(false);
  }, []);

  // Stop smooth RAF live-overlay loop
  const stopLiveOverlayLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    targetAnchorsRef.current = null;
    smoothAnchorsRef.current = null;
    if (liveCanvasRef.current) {
      const ctx = liveCanvasRef.current.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, liveCanvasRef.current.width, liveCanvasRef.current.height);
    }
  }, []);

  // Start smooth 60fps interpolated live overlay loop
  const startLiveOverlayLoop = useCallback(() => {
    stopLiveOverlayLoop();
    const tick = () => {
      if (!streamRef.current) return;
      const target = targetAnchorsRef.current;
      const activeFrame = liveFrameRef.current;

      if (target && activeFrame?.overlay_url) {
        smoothAnchorsRef.current = lerpAnchors(smoothAnchorsRef.current, target, 0.24);
        drawLiveFrameSync(
          liveCanvasRef.current,
          smoothAnchorsRef.current,
          activeFrame.overlay_url,
          activeFrame.name,
          DEFAULT_ADJUSTMENTS
        );
      } else if (liveCanvasRef.current) {
        smoothAnchorsRef.current = null;
        const ctx = liveCanvasRef.current.getContext("2d");
        if (ctx) ctx.clearRect(0, 0, liveCanvasRef.current.width, liveCanvasRef.current.height);
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [stopLiveOverlayLoop]);

  const stopCamera = useCallback(() => {
    cancelAutoCaptureHold();
    stopLiveOverlayLoop();

    if (pollTimerRef.current !== null) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraActive(false);
  }, [cancelAutoCaptureHold, stopLiveOverlayLoop]);

  // Cleanup on unmount
  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  // Analyze captured clean photo with E17 SVM backend
  const analyzePhoto = useCallback(
    async (photoDataUrl) => {
      if (!photoDataUrl || isAnalyzingRef.current) return;
      isAnalyzingRef.current = true;
      setIsAnalyzing(true);
      setErrorBanner("");
      setCameraMessage("Sedang menganalisis proporsi wajahmu...");
      setStatusState({
        type: "warning",
        message: "Sedang mengenali bentuk wajahmu...",
      });

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: photoDataUrl }),
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
          if (data.quality) setQualityData(data.quality);
          throw new Error(data.message || "Analisis wajah gagal.");
        }

        applyAnalysisResult(photoDataUrl, data);
        setAnalysisDone(true);
        setCameraBadge("Analisis Selesai");
        setStatusState({
          type: "good",
          message: `Bentuk wajah terdeteksi: ${data.face_shape}`,
        });
        setCameraMessage(
          "Analisis selesai! Coba model kacamata rekomendasi langsung di bawah."
        );

        setTimeout(() => {
          resultSectionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 120);
      } catch (err) {
        const msg = err.message || "Terjadi kesalahan saat menganalisis wajah.";
        setErrorBanner(msg);
        setCameraMessage(msg);
        setStatusState({ type: "bad", message: msg });
      } finally {
        isAnalyzingRef.current = false;
        setIsAnalyzing(false);
      }
    },
    [applyAnalysisResult]
  );

  // Capture CLEAN raw video frame (NEVER includes liveTryOnCanvas!)
  const capturePhoto = useCallback(
    ({ autoAnalyze = false } = {}) => {
      const video = videoRef.current;
      if (!streamRef.current || !video || !video.videoWidth || !latestQualityRef.current?.ready) {
        return;
      }

      const capCanvas = document.createElement("canvas");
      capCanvas.width = video.videoWidth;
      capCanvas.height = video.videoHeight;
      const ctx = capCanvas.getContext("2d");
      ctx.drawImage(video, 0, 0, capCanvas.width, capCanvas.height);

      const cleanDataUrl = capCanvas.toDataURL("image/jpeg", 0.95);

      // Shutter flash effect
      setFlashActive(true);
      setTimeout(() => setFlashActive(false), 450);

      setLocalPhoto(cleanDataUrl);
      setAnalysisDone(false);
      setErrorBanner("");
      stopCamera();

      setCameraBadge(autoAnalyze ? "Auto Capture" : "Foto Diambil");

      if (autoAnalyze) {
        setCameraMessage("Foto berhasil diambil otomatis! Memulai analisis & Try-On...");
        setStatusState({
          type: "good",
          message: "Foto diambil otomatis. Memproses analisis...",
        });
        analyzePhoto(cleanDataUrl);
      } else {
        setCameraMessage("Foto berhasil diambil. Klik Lanjutkan Analisis untuk hasil & Try-On.");
        setStatusState({
          type: "good",
          message: "Foto siap dianalisis.",
        });
      }
    },
    [stopCamera, analyzePhoto]
  );

  // Start hold-still timer when face quality becomes ready
  const startAutoCaptureHold = useCallback(() => {
    if (
      !autoCaptureRef.current ||
      !streamRef.current ||
      isAnalyzingRef.current ||
      holdTimerRef.current !== null
    ) {
      return;
    }

    setIsHoldingSteady(true);
    setCameraMessage("Posisi sudah pas! Tahan, jangan bergerak...");

    holdTimerRef.current = setTimeout(() => {
      holdTimerRef.current = null;
      if (!streamRef.current || !autoCaptureRef.current || !latestQualityRef.current?.ready) {
        setIsHoldingSteady(false);
        return;
      }
      setIsHoldingSteady(false);
      capturePhoto({ autoAnalyze: true });
    }, AUTO_CAPTURE_HOLD_MS);
  }, [capturePhoto]);

  // Poll /api/quality on clean raw frame
  const checkFrameQuality = useCallback(async () => {
    const video = videoRef.current;
    if (!streamRef.current || checkingRef.current || !video || video.readyState < 2 || !video.videoWidth) {
      return;
    }

    checkingRef.current = true;
    try {
      if (!frameCanvasRef.current) {
        frameCanvasRef.current = document.createElement("canvas");
      }
      const fc = frameCanvasRef.current;
      fc.width = video.videoWidth;
      fc.height = video.videoHeight;
      const fctx = fc.getContext("2d");
      fctx.drawImage(video, 0, 0, fc.width, fc.height);

      const imageData = fc.toDataURL("image/jpeg", 0.65);

      const res = await fetch("/api/quality", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageData }),
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Pemeriksaan kualitas gagal.");
      }
      if (!streamRef.current) return;

      latestQualityRef.current = result;
      setQualityData(result);

      if (!result.face_detected) {
        targetAnchorsRef.current = null;
        cancelAutoCaptureHold();
        setStatusState({
          type: "bad",
          message: "Wajah belum terdeteksi. Posisikan wajah di depan kamera.",
        });
        setCameraMessage("Posisikan wajahmu di dalam bingkai oval.");
        return;
      }

      targetAnchorsRef.current = result.eyewear_anchors || null;

      if (result.ready) {
        if (autoCaptureRef.current) {
          setStatusState({
            type: "good",
            message: "Posisi wajah siap! Tahan, jangan bergerak...",
          });
          startAutoCaptureHold();
        } else {
          cancelAutoCaptureHold();
          setStatusState({
            type: "good",
            message: "Posisi wajah sudah bagus. Silakan tekan Ambil Foto.",
          });
          setCameraMessage("Kondisi wajah sudah sesuai. Tekan Ambil Foto.");
        }
      } else {
        cancelAutoCaptureHold();
        const problem = result.checks?.find((c) => c.blocking && c.state !== "good");
        setStatusState({
          type: "warning",
          message: problem ? problem.message : "Perbaiki posisi wajah terlebih dahulu.",
        });
        setCameraMessage("Tunggu sampai seluruh indikator kualitas berwarna hijau.");
      }
    } catch (err) {
      console.error("Quality check error:", err);
      targetAnchorsRef.current = null;
      cancelAutoCaptureHold();
      setStatusState({
        type: "bad",
        message: "Gagal memeriksa wajah. Pastikan koneksi stabil lalu coba lagi.",
      });
    } finally {
      checkingRef.current = false;
    }
  }, [cancelAutoCaptureHold, startAutoCaptureHold]);

  const startCamera = useCallback(async () => {
    setErrorBanner("");
    setLocalPhoto(null);
    setQualityData(null);
    latestQualityRef.current = null;
    cancelAutoCaptureHold();

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("BROWSER_UNSUPPORTED");
      }

      setCameraBadge("Mengaktifkan...");
      setStatusState({ type: "warning", message: "Sedang mengaktifkan kamera..." });

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "user" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setCameraActive(true);
      setCameraBadge("Kamera Aktif");
      setCameraMessage(
        autoCaptureRef.current
          ? "Memeriksa posisi wajah. Foto akan diambil otomatis saat posisimu stabil."
          : "Memeriksa posisi wajah..."
      );

      startLiveOverlayLoop();
      checkFrameQuality();
      pollTimerRef.current = setInterval(checkFrameQuality, QUALITY_POLL_MS);
    } catch (err) {
      console.error("Camera Error:", err);
      setCameraBadge("Kamera Tidak Aktif");
      let msg = "Kamera tidak dapat diaktifkan.";
      if (err.name === "NotAllowedError") {
        msg = "Izinkan akses kamera melalui pengaturan browser.";
      } else if (err.name === "NotFoundError") {
        msg = "Kamera tidak ditemukan pada perangkat ini.";
      } else if (err.message === "BROWSER_UNSUPPORTED") {
        msg = "Browser tidak mendukung akses kamera.";
      }
      setCameraMessage(msg);
      setStatusState({ type: "bad", message: msg });
    }
  }, [cancelAutoCaptureHold, checkFrameQuality, startLiveOverlayLoop]);

  const handleToggleAutoCapture = (checked) => {
    setAutoCaptureEnabled(checked);
    autoCaptureRef.current = checked;
    if (!checked) {
      cancelAutoCaptureHold();
      if (cameraActive && latestQualityRef.current?.ready) {
        setCameraMessage("Auto Capture dimatikan. Silakan tekan Ambil Foto secara manual.");
      }
    } else if (cameraActive && latestQualityRef.current?.ready) {
      startAutoCaptureHold();
    }
  };

  const handleDownloadRawPhoto = () => {
    if (!localPhoto) return;
    const link = document.createElement("a");
    link.href = localPhoto;
    link.download = "faceshape_validation.jpg";
    link.click();
  };

  const isFaceReady = Boolean(cameraActive && qualityData?.ready);

  const statusDotColor =
    statusState.type === "good"
      ? "bg-emerald-600"
      : statusState.type === "bad"
      ? "bg-rose-500"
      : "bg-amber-500";

  return (
    <div className="max-w-7xl mx-auto w-full px-5 sm:px-8 py-10 lg:py-14 space-y-10">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#BD8755]">
          Analisis Bentuk Wajah
        </p>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1C1917]">
          Kenali Bentuk{" "}
          <span className="font-serif italic text-[#BD8755] font-bold">
            Wajahmu
          </span>
        </h1>
        <p className="text-sm sm:text-base text-[#68625C] leading-relaxed">
          Posisikan wajah di dalam bingkai untuk foto otomatis, mengenali bentuk
          wajahmu, dan{" "}
          <span className="font-semibold text-[#1C1917]">Virtual Try-On</span>{" "}
          kacamata secara instan.
        </p>
      </div>

      {/* Main Camera & Guidance Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Camera Stage Card */}
        <section className="lg:col-span-7 xl:col-span-8 bg-white rounded-3xl border border-[#EAE2D6] p-5 sm:p-6 shadow-xs space-y-4">
          {/* Card Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#F8F3EC] text-[#BD8755] flex items-center justify-center">
                <Camera className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-[#1C1917]">
                  Kamera Deteksi
                </h2>
                <p className="text-[11px] text-[#8C837A]">
                  Panduan Posisi & Pratinjau Kacamata
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <label
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF3EA] border border-[#E7D7C2] text-xs font-bold text-[#7C5A38] cursor-pointer select-none"
                title="Otomatis ambil foto, kenali bentuk wajah, dan buka Try-On saat posisi wajah siap"
              >
                <input
                  type="checkbox"
                  checked={autoCaptureEnabled}
                  onChange={(e) => handleToggleAutoCapture(e.target.checked)}
                  className="accent-[#BD8755] w-3.5 h-3.5 cursor-pointer"
                />
                <span>Auto Capture</span>
              </label>

              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                  cameraActive
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-[#F3EFEA] text-[#78716C]"
                }`}
              >
                {cameraBadge}
              </span>
            </div>
          </div>

          {/* Camera Viewport — cleanly switches between Live Video, Captured Photo, and Placeholder */}
          <div className="relative w-full aspect-[4/3] rounded-2xl bg-[#1C1917] overflow-hidden flex items-center justify-center">
            {/* Video element (mirrored visually) */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover -scale-x-100 ${
                cameraActive && !localPhoto ? "block" : "hidden"
              }`}
            />

            {/* Live Try-On Canvas (mirrored 1:1 with video; NEVER sent to backend) */}
            <canvas
              ref={liveCanvasRef}
              className={`pointer-events-none absolute inset-0 w-full h-full object-cover -scale-x-100 z-10 ${
                cameraActive && !localPhoto ? "block" : "hidden"
              }`}
            />

            {/* Face Guide Oval & Hold-Still Pill (ONLY when camera active) */}
            {cameraActive && !localPhoto && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                <div
                  className={`w-[44%] h-[72%] rounded-[48%_48%_45%_45%] transition-all duration-300 ${
                    isFaceReady
                      ? "border-[3px] border-emerald-500 shadow-[0_0_0_999px_rgba(0,0,0,0.16),0_0_28px_rgba(16,185,129,0.45)]"
                      : "border-2 border-dashed border-white/80 shadow-[0_0_0_999px_rgba(0,0,0,0.12)]"
                  }`}
                />

                {isHoldingSteady && (
                  <div className="absolute bottom-5 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-full bg-[#1C1917]/85 backdrop-blur-md text-white flex items-center gap-2.5 shadow-lg border border-white/10">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                    </span>
                    <span className="text-xs sm:text-sm font-bold tracking-wide">
                      Tahan, jangan bergerak...
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Captured Photo Preview (CLEAN — NO placeholder overlay bug!) */}
            {localPhoto && !cameraActive && (
              <img
                src={localPhoto}
                alt="Foto wajah hasil pengambilan"
                className="w-full h-full object-cover block"
              />
            )}

            {/* Analyzing Overlay */}
            {isAnalyzing && (
              <div className="absolute inset-0 z-30 bg-[#1C1917]/70 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
                <Loader2 className="w-9 h-9 animate-spin text-[#E6C7A3]" />
                <p className="text-sm font-bold">Menganalisis Bentuk Wajah...</p>
                <p className="text-xs text-[#D6D3D1]">
                  Memetakan proporsi wajah & menyiapkan rekomendasi frame terbaikmu
                </p>
              </div>
            )}

            {/* Camera Placeholder (ONLY when idle & no photo captured) */}
            {!cameraActive && !localPhoto && (
              <div className="flex flex-col items-center justify-center text-center px-6 gap-2.5 text-white">
                <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mb-1">
                  <Camera className="w-7 h-7 text-[#E6C7A3]" />
                </div>
                <p className="text-base font-bold">Kamera belum diaktifkan</p>
                <span className="text-xs text-[#A8A29E] max-w-xs">
                  Tekan <strong>Mulai Kamera</strong> di bawah untuk memulai
                  deteksi wajah dan Live Try-On
                </span>
              </div>
            )}

            {/* Shutter Flash */}
            {flashActive && (
              <div className="pointer-events-none absolute inset-0 z-40 bg-white animate-shutter-flash" />
            )}
          </div>

          {/* Live Try-On Strip (visible while camera is active) */}
          {cameraActive && !localPhoto && allFrames.length > 0 && (
            <div className="rounded-2xl bg-[#FAF8F4] border border-[#ECE4D8] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1C1917] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#BD8755]" />
                  Live Try-On Kacamata
                </span>
                <span className="text-[11px] text-[#8C7E70]">
                  Hanya pratinjau visual — tidak memengaruhi hasil analisis wajah
                </span>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => setLiveFrame({ name: "", overlay_url: "" })}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    liveFrame.name === ""
                      ? "bg-[#1C1917] text-white border-[#1C1917]"
                      : "bg-white text-[#57534E] border-[#E4D9CB] hover:border-[#BD8755]"
                  }`}
                >
                  Tanpa Kacamata
                </button>

                {allFrames.map((frame) => {
                  const active = liveFrame.name === frame.name;
                  return (
                    <button
                      key={frame.name}
                      type="button"
                      onClick={() =>
                        setLiveFrame({
                          name: frame.name,
                          overlay_url: frame.overlay_url,
                        })
                      }
                      className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                        active
                          ? "bg-[#1C1917] text-white border-[#1C1917]"
                          : "bg-white text-[#57534E] border-[#E4D9CB] hover:border-[#BD8755]"
                      }`}
                    >
                      {frame.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorBanner && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorBanner}</span>
            </div>
          )}

          {/* Camera Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {!localPhoto ? (
              <>
                <button
                  type="button"
                  onClick={cameraActive ? stopCamera : startCamera}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1C1917] text-white text-xs sm:text-sm font-bold hover:bg-[#BD8755] transition-colors cursor-pointer"
                >
                  {cameraActive ? (
                    <>
                      <CameraOff className="w-4 h-4" />
                      <span>Matikan Kamera</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-4 h-4" />
                      <span>Mulai Kamera</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={!isFaceReady}
                  onClick={() => {
                    cancelAutoCaptureHold();
                    capturePhoto({ autoAnalyze: false });
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#BD8755] text-white text-xs sm:text-sm font-bold hover:bg-[#A67344] disabled:bg-[#D6D3D1] disabled:text-[#78716C] disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ScanFace className="w-4 h-4" />
                  <span>Ambil Foto Manual</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={startCamera}
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F0EBE4] text-[#7A5E42] text-xs sm:text-sm font-bold hover:bg-[#E4D7C6] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Ulangi Foto</span>
                </button>

                <button
                  type="button"
                  onClick={() => analyzePhoto(localPhoto)}
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1C1917] text-white text-xs sm:text-sm font-bold hover:bg-[#BD8755] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isAnalyzing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>{analysisDone ? "Analisis Ulang" : "Lanjutkan Analisis"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadRawPhoto}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white border border-[#E5DBD0] text-[#57534E] text-xs sm:text-sm font-semibold hover:border-[#BD8755] hover:text-[#1C1917] transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Simpan Foto Asli</span>
                </button>
              </>
            )}
          </div>

          <p className="text-xs text-[#78716C]">{cameraMessage}</p>
        </section>

        {/* Right: Guidance & Real-Time Quality Checklist */}
        <aside className="lg:col-span-5 xl:col-span-4 bg-white rounded-3xl border border-[#EAE2D6] p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg font-bold text-[#1C1917]">Panduan Deteksi</h2>
            <p className="text-xs text-[#78716C] mt-1 leading-relaxed">
              Ikuti panduan singkat berikut agar foto otomatis dan hasil
              analisis bentuk wajahmu lebih akurat.
            </p>
          </div>

          {/* Live Status Box */}
          <div className="rounded-2xl bg-[#FAF8F4] border border-[#ECE4D8] p-4 flex items-start gap-3">
            <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${statusDotColor}`} />
            <div>
              <p className="text-xs font-bold text-[#1C1917]">Status Deteksi</p>
              <p className="text-xs text-[#68625C] mt-0.5 leading-relaxed">
                {statusState.message}
              </p>
            </div>
          </div>

          {/* Real-time Quality Checks */}
          {qualityData?.checks?.length > 0 ? (
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#8C7B6B]">
                Indikator Kualitas Real-Time
              </p>
              {qualityData.checks.map((check, i) => {
                const styleMap = {
                  good: "bg-emerald-50/80 border-emerald-200/70 text-emerald-900",
                  warning: "bg-amber-50/80 border-amber-200/70 text-amber-900",
                  bad: "bg-rose-50/80 border-rose-200/70 text-rose-900",
                };
                const dotMap = {
                  good: "bg-emerald-500",
                  warning: "bg-amber-500",
                  bad: "bg-rose-500",
                };
                return (
                  <div
                    key={`${check.label}-${i}`}
                    className={`rounded-xl border px-3.5 py-2.5 flex items-start gap-2.5 ${
                      styleMap[check.state] || styleMap.warning
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                        dotMap[check.state] || dotMap.warning
                      }`}
                    />
                    <div>
                      <p className="text-xs font-bold">{check.label}</p>
                      <p className="text-[11px] opacity-85 leading-snug mt-0.5">
                        {check.message}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3.5 pt-1">
              {GUIDANCE_ITEMS.map((item) => (
                <div key={item.num} className="flex items-start gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#F7F0E7] text-[#BD8755] text-[11px] font-extrabold flex items-center justify-center shrink-0">
                    {item.num}
                  </span>
                  <div>
                    <h3 className="text-xs font-bold text-[#1C1917]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#78716C] leading-relaxed mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quick Tips Footer */}
          <div className="pt-3 border-t border-[#F0E9DF] flex items-center gap-2 text-[11px] text-[#8C837A]">
            <Sun className="w-4 h-4 text-[#BD8755] shrink-0" />
            <span>Lepas kacamata asli saat scan untuk hasil analisis optimal.</span>
          </div>
        </aside>
      </div>

      {/* Classification Result + Post-Capture Virtual Try-On Studio */}
      {analysisDone && detectedShape && (
        <section
          ref={resultSectionRef}
          className="bg-white rounded-3xl border border-[#EAE2D6] p-6 sm:p-9 shadow-sm"
        >
          <div className="text-center max-w-xl mx-auto mb-8 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#BD8755]">
              Profil Bentuk Wajahmu
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1C1917]">
              Hasil Analisis{" "}
              <span className="text-[#BD8755]">Bentuk Wajah</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#78716C]">
              Berdasarkan pemetaan proporsi dahi, tulang pipi, rahang, dan dagu
              pada fotomu.
            </p>
          </div>

          <div className="grid md:grid-cols-12 gap-6 items-stretch">
            {/* Detected Face Shape Highlight */}
            <div className="md:col-span-5 rounded-2xl bg-gradient-to-br from-[#FBF6EE] to-[#F3E7D6] border border-[#E7D5BE] p-7 flex flex-col items-center justify-center text-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#8E5F33]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Bentuk Wajah Anda
              </span>
              <h3 className="font-serif italic text-5xl font-bold text-[#BD8755] my-4">
                {detectedShape}
              </h3>
              <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed max-w-xs">
                {shapeDescription ||
                  "Berikut hasil analisis bentuk wajah untuk membantumu memilih frame terbaik."}
              </p>
            </div>

            {/* 5-Class Similarity Bars */}
            <div className="md:col-span-7 rounded-2xl border border-[#ECE4D8] p-6 flex flex-col justify-center">
              <div className="mb-4">
                <h3 className="text-base font-bold text-[#1C1917]">
                  Tingkat Kecocokan Bentuk Wajah
                </h3>
                <p className="text-[11px] text-[#8C837A] mt-0.5">
                  Perbandingan kemiripan proporsi wajahmu terhadap kelima
                  kategori bentuk wajah.
                </p>
              </div>

              <div className="space-y-3.5">
                {scores.map((item) => {
                  const isTop = item.label === detectedShape;
                  const pct = Math.min(100, Math.max(0, Number(item.score) || 0));
                  return (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={`font-bold ${
                            isTop ? "text-[#1C1917]" : "text-[#68625C]"
                          }`}
                        >
                          {item.label}
                        </span>
                        <span
                          className={`font-bold ${
                            isTop ? "text-[#BD8755]" : "text-[#8C837A]"
                          }`}
                        >
                          {pct.toFixed(2)}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#F2EDE6] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            isTop ? "bg-[#BD8755]" : "bg-[#D2C6B8]"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Post-Capture Virtual Try-On Studio */}
          <TryOnStudio
            photo={savedPhoto || localPhoto}
            anchors={savedAnchors}
            allFrames={allFrames}
            selectedFrameName={selectedFrameName}
            onSelectFrame={updateSelectedFrame}
            adjustments={adjustments}
            onChangeAdjustments={updateAdjustments}
            onResetAdjustments={resetAdjustments}
          />

          {/* Bottom Actions */}
          <div className="mt-9 pt-6 border-t border-[#F0E9DF] flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F0EBE4] text-[#7A5E42] text-sm font-bold hover:bg-[#E4D7C6] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Deteksi Ulang</span>
            </button>

            <Link
              to="/rekomendasi"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#1C1917] text-white text-sm font-bold hover:bg-[#BD8755] transition-colors shadow-sm"
            >
              <span>Lihat Halaman Rekomendasi Lengkap</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
