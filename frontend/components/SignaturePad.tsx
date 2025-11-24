
import React, { useRef, useEffect, useState } from 'react';

interface SignaturePadProps {
  onSignatureEnd: (dataUrl: string) => void;
  onSignatureClear: () => void;
  initialDataUrl?: string;
}

const SignaturePad: React.FC<SignaturePadProps> = ({ onSignatureEnd, onSignatureClear, initialDataUrl }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSigned, setHasSigned] = useState(false);

  const getCanvasContext = () => {
    return canvasRef.current?.getContext('2d');
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      // Adjust for DPI for crisper lines
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      canvas.width = canvas.offsetWidth * ratio;
      canvas.height = canvas.offsetHeight * ratio;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(ratio, ratio);
        ctx.strokeStyle = '#374151'; // dark gray
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (initialDataUrl) {
            const img = new Image();
            img.src = initialDataUrl;
            img.onload = () => ctx.drawImage(img, 0, 0, canvas.offsetWidth, canvas.offsetHeight);
            setHasSigned(true);
        }
      }
    }
  }, [initialDataUrl]);

  const startDrawing = (event: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const ctx = getCanvasContext();
    if (ctx) {
      const pos = getEventPosition(event);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      setIsDrawing(true);
      setHasSigned(true);
    }
  };

  const draw = (event: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const ctx = getCanvasContext();
    if (ctx) {
      const pos = getEventPosition(event);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    }
  };

  const stopDrawing = () => {
    const ctx = getCanvasContext();
    if (ctx) {
        ctx.closePath();
    }
    setIsDrawing(false);
    if(canvasRef.current){
        onSignatureEnd(canvasRef.current.toDataURL('image/png'));
    }
  };

  const getEventPosition = (event: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if (event.nativeEvent instanceof MouseEvent) {
        return {
            x: event.nativeEvent.clientX - rect.left,
            y: event.nativeEvent.clientY - rect.top,
        };
    }
    if (event.nativeEvent instanceof TouchEvent) {
        return {
            x: event.nativeEvent.touches[0].clientX - rect.left,
            y: event.nativeEvent.touches[0].clientY - rect.top,
        };
    }
    return { x: 0, y: 0 };
  }

  const clearPad = () => {
    const canvas = canvasRef.current;
    const ctx = getCanvasContext();
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      onSignatureClear();
      setHasSigned(false);
    }
  };

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
        className="w-full h-48 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md cursor-crosshair"
      />
      <button 
        type="button" 
        onClick={clearPad} 
        className="absolute top-2 right-2 px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
      >
        Clear
      </button>
      {!hasSigned && <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span className="text-gray-400 dark:text-gray-500">Draw your signature here</span>
      </div>}
    </div>
  );
};

export default SignaturePad;
