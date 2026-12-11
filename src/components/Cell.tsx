import type { CellState } from "../types";

interface CellProps {
  x: number; // <--- ДОБАВИЛИ
  y: number; // <--- ДОБАВИЛИ
  state: CellState;
  onClick?: () => void;
  disabled?: boolean;
  shipSize?: number;
  shipEdges?: {
    top: boolean;
    bottom: boolean;
    left: boolean;
    right: boolean;
  };
}

export function Cell({
  x, // <--- ДОБАВИЛИ
  y, // <--- ДОБАВИЛИ
  state,
  onClick,
  disabled,
  shipEdges,
}: CellProps) {
  // ===== Границы =====
  const borderStyle = (() => {
    if (state === "ship" || state === "sunk") {
      if (!shipEdges) return "border-2 border-blue-900";
      const t = shipEdges.top ? "border-t-2" : "border-t";
      const b = shipEdges.bottom ? "border-b-2" : "border-b";
      const l = shipEdges.left ? "border-l-2" : "border-l";
      const r = shipEdges.right ? "border-r-2" : "border-r";
      return `${t} ${b} ${l} ${r} border-blue-900`;
    }
    if (state === "hit") {
      return "border border-red-400/70";
    }
    return "border border-blue-400/60";
  })();

  // ===== Фон =====
  const bg = (() => {
    switch (state) {
      case "ship":
      case "hit":
        return "bg-blue-200";
      case "sunk":
        return "bg-blue-900";
      case "miss":
        return "bg-white";
      default:
        return "bg-white hover:bg-blue-50";
    }
  })();

  // ===== Скругления =====
  const rounded = (() => {
    if (!shipEdges || (state !== "ship" && state !== "sunk")) {
      return "rounded-[2px]";
    }
    const tl = shipEdges.top && shipEdges.left ? "rounded-tl-md" : "rounded-tl-none";
    const tr = shipEdges.top && shipEdges.right ? "rounded-tr-md" : "rounded-tr-none";
    const bl = shipEdges.bottom && shipEdges.left ? "rounded-bl-md" : "rounded-bl-none";
    const br = shipEdges.bottom && shipEdges.right ? "rounded-br-md" : "rounded-br-none";
    return `${tl} ${tr} ${bl} ${br}`;
  })();

     return (
    <button
      data-x={x}
      data-y={y}
      onClick={onClick}
      // disabled={disabled}  <--- УБИРАЕМ, чтобы не блокировать клики
      className={`
        relative
        w-8 h-8 sm:w-9 sm:h-9
        flex items-center justify-center
        transition-colors duration-150
        /* УБРАЛИ pointer-events-none, чтобы клетка ловила мышь */
        ${bg}
        ${borderStyle}
        ${rounded}
        ${disabled ? "cursor-not-allowed" : "cursor-pointer"}
      `}
    >
      {/* Промах — синяя точка */}
      {state === "miss" && (
        <span className="ink-fade text-blue-800 text-2xl leading-none select-none">•</span>
      )}

      {/* Попадание — красный крест на голубом фоне */}
      {state === "hit" && (
        <span className="ink-fade text-red-600 text-3xl font-bold leading-none select-none">✕</span>
      )}

      {/* Потоплен — бледный крестик на тёмном фоне */}
      {state === "sunk" && (
        <span className="text-blue-200 text-2xl font-bold leading-none select-none">✕</span>
      )}
    </button>
  );
}