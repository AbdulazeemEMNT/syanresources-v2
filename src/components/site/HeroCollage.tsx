import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

type Img = { src: string; alt: string };

/** Three fixed slots; every few seconds images rotate between slots with staggered cross-fades. */
export function HeroCollage({ images }: { images: [Img, Img, Img] }) {
  const [shift, setShift] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return;
    const id = window.setInterval(() => setShift((s) => (s + 1) % 3), 7000);
    return () => window.clearInterval(id);
  }, [reduceMotion]);

  const slot = (slotIndex: number, delay: number, cls: string) => (
    <motion.div
      className={`hero-tile ${cls}`}
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay: delay / 1000, ease: [0.22, 1, 0.36, 1] }}
    >
      {images.map((img, i) => (
        <div
          key={`${img.src}-${i}`}
          className="hero-frame"
          data-active={(i + 3 - shift) % 3 === slotIndex}
          style={{ transitionDelay: `${slotIndex * 220}ms` }}
          aria-hidden={(i + 3 - shift) % 3 !== slotIndex}
        >
          <img
            src={img.src}
            alt={img.alt}
            className="hero-drift"
            style={{ animationDelay: `${-i * 5}s` }}
          />
        </div>
      ))}
    </motion.div>
  );

  return (
    <div className="hero-grid grid h-[340px] min-h-0 grid-cols-2 gap-4 lg:h-[470px]">
      {slot(0, 100, "h-full")}
      <div className="grid min-h-0 grid-rows-2 gap-4">
        {slot(1, 280, "")}
        {slot(2, 460, "")}
      </div>
    </div>
  );
}
