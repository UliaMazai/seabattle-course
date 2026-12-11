import type { Board, Ship, Orientation, CellState, ShotResult } from "../types";
import { BOARD_SIZE, FLEET } from "./constants";

// Создание пустого поля (ОСТАВЛЯЕМ ТОЛЬКО ОДИН РАЗ)
export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, (_, y) =>
    Array.from({ length: BOARD_SIZE }, (_, x) => ({
      x,
      y,
      state: "empty" as CellState,
    }))
  );
}

// Проверка: можно ли поставить корабль
export function canPlaceShip(
  board: Board,
  x: number,
  y: number,
  size: number,
  orientation: Orientation
): boolean {
  if (orientation === "horizontal" && x + size > BOARD_SIZE) return false;
  if (orientation === "vertical" && y + size > BOARD_SIZE) return false;

  for (let i = 0; i < size; i++) {
    const cx = orientation === "horizontal" ? x + i : x;
    const cy = orientation === "vertical" ? y + i : y;

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= BOARD_SIZE || ny < 0 || ny >= BOARD_SIZE) continue;
        if (board[ny][nx].state === "ship") return false;
      }
    }
  }
  return true;
}

// Поставить корабль на поле (внутренняя функция)
function placeShip(
  board: Board,
  x: number,
  y: number,
  size: number,
  orientation: Orientation,
  shipId: string
): Ship {
  const cells: { x: number; y: number }[] = [];

  for (let i = 0; i < size; i++) {
    const cx = orientation === "horizontal" ? x + i : x;
    const cy = orientation === "vertical" ? y + i : y;

    board[cy][cx].state = "ship";
    board[cy][cx].shipSize = size;
    board[cy][cx].shipOrientation = orientation;

    const isFirst = i === 0;
    const isLast = i === size - 1;

    board[cy][cx].shipEdges = {
      top:    orientation === "vertical"   ? isFirst : true,
      bottom: orientation === "vertical"   ? isLast  : true,
      left:   orientation === "horizontal" ? isFirst : true,
      right:  orientation === "horizontal" ? isLast  : true,
    };

    cells.push({ x: cx, y: cy });
  }

  return { id: shipId, size, cells, orientation, sunk: false };
}

// Попытка расставить весь флот один раз
function tryPlaceFleet(): { board: Board; ships: Ship[] } | null {
  const board = createEmptyBoard();
  const ships: Ship[] = [];

  for (let i = 0; i < FLEET.length; i++) {
    const size = FLEET[i];
    const shipId = `ship-${i}`;
    let placed = false;

    for (let attempt = 0; attempt < 100 && !placed; attempt++) {
      const orientation: Orientation =
        Math.random() < 0.5 ? "horizontal" : "vertical";
      const x = Math.floor(Math.random() * BOARD_SIZE);
      const y = Math.floor(Math.random() * BOARD_SIZE);

      if (canPlaceShip(board, x, y, size, orientation)) {
        ships.push(placeShip(board, x, y, size, orientation, shipId));
        placed = true;
      }
    }

    if (!placed) return null;
  }

  return { board, ships };
}

// Публичная функция: расставить флот (с повторами)
export function generateFleet(): { board: Board; ships: Ship[] } {
  while (true) {
    const result = tryPlaceFleet();
    if (result) return result;
  }
}

// Обработка выстрела по полю
export function processShot(
  board: Board,
  ships: Ship[],
  x: number,
  y: number
): { newBoard: Board; newShips: Ship[]; result: ShotResult } | null {
  const cell = board[y][x];

  if (cell.state === "hit" || cell.state === "miss" || cell.state === "sunk") {
    return null;
  }

  const newBoard: Board = board.map((row) => row.map((c) => ({ ...c })));
  const newShips: Ship[] = ships.map((s) => ({ ...s, cells: [...s.cells] }));

  if (cell.state === "empty" || cell.state === "unknown") {
    newBoard[y][x].state = "miss";
    return {
      newBoard,
      newShips,
      result: { hit: false, sunk: false },
    };
  }

  if (cell.state === "ship") {
    newBoard[y][x].state = "hit";

    const ship = newShips.find((s) =>
      s.cells.some((c) => c.x === x && c.y === y)
    );

    if (!ship) {
      return {
        newBoard,
        newShips,
        result: { hit: true, sunk: false },
      };
    }

    const allHit = ship.cells.every((c) => newBoard[c.y][c.x].state === "hit");

    if (allHit) {
      ship.sunk = true;
      ship.cells.forEach((c) => {
        newBoard[c.y][c.x].state = "sunk";
      });
      return {
        newBoard,
        newShips,
        result: { hit: true, sunk: true, shipId: ship.id },
      };
    }

    return {
      newBoard,
      newShips,
      result: { hit: true, sunk: false, shipId: ship.id },
    };
  }

  return null;
}

// Проверка победы
export function isFleetDestroyed(ships: Ship[]): boolean {
  return ships.every((s) => s.sunk);
}

// Функция для установки корабля по точным координатам (для Drag&Drop)
export function placeShipManually(
  board: Board,
  ships: Ship[],
  x: number,
  y: number,
  size: number,
  orientation: Orientation
): { newBoard: Board; newShips: Ship[] } | null {
  if (!canPlaceShip(board, x, y, size, orientation)) return null;

  const newBoard = board.map(row => row.map(c => ({ ...c })));
  const newShips = ships.map(s => ({ ...s, cells: [...s.cells] }));

  const cells = [];
  for (let i = 0; i < size; i++) {
    const cx = orientation === "horizontal" ? x + i : x;
    const cy = orientation === "vertical" ? y + i : y;
    
    newBoard[cy][cx].state = "ship";
    newBoard[cy][cx].shipSize = size;
    newBoard[cy][cx].shipOrientation = orientation;
    
    const isFirst = i === 0;
    const isLast = i === size - 1;
    newBoard[cy][cx].shipEdges = {
      top: orientation === "vertical" ? isFirst : true,
      bottom: orientation === "vertical" ? isLast : true,
      left: orientation === "horizontal" ? isFirst : true,
      right: orientation === "horizontal" ? isLast : true,
    };
    
    cells.push({ x: cx, y: cy });
  }

  const newShip: Ship = {
    id: `ship-${Date.now()}`,
    size,
    cells,
    orientation,
    sunk: false
  };

  newShips.push(newShip);

  return { newBoard, newShips };
}