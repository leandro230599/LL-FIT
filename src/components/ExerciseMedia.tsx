import React, { useState, useEffect, useRef } from 'react';
import { Dumbbell } from 'lucide-react';
import { getMediaUrls } from '../data/constants';

interface ExerciseMediaProps {
  imgPath: string;
  gifPath: string;
  alt: string;
  animate: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showGifBadge?: boolean;
}

export const ExerciseMedia: React.FC<ExerciseMediaProps> = ({
  imgPath,
  gifPath,
  alt,
  animate,
  className = '',
  size = 'md',
  showGifBadge = false,
}) => {
  const thumbUrls = getMediaUrls(imgPath);
  const gifUrls = getMediaUrls(gifPath);

  const [thumbSrc, setThumbSrc] = useState(thumbUrls.primary);
  const [thumbLoaded, setThumbLoaded] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);

  const [gifSrc, setGifSrc] = useState(gifUrls.primary);
  const [gifLoaded, setGifLoaded] = useState(false);
  const [gifFailed, setGifFailed] = useState(false);

  const thumbRef = useRef<HTMLImageElement | null>(null);
  const gifRef = useRef<HTMLImageElement | null>(null);

  // Reset only when the actual exercise paths change
  useEffect(() => {
    setThumbSrc(thumbUrls.primary);
    setThumbFailed(false);
    const el = thumbRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.src.includes(imgPath)) {
      setThumbLoaded(true);
    } else {
      setThumbLoaded(false);
    }
  }, [imgPath, thumbUrls.primary]);

  useEffect(() => {
    setGifSrc(gifUrls.primary);
    setGifFailed(false);
    const el = gifRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.src.includes(gifPath)) {
      setGifLoaded(true);
    } else {
      setGifLoaded(false);
    }
  }, [gifPath, gifUrls.primary]);

  // Double-check cached images right after src updates (handles React StrictMode + browser cache)
  useEffect(() => {
    const el = thumbRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setThumbLoaded(true);
    }
  }, [thumbSrc]);

  useEffect(() => {
    if (!animate) return;
    const el = gifRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setGifLoaded(true);
    }
  }, [animate, gifSrc]);

  const handleThumbError = () => {
    if (thumbSrc === thumbUrls.primary) {
      setThumbSrc(thumbUrls.fallback);
    } else {
      setThumbFailed(true);
    }
  };

  const handleGifError = () => {
    if (gifSrc === gifUrls.primary) {
      setGifSrc(gifUrls.fallback);
    } else {
      setGifFailed(true);
    }
  };

  const padClass = size === 'sm' ? 'p-1' : size === 'lg' ? 'p-3' : 'p-2';
  const showSkeleton = !thumbLoaded && !thumbFailed && !(animate && gifLoaded);
  const allFailed = thumbFailed && (!animate || gifFailed);

  return (
    <div
      className={`relative overflow-hidden bg-white dark:bg-white rounded-xl flex items-center justify-center ring-1 ring-stone-200/80 dark:ring-white/10 ${padClass} ${className}`}
    >
      {showSkeleton && (
        <div className="absolute inset-0 bg-stone-100 animate-pulse flex items-center justify-center pointer-events-none">
          <Dumbbell className="w-6 h-6 text-stone-300" />
        </div>
      )}

      {allFailed ? (
        <div className="flex flex-col items-center justify-center text-stone-400 gap-1 p-3 text-center">
          <Dumbbell className="w-7 h-7 opacity-60" />
          <span className="text-[11px] font-medium">Sin vista previa</span>
        </div>
      ) : (
        <>
          {/* Base thumbnail: always loads eagerly and stays visible while GIF loads */}
          {!thumbFailed && (
            <img
              ref={thumbRef}
              src={thumbSrc}
              alt={alt}
              decoding="async"
              onLoad={() => setThumbLoaded(true)}
              onError={handleThumbError}
              className={`w-full h-full object-contain transition-opacity duration-200 ${
                thumbLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}

          {/* Animated GIF layer: mounts on hover/toggle and fades in smoothly over the thumbnail */}
          {animate && !gifFailed && (
            <img
              ref={gifRef}
              src={gifSrc}
              alt={alt}
              decoding="async"
              onLoad={() => setGifLoaded(true)}
              onError={handleGifError}
              className={`absolute inset-0 w-full h-full object-contain bg-white ${padClass} transition-opacity duration-150 ${
                gifLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </>
      )}

      {showGifBadge && !allFailed && (
        <span
          className={`absolute bottom-2 left-2 z-10 px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase transition-colors ${
            animate
              ? 'bg-orange-500 text-white shadow-sm'
              : 'bg-stone-900/75 text-white backdrop-blur-xs'
          }`}
        >
          GIF
        </span>
      )}
    </div>
  );
};
