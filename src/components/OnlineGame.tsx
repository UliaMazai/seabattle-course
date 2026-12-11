import { useState, useEffect, useRef } from 'react';
import { Board } from './Board';
import { processShot, isFleetDestroyed, generateFleet } from '../game/logic';
import { sendMessage, connectToServer, disconnect } from '../network';
import type { Board as BoardType, Ship, CellState } from '../types';

function hideShips(board: BoardType): BoardType {
  return board.map((row) =>
    row.map((cell) => ({
      ...cell,
      state: (cell.state === "ship" ? "unknown" : cell.state) as CellState,
    }))
  );
}

interface OnlineGameProps {
  onExit: () => void;
  roomCode: string;
  isHost: boolean;
  initialBoard: BoardType | null;
  initialShips: Ship[] | null;
}

export function OnlineGame({ onExit, roomCode, isHost, initialBoard, initialShips }: OnlineGameProps) {
  // Данные текущего раунда
  const [myData, setMyData] = useState(() => {
    if (initialBoard && initialShips) {
      return { board: initialBoard, ships: initialShips };
    }
    return generateFleet();
  });

  const [playerBoard, setPlayerBoard] = useState<BoardType>(myData.board);
  const [playerShips, setPlayerShips] = useState<Ship[]>(myData.ships);
  
  const [enemyBoard, setEnemyBoard] = useState<BoardType | null>(null);
  const [enemyShips, setEnemyShips] = useState<Ship[] | null>(null);
  
  const [turn, setTurn] = useState<'me' | 'enemy'>(isHost ? 'me' : 'enemy');
  const [message, setMessage] = useState(isHost ? 'Вы хост. Ваш ход!' : 'Ожидание хода хоста...');
  
  // Счет и конец раунда
  const [myScore, setMyScore] = useState(0);
  const [enemyScore, setEnemyScore] = useState(0);
  const [roundOver, setRoundOver] = useState(false);
  const [roundResult, setRoundResult] = useState<'win' | 'lose' | null>(null);

  // Ссылка на актуальное состояние
  const stateRef = useRef({ playerBoard, playerShips, enemyBoard, enemyShips, turn });
  useEffect(() => {
    stateRef.current = { playerBoard, playerShips, enemyBoard, enemyShips, turn };
  }, [playerBoard, playerShips, enemyBoard, enemyShips, turn]);

  // Функция начала нового раунда
  const startNewRound = () => {
    const newFleet = generateFleet();
    setMyData(newFleet);
    setPlayerBoard(newFleet.board);
    setPlayerShips(newFleet.ships);
    setEnemyBoard(null);
    setEnemyShips(null);
    setTurn(isHost ? 'me' : 'enemy');
    setMessage(isHost ? 'Новый раунд. Ваш ход!' : 'Ожидание хода хоста...');
    setRoundOver(false);
    setRoundResult(null);
  };

  useEffect(() => {
    connectToServer((data) => {
      console.log("Получено:", data);
      
      // 1. Поле от соперника
      if (data.startsWith('my_board:')) {
        try {
          const parsed = JSON.parse(data.substring(9));
          setEnemyBoard(parsed.board);
          setEnemyShips(parsed.ships);
        } catch (e) { console.error(e); }
      }

      // 2. В нас выстрелили
      if (data.startsWith('shot:')) {
        const [x, y] = data.substring(5).split(',').map(Number);
        const outcome = processShot(stateRef.current.playerBoard, stateRef.current.playerShips, x, y);
        
        if (outcome) {
          setPlayerBoard(outcome.newBoard);
          setPlayerShips(outcome.newShips);

          const resultStr = outcome.result.hit ? (outcome.result.sunk ? 'sunk' : 'hit') : 'miss';
          const updatePayload = JSON.stringify({ board: outcome.newBoard, ships: outcome.newShips });
          
          sendMessage(`result:${resultStr}`);
          sendMessage(`update_board:${updatePayload}`);

          if (isFleetDestroyed(outcome.newShips)) {
            setMessage('💀 Вы проиграли!');
            setRoundOver(true);
            setRoundResult('lose');
            setEnemyScore(prev => prev + 1);
          } else {
            setMessage(outcome.result.hit ? '💥 В вас попали!' : '💧 Соперник промахнулся.');
            if (!outcome.result.hit) setTurn('me');
            else setTurn('enemy');
          }
        }
      }

      // 3. Результат нашего выстрела
      if (data.startsWith('result:')) {
        const result = data.substring(7);
        if (result === 'miss') {
          setMessage('💧 Вы промахнулись. Ход соперника...');
          setTurn('enemy');
        } else {
          setMessage(result === 'sunk' ? '🔥 Корабль потоплен! Ваш ход снова.' : '💥 Попадание! Ваш ход снова.');
          setTurn('me');
        }
      }

      // 4. Обновление поля противника
      if (data.startsWith('update_board:')) {
        try {
          const parsed = JSON.parse(data.substring(13));
          setEnemyBoard(parsed.board);
          setEnemyShips(parsed.ships);
          
          // Проверяем, не убили ли мы весь флот
          if (isFleetDestroyed(parsed.ships)) {
            setMessage('🏆 Вы победили!');
            setRoundOver(true);
            setRoundResult('win');
            setMyScore(prev => prev + 1);
          }
        } catch (e) { console.error(e); }
      }

      // 5. Соперник нажал "Играть еще"
      if (data === 'play_again') {
        startNewRound();
        // Отправляем свое новое поле
        const newFleet = generateFleet();
        sendMessage(`my_board:${JSON.stringify(newFleet)}`);
      }

      // 6. Соперник вышел
      if (data === 'opponent_left') {
        setMessage('Соперник покинул матч. Игра окончена.');
        setRoundOver(true);
        setRoundResult('lose'); // Техническое поражение
      }
    });

    // Отправляем поле при старте
    sendMessage(`my_board:${JSON.stringify(myData)}`);

    return () => {
      // При выходе сообщаем серверу
      sendMessage('leave_game');
      disconnect();
    };
  }, [isHost, roomCode]);

  const handleEnemyBoardClick = (x: number, y: number) => {
    if (turn !== 'me' || roundOver || !enemyBoard) return;
    sendMessage(`shot:${x},${y}`);
    setMessage('Ожидание результата...');
  };

  const handlePlayAgain = () => {
    sendMessage('play_again');
    startNewRound();
  };

  const handleExit = () => {
    sendMessage('leave_game');
    onExit();
  };

  // Экран загрузки (ждем поле)
  if (!enemyBoard && !roundOver) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-blue-50">
        <div className="text-3xl text-blue-900 font-['Caveat'] animate-pulse">
          Ожидание соперника (комната: {roomCode})...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center p-6 pt-10 pb-10 relative">
      <button onClick={handleExit} className="absolute top-4 left-4 px-4 py-2 bg-gray-500 text-white rounded-xl shadow hover:bg-gray-600 transition-colors font-bold z-50">
        ← Выйти
      </button>

      <h1 className="text-5xl text-blue-900 italic font-['Caveat_Brush'] mb-2">
        Онлайн-бой
      </h1>
      <p className="text-xl text-gray-600 mb-6 font-['Caveat']">
        Комната: {roomCode} | Вы: {isHost ? 'Хост' : 'Гость'}
      </p>

      {/* Счет */}
      <div className="flex gap-8 text-3xl font-bold text-blue-900 mb-4 font-['Caveat']">
        <span>Вы: {myScore}</span>
        <span>Соперник: {enemyScore}</span>
      </div>

      <p className="text-3xl text-blue-900 italic mb-8 font-['Caveat']">
        {message}
      </p>

      <div className="flex flex-wrap justify-center gap-16 opacity-100 transition-opacity" style={{ opacity: roundOver ? 0.5 : 1 }}>
        <Board board={playerBoard} title="мой флот" disabled />
        <Board
          board={enemyBoard ? hideShips(enemyBoard) : []}
          title="флот противника"
          onCellClick={handleEnemyBoardClick}
          disabled={turn !== 'me' || roundOver}
        />
      </div>

      {/* Экран конца раунда */}
      {roundOver && (
        <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center z-50">
          <div className="bg-white p-10 rounded-3xl shadow-2xl flex flex-col items-center border-4 border-blue-900">
            <h2 className="text-6xl font-bold text-blue-900 mb-4 font-['Caveat_Brush']">
              {roundResult === 'win' ? 'Ура, победа!' : 'Вы проиграли'}
            </h2>
            <p className="text-4xl text-gray-700 mb-8 font-['Caveat']">
              Счет: {myScore} : {enemyScore}
            </p>
            <div className="flex gap-4">
              <button onClick={handlePlayAgain} className="px-8 py-3 bg-green-600 text-white rounded-xl text-2xl font-bold hover:bg-green-500 shadow-lg">
                Играть еще
              </button>
              <button onClick={handleExit} className="px-8 py-3 bg-red-600 text-white rounded-xl text-2xl font-bold hover:bg-red-500 shadow-lg">
                Выйти
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}