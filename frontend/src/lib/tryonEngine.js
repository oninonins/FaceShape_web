// Reusable Landmark-Based Virtual Eyewear Try-On Engine (ES Module)
// Supports smooth 60fps lerp interpolation for live preview + crisp composite rendering

export const STORAGE_KEY = "faceshape_tryon_state_v2";

export const DEFAULT_ADJUSTMENTS = Object.freeze({
  scale: 1.0,
  offsetY: 0,
});

const FRAME_PRESETS = {
  Aviator: { baseScale: 1.08, yBias: 0.08 },
  "Round Frame": { baseScale: 1.03, yBias: 0.03 },
  "Oval Frame": { baseScale: 1.04, yBias: 0.02 },
  Oversized: { baseScale: 1.15, yBias: 0.04 },
  Wayfarer: { baseScale: 1.08, yBias: 0.03 },
  "Square Frame": { baseScale: 1.08, yBias: 0.03 },
  "Cat Eye": { baseScale: 1.08, yBias: 0.01 },
  Rectangle: { baseScale: 1.06, yBias: 0.02 },
  Geometric: { baseScale: 1.06, yBias: 0.03 },
};

const DEFAULT_PRESET = { baseScale: 1.07, yBias: 0.03 };
const imageCache = new Map();

export function loadImage(src) {
  if (!src) return Promise.resolve(null);

  if (imageCache.has(src)) {
    const cached = imageCache.get(src);
    if (cached.complete && cached.naturalWidth > 0) {
      return Promise.resolve(cached);
    }
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Gagal memuat gambar: ${src}`));
    img.src = src;
  });
}

export function getCachedImage(src) {
  if (!src) return null;
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }
  loadImage(src).catch(() => {});
  return null;
}

export function preloadOverlays(frames) {
  if (!Array.isArray(frames)) return;
  frames.forEach((frame) => {
    if (frame?.overlay_url) loadImage(frame.overlay_url).catch(() => {});
    if (frame?.image_url) loadImage(frame.image_url).catch(() => {});
  });
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpPoint(p1, p2, t) {
  return {
    x: lerp(p1.x, p2.x, t),
    y: lerp(p1.y, p2.y, t),
  };
}

/** Smoothly interpolate between two eyewear anchor snapshots for fluid live rendering */
export function lerpAnchors(current, target, alpha = 0.28) {
  if (!target) return null;
  if (!current || current.image_width !== target.image_width || current.image_height !== target.image_height) {
    return structuredClone ? structuredClone(target) : JSON.parse(JSON.stringify(target));
  }

  return {
    left_eye: lerpPoint(current.left_eye, target.left_eye, alpha),
    right_eye: lerpPoint(current.right_eye, target.right_eye, alpha),
    left_eye_outer: lerpPoint(current.left_eye_outer, target.left_eye_outer, alpha),
    right_eye_outer: lerpPoint(current.right_eye_outer, target.right_eye_outer, alpha),
    nose_bridge: lerpPoint(current.nose_bridge, target.nose_bridge, alpha),
    left_temple: lerpPoint(current.left_temple, target.left_temple, alpha),
    right_temple: lerpPoint(current.right_temple, target.right_temple, alpha),
    inter_eye_px: lerp(current.inter_eye_px, target.inter_eye_px, alpha),
    face_width_px: lerp(current.face_width_px, target.face_width_px, alpha),
    roll_deg: lerp(current.roll_deg, target.roll_deg, alpha),
    image_width: target.image_width,
    image_height: target.image_height,
  };
}

export function normalizeAdjustments(adjustments) {
  const scale = Number(adjustments?.scale);
  const offsetY = Number(adjustments?.offsetY);
  return {
    scale: Number.isFinite(scale) ? Math.min(1.35, Math.max(0.75, scale)) : DEFAULT_ADJUSTMENTS.scale,
    offsetY: Number.isFinite(offsetY) ? Math.min(30, Math.max(-30, offsetY)) : DEFAULT_ADJUSTMENTS.offsetY,
  };
}

export function computePlacement(anchors, overlayImg, frameName, adjustments, targetWidthPx, targetHeightPx) {
  if (!anchors || !overlayImg || !overlayImg.naturalWidth) return null;

  const srcW = anchors.image_width || targetWidthPx;
  const srcH = anchors.image_height || targetHeightPx;
  const sx = targetWidthPx / srcW;
  const sy = targetHeightPx / srcH;

  const leftEyeX = anchors.left_eye.x * sx;
  const leftEyeY = anchors.left_eye.y * sy;
  const rightEyeX = anchors.right_eye.x * sx;
  const rightEyeY = anchors.right_eye.y * sy;
  const bridgeX = anchors.nose_bridge.x * sx;
  const bridgeY = anchors.nose_bridge.y * sy;
  const leftTempleX = anchors.left_temple.x * sx;
  const leftTempleY = anchors.left_temple.y * sy;
  const rightTempleX = anchors.right_temple.x * sx;
  const rightTempleY = anchors.right_temple.y * sy;

  const eyeMidX = (leftEyeX + rightEyeX) / 2.0;
  const eyeMidY = (leftEyeY + rightEyeY) / 2.0;
  const templeWidth = Math.hypot(rightTempleX - leftTempleX, rightTempleY - leftTempleY);

  if (!Number.isFinite(templeWidth) || templeWidth < 10) return null;

  const preset = FRAME_PRESETS[frameName] || DEFAULT_PRESET;
  const adj = normalizeAdjustments(adjustments);

  const frameWidth = templeWidth * preset.baseScale * adj.scale;
  const aspect = overlayImg.naturalHeight / overlayImg.naturalWidth;
  const frameHeight = frameWidth * aspect;

  const unitScale = templeWidth / 220.0;
  const centerX = 0.78 * eyeMidX + 0.22 * bridgeX;
  const centerY = 0.65 * eyeMidY + 0.35 * bridgeY + preset.yBias * frameHeight + adj.offsetY * unitScale;
  const rollRad = (Number(anchors.roll_deg || 0) * Math.PI) / 180.0;

  return { centerX, centerY, frameWidth, frameHeight, rollRad };
}

export function drawOverlayOnContext(ctx, canvasWidth, canvasHeight, anchors, overlayImg, frameName, adjustments) {
  const placement = computePlacement(anchors, overlayImg, frameName, adjustments, canvasWidth, canvasHeight);
  if (!placement) return false;

  ctx.save();
  ctx.translate(placement.centerX, placement.centerY);
  ctx.rotate(placement.rollRad);

  ctx.shadowColor = "rgba(0, 0, 0, 0.26)";
  ctx.shadowBlur = Math.max(4, placement.frameWidth * 0.025);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.max(2, placement.frameHeight * 0.035);

  ctx.drawImage(
    overlayImg,
    -placement.frameWidth / 2.0,
    -placement.frameHeight / 2.0,
    placement.frameWidth,
    placement.frameHeight
  );
  ctx.restore();
  return true;
}

export function drawLiveFrameSync(canvas, anchors, overlayUrl, frameName, adjustments = DEFAULT_ADJUSTMENTS) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  if (!anchors || !overlayUrl) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  const w = anchors.image_width || canvas.width;
  const h = anchors.image_height || canvas.height;
  if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) {
    canvas.width = w;
    canvas.height = h;
  }

  const overlayImg = getCachedImage(overlayUrl);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (overlayImg) {
    drawOverlayOnContext(ctx, canvas.width, canvas.height, anchors, overlayImg, frameName, adjustments);
  }
}

export async function renderComposite(canvas, photoSrc, anchors, overlayUrl, frameName, adjustments) {
  if (!canvas || !photoSrc) return false;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  const faceImg = await loadImage(photoSrc);
  if (!faceImg || !faceImg.naturalWidth) return false;

  canvas.width = faceImg.naturalWidth;
  canvas.height = faceImg.naturalHeight;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(faceImg, 0, 0, canvas.width, canvas.height);

  if (overlayUrl && anchors) {
    const overlayImg = await loadImage(overlayUrl);
    if (overlayImg) {
      drawOverlayOnContext(ctx, canvas.width, canvas.height, anchors, overlayImg, frameName, adjustments);
    }
  }
  return true;
}

export function saveTryOnState(state) {
  try {
    const payload = {
      photo: state.photo || null,
      anchors: state.anchors || null,
      shape: state.shape || null,
      shapeDescription: state.shapeDescription || null,
      scores: state.scores || [],
      recommendations: state.recommendations || [],
      selectedFrame: state.selectedFrame ?? "",
      adjustments: normalizeAdjustments(state.adjustments),
      savedAt: Date.now(),
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch (err) {
    console.warn("Gagal menyimpan state Try-On:", err);
    return false;
  }
}

export function loadTryOnState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearTryOnState() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // noop
  }
}

export function downloadCanvasImage(canvas, frameName) {
  if (!canvas || !canvas.width || !canvas.height) return;
  const slug = String(frameName || "tanpa-kacamata")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/jpeg", 0.95);
  link.download = `faceshape-tryon-${slug || "preview"}.jpg`;
  link.click();
}
