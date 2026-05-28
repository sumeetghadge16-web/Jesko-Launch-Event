"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useMotionValueEvent,
} from "framer-motion";
import Lenis from "lenis";

export default function JeskoExplodedScroll() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const currentIndexRef = useRef(1);
  const animationFrameIdRef = useRef<number | null>(null);

  const [loadedCount, setLoadedCount] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  const totalFrames = 80;

  // Initialize scroll tracking using Framer Motion
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Map scroll progress (0 to 1) to frame indices (1 to 80)
  const frameIndex = useTransform(scrollYProgress, [0, 1], [1, totalFrames]);

  // Framer Motion text animation transformations
  // Milestone 1: 5% -> 25% (Koenigsegg Jesko Title)
  const opacity1 = useTransform(scrollYProgress, [0, 0.05, 0.2, 0.25], [0, 1, 1, 0]);
  const y1 = useTransform(scrollYProgress, [0, 0.05, 0.2, 0.25], [30, 0, 0, -30]);

  // Milestone 2: 35% -> 60% (5.0L Twin-Turbo V8 Engine)
  const opacity2 = useTransform(scrollYProgress, [0.3, 0.35, 0.55, 0.6], [0, 1, 1, 0]);
  const y2 = useTransform(scrollYProgress, [0.3, 0.35, 0.55, 0.6], [30, 0, 0, -30]);

  // Milestone 3: 70% -> 90% (Light Speed Transmission)
  const opacity3 = useTransform(scrollYProgress, [0.65, 0.7, 0.85, 0.9], [0, 1, 1, 0]);
  const y3 = useTransform(scrollYProgress, [0.65, 0.7, 0.85, 0.9], [30, 0, 0, -30]);

  // Milestone 4: 93% -> 100% (Reveal Finale / Call To Action)
  const opacity4 = useTransform(scrollYProgress, [0.91, 0.95, 1], [0, 1, 1]);
  const y4 = useTransform(scrollYProgress, [0.91, 0.95, 1], [30, 0, 0]);

  // Helper to draw a frame in center-cover mode preserving aspect ratio
  const drawFrame = (index: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = imagesRef.current[index - 1];
    if (!img || !img.complete) return;

    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    const imgWidth = img.width;
    const imgHeight = img.height;

    const canvasRatio = canvasWidth / canvasHeight;
    const imgRatio = imgWidth / imgHeight;

    let drawWidth = canvasWidth;
    let drawHeight = canvasHeight;
    let offsetX = 0;
    let offsetY = 0;

    if (canvasRatio > imgRatio) {
      // Canvas is wider than image aspect ratio, crop vertically
      drawHeight = canvasWidth / imgRatio;
      offsetY = (canvasHeight - drawHeight) / 2;
    } else {
      // Canvas is taller than image aspect ratio, crop horizontally
      drawWidth = canvasHeight * imgRatio;
      offsetX = (canvasWidth - drawWidth) / 2;
    }

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
  };

  // Performant frame render loop using requestAnimationFrame
  const renderFrame = (index: number) => {
    currentIndexRef.current = index;
    if (animationFrameIdRef.current !== null) {
      cancelAnimationFrame(animationFrameIdRef.current);
    }
    animationFrameIdRef.current = requestAnimationFrame(() => {
      drawFrame(index);
      animationFrameIdRef.current = null;
    });
  };

  // Preload images on mount
  useEffect(() => {
    setIsMounted(true);
    let loaded = 0;
    const preloadedImages: HTMLImageElement[] = [];

    // Trigger image loading
    for (let i = 1; i <= totalFrames; i++) {
      const img = new Image();
      img.src = `/frames/ezgif-frame-${String(i).padStart(3, "0")}.jpg`;

      const handleImageLoad = () => {
        loaded++;
        setLoadedCount(loaded);
        if (loaded === totalFrames) {
          setIsLoaded(true);
        }
      };

      img.onload = handleImageLoad;
      img.onerror = handleImageLoad; // Continue even if a frame fails to load
      preloadedImages.push(img);
    }

    imagesRef.current = preloadedImages;

    return () => {
      if (animationFrameIdRef.current !== null) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
    };
  }, []);

  // Initialize Lenis and Canvas sizes once images are preloaded
  useEffect(() => {
    if (!isLoaded || !isMounted) return;

    // 1. Initialize Lenis smooth scroll
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
    });

    const raf = (time: number) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);

    // 2. Setup Canvas sizing
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = window.innerWidth * window.devicePixelRatio;
      canvas.height = window.innerHeight * window.devicePixelRatio;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;

      // Redraw current frame immediately
      drawFrame(currentIndexRef.current);
    };

    window.addEventListener("resize", handleResize);
    handleResize(); // Initial call to size canvas and draw frame 1

    return () => {
      lenis.destroy();
      window.removeEventListener("resize", handleResize);
    };
  }, [isLoaded, isMounted]);

  // Hook into scrollProgress change events to trigger frame updates
  useMotionValueEvent(frameIndex, "change", (latest) => {
    if (isLoaded) {
      const index = Math.min(totalFrames, Math.max(1, Math.round(latest)));
      renderFrame(index);
    }
  });

  if (!isMounted) return null;

  return (
    <div ref={containerRef} className="relative w-full h-[500vh] bg-black">
      {/* Loading Overlay */}
      {!isLoaded && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black">
          <div className="relative flex flex-col items-center">
            {/* Elegant luxury loading spinner */}
            <div className="w-24 h-24 border border-zinc-800 rounded-full flex items-center justify-center">
              <div className="absolute w-24 h-24 border-t border-amber-500 rounded-full animate-spin [animation-duration:1.5s]" />
              <span className="text-sm font-light tracking-[0.2em] text-zinc-400">
                {Math.round((loadedCount / totalFrames) * 100)}%
              </span>
            </div>
            <h2 className="mt-8 text-xs font-semibold tracking-[0.4em] text-amber-500 uppercase">
              Koenigsegg Jesko
            </h2>
            <p className="mt-2 text-[10px] tracking-[0.2em] text-zinc-600 uppercase">
              Preloading Cinematic Assets
            </p>
          </div>
        </div>
      )}

      {/* Sticky Canvas Container */}
      <div className="sticky top-0 left-0 w-full h-screen overflow-hidden bg-black select-none pointer-events-none">
        {/* Subtle Ambient Radial Backlight Glow */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.04)_0%,transparent_70%)] pointer-events-none z-10" />

        {/* The HTML5 Rendering Canvas */}
        <canvas
          ref={canvasRef}
          className="block w-full h-full object-cover z-0"
        />

        {/* Vignette Layer */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(0,0,0,0.8)_100%)] pointer-events-none z-10" />
      </div>

      {/* Scrolling Text Milestones Overlays */}
      <div className="absolute inset-0 pointer-events-none z-20">
        
        {/* Milestone 1: Koenigsegg Jesko */}
        <div className="h-screen w-full flex items-center justify-center sticky top-0">
          <motion.div
            style={{ opacity: opacity1, y: y1 }}
            className="text-center px-4 max-w-4xl"
          >
            <span className="text-[10px] md:text-xs font-bold tracking-[0.5em] text-amber-500 uppercase">
              Introducing
            </span>
            <h1 className="mt-3 text-4xl md:text-7xl font-light tracking-[0.25em] text-zinc-100 uppercase font-sans">
              JESKO
            </h1>
            <p className="mt-6 text-xs md:text-sm font-light tracking-[0.2em] leading-relaxed text-zinc-400 uppercase">
              The ultimate megacar designed to break the barriers of speed.
            </p>
          </motion.div>
        </div>

        {/* Milestone 2: Power Unit */}
        <div className="h-screen w-full flex items-center justify-center sticky top-0">
          <motion.div
            style={{ opacity: opacity2, y: y2 }}
            className="text-center px-4 max-w-4xl"
          >
            <span className="text-[10px] md:text-xs font-bold tracking-[0.5em] text-amber-500 uppercase">
              The Heart of the Beast
            </span>
            <h2 className="mt-3 text-3xl md:text-6xl font-light tracking-[0.2em] text-zinc-100 uppercase">
              5.0L TWIN-TURBO V8
            </h2>
            <p className="mt-6 text-xs md:text-sm font-light tracking-[0.2em] leading-relaxed text-zinc-400 uppercase">
              1,600 horsepower on E85. The world&apos;s most responsive engine.
            </p>
          </motion.div>
        </div>

        {/* Milestone 3: Gearbox */}
        <div className="h-screen w-full flex items-center justify-center sticky top-0">
          <motion.div
            style={{ opacity: opacity3, y: y3 }}
            className="text-center px-4 max-w-4xl"
          >
            <span className="text-[10px] md:text-xs font-bold tracking-[0.5em] text-amber-500 uppercase">
              Sub-Millisecond Shifting
            </span>
            <h2 className="mt-3 text-3xl md:text-6xl font-light tracking-[0.2em] text-zinc-100 uppercase">
              LIGHT SPEED GEARBOX
            </h2>
            <p className="mt-6 text-xs md:text-sm font-light tracking-[0.2em] leading-relaxed text-zinc-400 uppercase">
              9 speeds, 7 clutches. Zero delays. Infinite acceleration.
            </p>
          </motion.div>
        </div>

        {/* Milestone 4: Finale */}
        <div className="h-screen w-full flex items-center justify-center sticky top-0">
          <motion.div
            style={{ opacity: opacity4, y: y4 }}
            className="text-center px-4 max-w-4xl"
          >
            <span className="text-[10px] md:text-xs font-bold tracking-[0.5em] text-amber-500 uppercase">
              Koenigsegg Jesko
            </span>
            <h2 className="mt-3 text-4xl md:text-7xl font-light tracking-[0.2em] text-zinc-100 uppercase">
              SCULPTED SPEED
            </h2>
            <p className="mt-6 text-xs md:text-sm font-light tracking-[0.2em] leading-relaxed text-zinc-400 uppercase">
              Aerodynamics perfected to generate 1000kg of downforce.
            </p>
            <div className="mt-8 flex justify-center pointer-events-auto">
              <button 
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-8 py-3 text-[10px] tracking-[0.3em] font-semibold text-black bg-amber-500 hover:bg-amber-400 transition-colors duration-300 uppercase rounded-full"
              >
                Replay Experience
              </button>
            </div>
          </motion.div>
        </div>

      </div>
    </div>
  );
}
