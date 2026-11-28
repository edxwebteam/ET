import {useEffect, useRef, useState} from 'react';

export function BlueRingCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const visibleRef = useRef(false);
  const [visible, setVisible] = useState(false);
  const [isHoveringInteractive, setIsHoveringInteractive] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches) return;

    let mouseX = -200;
    let mouseY = -200;
    let currentX = -200;
    let currentY = -200;
    let frameId = 0;

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visibleRef.current) {
        visibleRef.current = true;
        currentX = mouseX;
        currentY = mouseY;
        setVisible(true);
      }

      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('a, button, select, input, textarea, [role="button"], [data-cursor="interactive"]')
      );
      setIsHoveringInteractive(interactive);
    };

    const handleMouseLeave = () => {
      visibleRef.current = false;
      setVisible(false);
    };
    const handleMouseDown = () => setIsPressed(true);
    const handleMouseUp = () => setIsPressed(false);

    const tick = () => {
      const ease = reducedMotion.matches ? 1 : 0.16;
      currentX += (mouseX - currentX) * ease;
      currentY += (mouseY - currentY) * ease;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      }
      frameId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', handleMouseMove, {passive: true});
    document.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  const scale = isPressed ? 0.85 : isHoveringInteractive ? 1.45 : 1;

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className={`pointer-events-none fixed top-0 left-0 z-[9999] hidden md:block transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      style={{willChange: 'transform'}}
    >
      <div
        className={`rounded-full border-2 transition-[width,height,border-color,background-color,box-shadow] duration-150 ease-out ${
          isHoveringInteractive
            ? 'h-11 w-11 border-blue-500 bg-blue-500/12 shadow-[0_0_24px_rgba(37,99,235,0.3)]'
            : 'h-9 w-9 border-blue-500/90 bg-blue-500/5 shadow-[0_0_16px_rgba(37,99,235,0.18)]'
        }`}
        style={{transform: `translate3d(-50%, -50%, 0) scale(${scale})`}}
      />
    </div>
  );
}
