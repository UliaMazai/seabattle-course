import { useState, useEffect } from 'react';
import { Board } from './Board';
import { createEmptyBoard, placeShipManually, generateFleet } from '../game/logic';
import type { Board as BoardType, Ship, Orientation } from '../types';

const FLEET_TO_PLACE = [
  { size: 4, count: 1 },
  { size: 3, count: 2 },
  { size: 2, count: 3 },
  { size: 1, count: 4 },
];

interface PlacementScreenProps {
  onComplete: (board: BoardType, ships: Ship[]) => void;
  onBack: () => void;
  roomCode?: string; // <--- ДОБАВИЛИ
}

export function PlacementScreen({ onComplete, onBack, roomCode }: PlacementScreenProps) {
  const [board, setBoard] = useState<BoardType>(() => createEmptyBoard());
  const [ships, setShips] = useState<Ship[]>([]);
  
  const [draggedShip, setDraggedShip] = useState<{ size: number; id?: string } | null>(null);
  const [orientation, setOrientation] = useState<Orientation>('horizontal');
  
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const remainingShips = FLEET_TO_PLACE.map(f => {
    const placed = ships.filter(s => s.size === f.size).length;
    return { ...f, remaining: f.count - placed };
  });

  // --- ФУНКЦИЯ АВТОРАССТАНОВКИ ---
  const handleAutoPlace = () => {
    const { board: newBoard, ships: newShips } = generateFleet();
    setBoard(newBoard);
    setShips(newShips);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    if (draggedShip) {
      window.addEventListener('mousemove', handleMouseMove);
    }
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [draggedShip]);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      if (draggedShip) {
        e.preventDefault(); 
        e.stopPropagation();
        setOrientation(prev => prev === 'horizontal' ? 'vertical' : 'horizontal');
      }
    };
    document.addEventListener('contextmenu', handleContextMenu, { capture: true });
    return () => document.removeEventListener('contextmenu', handleContextMenu, { capture: true });
  }, [draggedShip]); 

  function handleMouseDownFromStock(size: number, e: React.MouseEvent) {
    e.preventDefault();
    setDraggedShip({ size });
    setMousePos({ x: e.clientX, y: e.clientY });
  }

  function handleMouseDownFromBoard(ship: Ship, e: React.MouseEvent) {
    e.preventDefault();
    const newBoard = board.map(row => row.map(cell => {
      if (ship.cells.some(c => c.x === cell.x && c.y === cell.y)) {
        return { ...cell, state: 'empty' as const, shipSize: undefined, shipOrientation: undefined, shipEdges: undefined };
      }
      return cell;
    }));
    const newShips = ships.filter(s => s.id !== ship.id);
    setBoard(newBoard);
    setShips(newShips);
    setDraggedShip({ size: ship.size, id: ship.id });
    setOrientation(ship.orientation);
    setMousePos({ x: e.clientX, y: e.clientY });
  }

  function handleMouseUp(e: React.MouseEvent) {
    if (!draggedShip) return;
    const target = document.elementFromPoint(e.clientX, e.clientY);
    const cellElement = target?.closest('[data-x][data-y]') as HTMLElement | null;
    if (cellElement) {
      const x = parseInt(cellElement.dataset.x || '0');
      const y = parseInt(cellElement.dataset.y || '0');
      const result = placeShipManually(board, ships, x, y, draggedShip.size, orientation);
      if (result) {
        setBoard(result.newBoard);
        setShips(result.newShips);
      }
    }
    setDraggedShip(null);
  }

  const handleBoardMouseDown = (e: React.MouseEvent) => {
    const target = document.elementFromPoint(e.clientX, e.clientY);
    const cellElement = target?.closest('[data-x][data-y]') as HTMLElement | null;
    if (cellElement) {
      const x = parseInt(cellElement.dataset.x || '0');
      const y = parseInt(cellElement.dataset.y || '0');
      const ship = ships.find(s => s.cells.some(c => c.x === x && c.y === y));
      if (ship) {
        handleMouseDownFromBoard(ship, e);
      }
    }
  };

  const isReady = ships.length === 10;

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center p-6 relative select-none"
      onMouseUp={handleMouseUp}
      onContextMenu={(e) => { if (draggedShip) e.preventDefault(); }}
    >
      <button 
        onClick={onBack}
        className="absolute top-4 left-4 px-4 py-2 bg-gray-500 text-white rounded-xl shadow hover:bg-gray-600 transition-colors font-bold z-50"
      >
        ← Назад
      </button>

      {/* Отображение кода комнаты (если есть) */}
      {roomCode && (
        <div className="absolute top-4 right-4 px-4 py-2 bg-blue-900 text-white rounded-xl shadow font-bold text-xl">
          Комната: {roomCode}
        </div>
      )}

      <h1 className="text-6xl text-blue-900 font-['Caveat_Brush'] mb-12 drop-shadow-sm">
        Расстановка флота
      </h1>

      <div className="flex gap-16 items-center justify-center">
        <div className="bg-white/80 p-8 rounded-3xl shadow-lg border-2 border-blue-900/20 w-72 flex flex-col items-center">
          <h3 className="text-3xl font-bold text-blue-900 mb-6 font-['Caveat']">
            Ваш флот:
          </h3>
          
          <div className="flex flex-col gap-4 w-full mb-8">
            {remainingShips.map((fleet) => (
              <div key={fleet.size} className="flex items-center gap-3">
                <span className="text-2xl font-bold w-10 text-blue-900">{fleet.size}х</span>
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: fleet.remaining }).map((_, i) => (
                    <div
                      key={i}
                      onMouseDown={(e) => handleMouseDownFromStock(fleet.size, e)}
                      className="bg-blue-900/20 border-2 border-blue-900 rounded-sm cursor-grab active:cursor-grabbing hover:bg-blue-900/30 transition-colors"
                      style={{
                        width: orientation === 'horizontal' ? `${fleet.size * 32}px` : '32px',
                        height: orientation === 'horizontal' ? '32px' : `${fleet.size * 32}px`,
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2 w-full">
            <button
              onClick={() => setOrientation(o => o === 'horizontal' ? 'vertical' : 'horizontal')}
              className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-xl font-bold hover:bg-blue-500 transition shadow-md"
            >
              Повернуть
            </button>
            <button
              onClick={handleAutoPlace}
              className="flex-1 py-3 bg-teal-600 text-white rounded-xl text-xl font-bold hover:bg-teal-500 transition shadow-md"
            >
              Авто
            </button>
          </div>
        </div>

        <div className="relative">
          <div onMouseDown={handleBoardMouseDown}>
            <Board board={board} title="мой флот" />
          </div>
        </div>
      </div>

      <div className="mt-12">
        <button
          onClick={() => onComplete(board, ships)}
          disabled={!isReady}
          className={`px-12 py-4 rounded-2xl text-3xl font-bold shadow-lg transition ${
            isReady ? 'bg-green-600 text-white hover:bg-green-500' : 'bg-gray-400 text-gray-200 cursor-not-allowed'
          }`}
        >
          В бой! ({ships.length}/10)
        </button>
      </div>

      {draggedShip && (
        <div
          className="fixed pointer-events-none z-50 bg-blue-900/40 border-2 border-blue-900 rounded-sm"
          style={{
            left: mousePos.x - 16,
            top: mousePos.y - 16,
            width: orientation === 'horizontal' ? `${draggedShip.size * 32}px` : '32px',
            height: orientation === 'horizontal' ? '32px' : `${draggedShip.size * 32}px`,
          }}
        />
      )}
    </div>
  );
}