"use client";

import { startTransition, useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Decorativo: fica fora do bundle inicial e carrega depois da hidratação.
const ReactConfetti = dynamic(() => import("react-confetti"), { ssr: false });

export default function Confetti() {
  const [size, setSize] = useState(null);

  useEffect(() => {
    function updateSize() {
      startTransition(() => {
        setSize({ width: window.innerWidth, height: window.innerHeight });
      });
    }

    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  if (!size) return null;

  const [pieces] = useState(400);

  return (
    <ReactConfetti
      width={size.width}
      height={size.height}
      numberOfPieces={pieces}
      recycle={false}
      style={{ position: "fixed", inset: 0, pointerEvents: "none" }}
    />
  );
}
