import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  DEFAULT_ADJUSTMENTS,
  loadTryOnState,
  preloadOverlays,
  saveTryOnState,
} from "../lib/tryonEngine";

const FaceShapeContext = createContext(null);

export function FaceShapeProvider({ children }) {
  const [allFrames, setAllFrames] = useState([]);
  const [shapesCatalog, setShapesCatalog] = useState({});
  const [catalogLoaded, setCatalogLoaded] = useState(false);

  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [eyewearAnchors, setEyewearAnchors] = useState(null);
  const [detectedShape, setDetectedShape] = useState(null);
  const [shapeDescription, setShapeDescription] = useState("");
  const [scores, setScores] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [selectedFrameName, setSelectedFrameName] = useState("");
  const [adjustments, setAdjustments] = useState({ ...DEFAULT_ADJUSTMENTS });

  // Hydrate catalog + session + sessionStorage on initial mount
  useEffect(() => {
    let active = true;

    async function hydrate() {
      const saved = loadTryOnState();
      if (saved && active) {
        if (saved.photo) setCapturedPhoto(saved.photo);
        if (saved.anchors) setEyewearAnchors(saved.anchors);
        if (saved.shape) setDetectedShape(saved.shape);
        if (saved.shapeDescription) setShapeDescription(saved.shapeDescription);
        if (Array.isArray(saved.scores)) setScores(saved.scores);
        if (Array.isArray(saved.recommendations)) setRecommendations(saved.recommendations);
        if (typeof saved.selectedFrame === "string") setSelectedFrameName(saved.selectedFrame);
        if (saved.adjustments) setAdjustments(saved.adjustments);
      }

      try {
        const [framesRes, sessionRes] = await Promise.all([
          fetch("/api/frames").then((r) => r.json()),
          fetch("/api/session").then((r) => r.json()),
        ]);

        if (!active) return;

        if (framesRes?.success) {
          setAllFrames(framesRes.all_frames || []);
          setShapesCatalog(framesRes.shapes || {});
          preloadOverlays(framesRes.all_frames || []);
        }

        if (sessionRes?.success && sessionRes.face_shape) {
          setDetectedShape((prev) => prev || sessionRes.face_shape);
          setShapeDescription((prev) => prev || sessionRes.description || "");
          setRecommendations((prev) =>
            prev.length > 0 ? prev : sessionRes.recommendations || []
          );
          if (sessionRes.all_frames?.length) {
            setAllFrames(sessionRes.all_frames);
          }
        }
      } catch (err) {
        console.warn("Gagal memuat katalog awal dari Flask:", err);
      } finally {
        if (active) setCatalogLoaded(true);
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback(
    (overrides = {}) => {
      const nextPhoto = overrides.photo !== undefined ? overrides.photo : capturedPhoto;
      const nextAnchors = overrides.anchors !== undefined ? overrides.anchors : eyewearAnchors;
      const nextShape = overrides.shape !== undefined ? overrides.shape : detectedShape;
      const nextDesc =
        overrides.shapeDescription !== undefined ? overrides.shapeDescription : shapeDescription;
      const nextScores = overrides.scores !== undefined ? overrides.scores : scores;
      const nextRecs =
        overrides.recommendations !== undefined ? overrides.recommendations : recommendations;
      const nextFrame =
        overrides.selectedFrame !== undefined ? overrides.selectedFrame : selectedFrameName;
      const nextAdj = overrides.adjustments !== undefined ? overrides.adjustments : adjustments;

      if (nextPhoto && nextAnchors) {
        saveTryOnState({
          photo: nextPhoto,
          anchors: nextAnchors,
          shape: nextShape,
          shapeDescription: nextDesc,
          scores: nextScores,
          recommendations: nextRecs,
          selectedFrame: nextFrame,
          adjustments: nextAdj,
        });
      }
    },
    [
      capturedPhoto,
      eyewearAnchors,
      detectedShape,
      shapeDescription,
      scores,
      recommendations,
      selectedFrameName,
      adjustments,
    ]
  );

  const applyAnalysisResult = useCallback((photo, result) => {
    const firstRecName = result.recommendations?.[0]?.name || "";
    const freshAdj = { ...DEFAULT_ADJUSTMENTS };

    setCapturedPhoto(photo);
    setEyewearAnchors(result.eyewear_anchors || null);
    setDetectedShape(result.face_shape || null);
    setShapeDescription(result.shape_description || "");
    setScores(result.scores || []);
    setRecommendations(result.recommendations || []);
    if (Array.isArray(result.all_frames) && result.all_frames.length > 0) {
      setAllFrames(result.all_frames);
      preloadOverlays(result.all_frames);
    }
    setSelectedFrameName(firstRecName);
    setAdjustments(freshAdj);

    saveTryOnState({
      photo,
      anchors: result.eyewear_anchors || null,
      shape: result.face_shape || null,
      shapeDescription: result.shape_description || "",
      scores: result.scores || [],
      recommendations: result.recommendations || [],
      selectedFrame: firstRecName,
      adjustments: freshAdj,
    });
  }, []);

  const updateSelectedFrame = useCallback(
    (frameName) => {
      setSelectedFrameName(frameName);
      persist({ selectedFrame: frameName });
    },
    [persist]
  );

  const updateAdjustments = useCallback(
    (nextAdj) => {
      setAdjustments(nextAdj);
      persist({ adjustments: nextAdj });
    },
    [persist]
  );

  const resetAdjustments = useCallback(() => {
    const fresh = { ...DEFAULT_ADJUSTMENTS };
    setAdjustments(fresh);
    persist({ adjustments: fresh });
  }, [persist]);

  const getFrameByName = useCallback(
    (name) => allFrames.find((f) => f.name === name) || null,
    [allFrames]
  );

  return (
    <FaceShapeContext.Provider
      value={{
        allFrames,
        shapesCatalog,
        catalogLoaded,
        capturedPhoto,
        eyewearAnchors,
        detectedShape,
        shapeDescription,
        scores,
        recommendations,
        selectedFrameName,
        adjustments,
        applyAnalysisResult,
        updateSelectedFrame,
        updateAdjustments,
        resetAdjustments,
        getFrameByName,
      }}
    >
      {children}
    </FaceShapeContext.Provider>
  );
}

export function useFaceShape() {
  const ctx = useContext(FaceShapeContext);
  if (!ctx) throw new Error("useFaceShape must be used within FaceShapeProvider");
  return ctx;
}
