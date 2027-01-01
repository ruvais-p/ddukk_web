'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Check, Crop, RotateCcw, RotateCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export interface CropImageOptions {
  aspectRatio?: number;
  title?: string;
}

interface CropContextValue {
  cropImage: (file: File, options?: CropImageOptions) => Promise<File | null>;
}

const ImageCropContext = createContext<CropContextValue>({
  cropImage: async (file) => file,
});

export function useImageCrop() {
  return useContext(ImageCropContext);
}

interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';

interface DragState {
  handle: DragHandle;
  startX: number;
  startY: number;
  startRect: CropRect;
}

const ASPECT_PRESETS: Array<{ label: string; value: number | undefined }> = [
  { label: 'Free', value: undefined },
  { label: '1:1', value: 1 },
  { label: '4:3', value: 4 / 3 },
  { label: '3:2', value: 3 / 2 },
  { label: '16:9', value: 16 / 9 },
  { label: '21:9', value: 21 / 9 },
];

const MIN_NORM = 0.08;
const MAX_OUTPUT_DIMENSION = 1920;

function clamp(val: number, min: number, max: number) {
  return Math.min(Math.max(val, min), max);
}

function defaultCropForAspect(imgW: number, imgH: number, aspect: number | undefined): CropRect {
  if (!aspect || imgW <= 0 || imgH <= 0) {
    return { x: 0.05, y: 0.05, width: 0.9, height: 0.9 };
  }

  const imgRatio = imgW / imgH;
  let width = 0.9;
  let height = (width * imgRatio) / aspect;

  if (height > 0.9) {
    height = 0.9;
    width = (height * aspect) / imgRatio;
  }

  return {
    x: (1 - width) / 2,
    y: (1 - height) / 2,
    width,
    height,
  };
}

function rotatedDimensions(img: HTMLImageElement, rotation: number) {
  const rightAngle = ((rotation % 360) + 360) % 360;
  if (rightAngle === 90 || rightAngle === 270) {
    return { width: img.naturalHeight, height: img.naturalWidth };
  }
  return { width: img.naturalWidth, height: img.naturalHeight };
}

function drawRotated(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  rotation: number,
  targetW: number,
  targetH: number
) {
  const rightAngle = ((rotation % 360) + 360) % 360;
  ctx.save();
  ctx.translate(targetW / 2, targetH / 2);
  ctx.rotate((rightAngle * Math.PI) / 180);
  if (rightAngle === 90 || rightAngle === 270) {
    ctx.drawImage(img, -targetH / 2, -targetW / 2, targetH, targetW);
  } else {
    ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
  }
  ctx.restore();
}

export function ImageCropProvider({ children }: { children: React.ReactNode }) {
  const [activeRequest, setActiveRequest] = useState<{
    file: File;
    options: CropImageOptions;
    resolve: (result: File | null) => void;
  } | null>(null);

  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState(0);
  const [aspect, setAspect] = useState<number | undefined>(undefined);
  const [rect, setRect] = useState<CropRect>({ x: 0.05, y: 0.05, width: 0.9, height: 0.9 });
  const [exporting, setExporting] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);

  const cropImage = useCallback((file: File, options: CropImageOptions = {}) => {
    if (!file.type.startsWith('image/')) {
      return Promise.resolve(file);
    }

    return new Promise<File | null>((resolve) => {
      setRotation(0);
      setAspect(options.aspectRatio);
      setLoadedImage(null);
      setActiveRequest({ file, options, resolve });
    });
  }, []);

  // Load selected image file into an HTMLImageElement
  useEffect(() => {
    if (!activeRequest) return;
    let cancelled = false;
    const objectUrl = URL.createObjectURL(activeRequest.file);
    const img = new window.Image();

    img.onload = () => {
      if (cancelled) return;
      setLoadedImage(img);
      setRect(defaultCropForAspect(img.naturalWidth, img.naturalHeight, activeRequest.options.aspectRatio));
    };

    img.onerror = () => {
      if (cancelled) return;
      activeRequest.resolve(activeRequest.file);
      setActiveRequest(null);
    };

    img.src = objectUrl;

    return () => {
      cancelled = true;
      URL.revokeObjectURL(objectUrl);
    };
  }, [activeRequest]);

  // Draw rotated image into preview canvas whenever image or rotation changes
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !loadedImage) return;

    const { width: srcW, height: srcH } = rotatedDimensions(loadedImage, rotation);
    const maxPreview = 900;
    const scale = Math.min(1, maxPreview / Math.max(srcW, srcH));
    const drawW = Math.max(1, Math.round(srcW * scale));
    const drawH = Math.max(1, Math.round(srcH * scale));

    canvas.width = drawW;
    canvas.height = drawH;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, drawW, drawH);
    drawRotated(ctx, loadedImage, rotation, drawW, drawH);
  }, [loadedImage, rotation]);

  const currentDimensions = loadedImage
    ? rotatedDimensions(loadedImage, rotation)
    : { width: 1, height: 1 };

  const handleAspectSelect = (nextAspect: number | undefined) => {
    setAspect(nextAspect);
    if (loadedImage) {
      const dims = rotatedDimensions(loadedImage, rotation);
      setRect(defaultCropForAspect(dims.width, dims.height, nextAspect));
    }
  };

  const handleRotate = (delta: number) => {
    const nextRotation = ((rotation + delta) % 360 + 360) % 360;
    setRotation(nextRotation);
    if (loadedImage) {
      const dims = rotatedDimensions(loadedImage, nextRotation);
      setRect(defaultCropForAspect(dims.width, dims.height, aspect));
    }
  };

  const startDrag = (handle: DragHandle, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startRect: { ...rect },
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    const stage = stageRef.current;
    if (!drag || !stage || !loadedImage) return;

    const bounds = stage.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return;

    const dx = (e.clientX - drag.startX) / bounds.width;
    const dy = (e.clientY - drag.startY) / bounds.height;
    const s = drag.startRect;
    const dims = rotatedDimensions(loadedImage, rotation);
    const imgRatio = dims.width / dims.height;

    if (drag.handle === 'move') {
      const nextX = clamp(s.x + dx, 0, 1 - s.width);
      const nextY = clamp(s.y + dy, 0, 1 - s.height);
      setRect({ ...s, x: nextX, y: nextY });
      return;
    }

    let left = s.x;
    let top = s.y;
    let right = s.x + s.width;
    let bottom = s.y + s.height;

    if (drag.handle.includes('w')) {
      left = clamp(s.x + dx, 0, right - MIN_NORM);
    }
    if (drag.handle.includes('e')) {
      right = clamp(s.x + s.width + dx, left + MIN_NORM, 1);
    }
    if (drag.handle.includes('n')) {
      top = clamp(s.y + dy, 0, bottom - MIN_NORM);
    }
    if (drag.handle.includes('s')) {
      bottom = clamp(s.y + s.height + dy, top + MIN_NORM, 1);
    }

    let width = right - left;
    let height = bottom - top;

    if (aspect) {
      const heightFromWidth = (width * imgRatio) / aspect;
      const widthFromHeight = (height * aspect) / imgRatio;

      if (drag.handle === 'n' || drag.handle === 's') {
        width = clamp(widthFromHeight, MIN_NORM, 1 - left);
        height = (width * imgRatio) / aspect;
        if (drag.handle === 'n') top = bottom - height;
      } else {
        height = heightFromWidth;
        if (drag.handle.includes('n')) {
          top = bottom - height;
          if (top < 0) {
            top = 0;
            height = bottom;
            width = (height * aspect) / imgRatio;
            if (drag.handle.includes('w')) left = right - width;
          }
        } else if (top + height > 1) {
          height = 1 - top;
          width = (height * aspect) / imgRatio;
          if (drag.handle.includes('w')) left = right - width;
        }
      }

      left = clamp(left, 0, 1 - width);
      top = clamp(top, 0, 1 - height);
    }

    if (width >= MIN_NORM && height >= MIN_NORM) {
      setRect({ x: left, y: top, width, height });
    }
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const closeWithCancel = () => {
    if (!activeRequest) return;
    activeRequest.resolve(null);
    setActiveRequest(null);
    setLoadedImage(null);
  };

  const handleUseOriginal = () => {
    if (!activeRequest) return;
    activeRequest.resolve(activeRequest.file);
    setActiveRequest(null);
    setLoadedImage(null);
  };

  const handleApplyCrop = async () => {
    if (!activeRequest || !loadedImage) return;
    setExporting(true);

    try {
      const dims = rotatedDimensions(loadedImage, rotation);
      const rotatedCanvas = document.createElement('canvas');
      rotatedCanvas.width = dims.width;
      rotatedCanvas.height = dims.height;
      const rCtx = rotatedCanvas.getContext('2d');
      if (!rCtx) throw new Error('Canvas unavailable');
      drawRotated(rCtx, loadedImage, rotation, dims.width, dims.height);

      const srcX = Math.round(rect.x * dims.width);
      const srcY = Math.round(rect.y * dims.height);
      const srcW = Math.max(1, Math.round(rect.width * dims.width));
      const srcH = Math.max(1, Math.round(rect.height * dims.height));

      const scale = Math.min(1, MAX_OUTPUT_DIMENSION / Math.max(srcW, srcH));
      const outW = Math.max(1, Math.round(srcW * scale));
      const outH = Math.max(1, Math.round(srcH * scale));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const oCtx = outCanvas.getContext('2d');
      if (!oCtx) throw new Error('Output canvas unavailable');

      oCtx.drawImage(rotatedCanvas, srcX, srcY, srcW, srcH, 0, 0, outW, outH);

      const blob = await new Promise<Blob | null>((resolve) =>
        outCanvas.toBlob((result) => resolve(result), 'image/webp', 0.92)
      );

      if (!blob) throw new Error('Failed to encode cropped image');

      const baseName = activeRequest.file.name.replace(/\.[^.]+$/, '') || 'cropped-image';
      const croppedFile = new File([blob], `${baseName}.webp`, { type: 'image/webp' });
      activeRequest.resolve(croppedFile);
      setActiveRequest(null);
      setLoadedImage(null);
    } catch (err) {
      console.error('Image crop export failed:', err);
      activeRequest.resolve(activeRequest.file);
      setActiveRequest(null);
      setLoadedImage(null);
    } finally {
      setExporting(false);
    }
  };

  const pixelW = Math.max(1, Math.round(rect.width * currentDimensions.width));
  const pixelH = Math.max(1, Math.round(rect.height * currentDimensions.height));

  return (
    <ImageCropContext.Provider value={{ cropImage }}>
      {children}

      <Dialog open={!!activeRequest} onOpenChange={(open) => { if (!open) closeWithCancel(); }}>
        <DialogContent className="w-[95vw] sm:max-w-3xl bg-white border border-slate-200 text-slate-900 p-5 sm:p-6 rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
          <DialogHeader className="border-b border-slate-100 pb-3">
            <DialogTitle className="text-lg sm:text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
              <Crop className="w-5 h-5 text-oxford" />
              <span>{activeRequest?.options.title || 'Crop Image'}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Drag the selection box or handles to frame the photo, or click Use Original to upload as-is.
            </DialogDescription>
          </DialogHeader>

          {/* Aspect Presets & Rotation Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {ASPECT_PRESETS.map((preset) => {
                const isSelected =
                  (preset.value === undefined && aspect === undefined) ||
                  (preset.value !== undefined && aspect !== undefined && Math.abs(preset.value - aspect) < 0.01);
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleAspectSelect(preset.value)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-oxford text-white border-oxford'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-mono text-slate-500 mr-1">
                {pixelW} × {pixelH}px
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleRotate(-90)}
                className="h-8 px-2.5 text-xs cursor-pointer"
                title="Rotate Left 90°"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleRotate(90)}
                className="h-8 px-2.5 text-xs cursor-pointer"
                title="Rotate Right 90°"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Interactive Crop Stage */}
          <div className="bg-slate-950 rounded-xl p-3 sm:p-4 flex items-center justify-center min-h-[260px] max-h-[55vh] overflow-hidden select-none">
            {loadedImage ? (
              <div
                ref={stageRef}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                className="relative inline-block max-w-full max-h-[50vh] touch-none"
              >
                <canvas
                  ref={previewCanvasRef}
                  className="block max-w-full max-h-[50vh] w-auto h-auto rounded-sm"
                />

                {/* Dimmed overlay around crop box */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundColor: 'rgba(2, 6, 23, 0.58)',
                    clipPath: `polygon(
                      0% 0%, 100% 0%, 100% 100%, 0% 100%,
                      0% ${rect.y * 100}%,
                      ${rect.x * 100}% ${rect.y * 100}%,
                      ${rect.x * 100}% ${(rect.y + rect.height) * 100}%,
                      ${(rect.x + rect.width) * 100}% ${(rect.y + rect.height) * 100}%,
                      ${(rect.x + rect.width) * 100}% ${rect.y * 100}%,
                      0% ${rect.y * 100}%
                    )`,
                  }}
                />

                {/* Draggable Crop Box */}
                <div
                  onPointerDown={(e) => startDrag('move', e)}
                  style={{
                    left: `${rect.x * 100}%`,
                    top: `${rect.y * 100}%`,
                    width: `${rect.width * 100}%`,
                    height: `${rect.height * 100}%`,
                  }}
                  className="absolute border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)] cursor-move"
                >
                  {/* Rule of thirds guides */}
                  <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
                    <div className="border-r border-b border-white/25" />
                    <div className="border-r border-b border-white/25" />
                    <div className="border-b border-white/25" />
                    <div className="border-r border-b border-white/25" />
                    <div className="border-r border-b border-white/25" />
                    <div className="border-b border-white/25" />
                    <div className="border-r border-white/25" />
                    <div className="border-r border-white/25" />
                    <div />
                  </div>

                  {/* Corner & Edge Handles */}
                  <button
                    type="button"
                    aria-label="Resize top-left"
                    onPointerDown={(e) => startDrag('nw', e)}
                    className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-white border border-slate-900 rounded-xs cursor-nwse-resize"
                  />
                  <button
                    type="button"
                    aria-label="Resize top-right"
                    onPointerDown={(e) => startDrag('ne', e)}
                    className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-white border border-slate-900 rounded-xs cursor-nesw-resize"
                  />
                  <button
                    type="button"
                    aria-label="Resize bottom-left"
                    onPointerDown={(e) => startDrag('sw', e)}
                    className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-white border border-slate-900 rounded-xs cursor-nesw-resize"
                  />
                  <button
                    type="button"
                    aria-label="Resize bottom-right"
                    onPointerDown={(e) => startDrag('se', e)}
                    className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-white border border-slate-900 rounded-xs cursor-nwse-resize"
                  />
                  {!aspect && (
                    <>
                      <button
                        type="button"
                        aria-label="Resize top"
                        onPointerDown={(e) => startDrag('n', e)}
                        className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-5 h-2.5 bg-white border border-slate-900 rounded-xs cursor-ns-resize"
                      />
                      <button
                        type="button"
                        aria-label="Resize bottom"
                        onPointerDown={(e) => startDrag('s', e)}
                        className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-2.5 bg-white border border-slate-900 rounded-xs cursor-ns-resize"
                      />
                      <button
                        type="button"
                        aria-label="Resize left"
                        onPointerDown={(e) => startDrag('w', e)}
                        className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-5 bg-white border border-slate-900 rounded-xs cursor-ew-resize"
                      />
                      <button
                        type="button"
                        aria-label="Resize right"
                        onPointerDown={(e) => startDrag('e', e)}
                        className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-5 bg-white border border-slate-900 rounded-xs cursor-ew-resize"
                      />
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400">Loading image...</div>
            )}
          </div>

          <DialogFooter className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={closeWithCancel}
              disabled={exporting}
              className="text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4 mr-1" />
              Cancel
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleUseOriginal}
                disabled={exporting || !loadedImage}
                className="cursor-pointer"
              >
                Use Original
              </Button>
              <Button
                type="button"
                onClick={handleApplyCrop}
                disabled={exporting || !loadedImage}
                className="bg-oxford hover:bg-oxford/90 text-white font-semibold cursor-pointer"
              >
                <Check className="w-4 h-4 mr-1" />
                {exporting ? 'Cropping...' : 'Apply Crop'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ImageCropContext.Provider>
  );
}
