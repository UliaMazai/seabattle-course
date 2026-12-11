import { useState, useEffect, useRef } from 'react';
import { connectToServer, sendMessage } from '../network';

interface LobbyScreenProps {
  onBack: () => void;
  onStartGame: (roomCode: string, isHost: boolean) => void;
}

export function LobbyScreen({ onBack, onStartGame }: LobbyScreenProps) {
  const [mode, setMode] = useState<'menu' | 'create' | 'join'>('menu');
  const [roomCode, setRoomCode] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  const stateRef = useRef({ roomCode: '', inputCode: '', isHost: false });

  useEffect(() => {
    stateRef.current = { roomCode, inputCode, isHost: stateRef.current.isHost };
  }, [roomCode, inputCode]);

  useEffect(() => {
    connectToServer((data) => {
      console.log("LobbyScreen получил:", data);
      
      if (data === 'room_created') {
        console.log('Комната создана');
      }
      
      if (data === 'game_start') {
        const currentCode = stateRef.current.roomCode || stateRef.current.inputCode;
        const currentIsHost = stateRef.current.isHost;
        console.log("Переход в игру. Код:", currentCode, "Хост:", currentIsHost);
        onStartGame(currentCode, currentIsHost);
      }
      
      if (data === 'error') {
        setErrorMsg('Комната не найдена или занята');
      }
    });
    // НЕТ disconnect() ЗДЕСЬ!
  }, []);

  const handleCreate = () => {
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    setRoomCode(code);
    setMode('create');
    stateRef.current.isHost = true;
    sendMessage(`create_${code}`);
  };

  const handleJoin = () => {
    if (inputCode.length === 4) {
      stateRef.current.isHost = false;
      sendMessage(`join_${inputCode}`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#f8f9fa] font-['Caveat']">
      <button onClick={onBack} className="absolute top-4 left-4 px-4 py-2 bg-gray-500 text-white rounded-xl shadow hover:bg-gray-600 transition-colors font-bold z-50">
        ← В меню
      </button>

      <div className="bg-white/80 p-10 rounded-3xl shadow-xl border-2 border-blue-900/20 w-96 flex flex-col items-center">
        <h2 className="text-5xl text-blue-900 mb-8 font-bold">Онлайн</h2>

        {mode === 'menu' && (
          <div className="flex flex-col gap-4 w-full">
            <button onClick={handleCreate} className="px-6 py-4 bg-teal-600 text-white rounded-xl text-2xl font-bold hover:bg-teal-500 transition shadow-md">
              Создать лобби
            </button>
            <button onClick={() => setMode('join')} className="px-6 py-4 bg-blue-600 text-white rounded-xl text-2xl font-bold hover:bg-blue-500 transition shadow-md">
              Войти в лобби
            </button>
          </div>
        )}

        {mode === 'create' && (
          <div className="flex flex-col items-center gap-6 w-full">
            <p className="text-2xl text-blue-900">Ваш код комнаты:</p>
            <div className="text-6xl font-bold text-teal-600 tracking-widest">{roomCode}</div>
            <p className="text-xl text-gray-600">Ожидание соперника...</p>
          </div>
        )}

        {mode === 'join' && (
          <div className="flex flex-col items-center gap-6 w-full">
            <p className="text-2xl text-blue-900">Введите код:</p>
            <input
              type="text"
              maxLength={4}
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.replace(/\D/g, ''))}
              className="w-32 text-center text-4xl font-bold p-2 border-b-4 border-blue-900 bg-transparent focus:outline-none"
              placeholder="0000"
            />
            {errorMsg && <p className="text-red-500 text-lg">{errorMsg}</p>}
            <button onClick={handleJoin} disabled={inputCode.length !== 4} className={`px-8 py-3 rounded-xl text-2xl font-bold transition shadow-md ${inputCode.length === 4 ? 'bg-green-600 text-white hover:bg-green-500' : 'bg-gray-400 text-gray-200'}`}>
              Войти
            </button>
            <button onClick={() => setMode('menu')} className="text-blue-600 underline">Назад</button>
          </div>
        )}
      </div>
    </div>
  );
}