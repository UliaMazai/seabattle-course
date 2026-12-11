import { useState } from 'react';
import { MainMenu } from './components/MainMenu';
import { SinglePlayerGame } from './SinglePlayerGame';
import { PlacementScreen } from './components/PlacementScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { OnlineGame } from './components/OnlineGame';
import type { Board as BoardType, Ship } from './types';

function App() {
  const [screen, setScreen] = useState<'menu' | 'placement' | 'single' | 'lobby' | 'online_game'>('menu');
  
  const [customPlayerBoard, setCustomPlayerBoard] = useState<BoardType | null>(null);
  const [customPlayerShips, setCustomPlayerShips] = useState<Ship[] | null>(null);

  const [roomCode, setRoomCode] = useState<string>('');
  const [isHost, setIsHost] = useState<boolean>(false);
  
  const [placementMode, setPlacementMode] = useState<'single' | 'online'>('single');

  return (
    <div className="font-['Caveat',cursive]">
      {screen === 'menu' && (
        <MainMenu
          onStartSingle={() => {
            setPlacementMode('single');
            setScreen('placement');
          }}
          onStartOnline={() => setScreen('lobby')}
        />
      )}

      {screen === 'placement' && (
        <PlacementScreen 
          roomCode={placementMode === 'online' ? roomCode : undefined}
          onComplete={(board, ships) => {
            setCustomPlayerBoard(board);
            setCustomPlayerShips(ships);
            if (placementMode === 'single') {
              setScreen('single');
            } else {
              setScreen('online_game');
            }
          }} 
          onBack={() => {
            if (placementMode === 'single') setScreen('menu');
            else setScreen('lobby');
          }}
        />
      )}

      {screen === 'single' && (
        <SinglePlayerGame 
          onExit={() => setScreen('menu')} 
          initialBoard={customPlayerBoard}
          initialShips={customPlayerShips}
        />
      )}

      {screen === 'lobby' && (
        <LobbyScreen 
          onBack={() => setScreen('menu')}
          onStartGame={(code, host) => {
            console.log("Переход из лобби. Код:", code, "Хост:", host);
            setRoomCode(code);
            setIsHost(host);
            setPlacementMode('online');
            setScreen('placement');
          }}
        />
      )}

      {screen === 'online_game' && (
        <OnlineGame 
          onExit={() => setScreen('menu')}
          roomCode={roomCode}
          isHost={isHost}
          initialBoard={customPlayerBoard}
          initialShips={customPlayerShips}
        />
      )}
    </div>
  );
}

export default App;