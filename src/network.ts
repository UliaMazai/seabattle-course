let socket: WebSocket | null = null;
let listeners: ((data: any) => void)[] = [];

export function connectToServer(
  onMessage: (data: any) => void,
  onOpen?: () => void,
  onClose?: () => void
) {
  // Добавляем слушателя в массив
  listeners.push(onMessage);

  // Если сокет уже открыт — просто вызываем onOpen и выходим
  if (socket && socket.readyState === WebSocket.OPEN) {
    if (onOpen) onOpen();
    return;
  }

  // Если сокет создается впервые
  if (!socket) {
    socket = new WebSocket('ws://127.0.0.1:8080');

    socket.onopen = () => {
      console.log('Подключено к серверу');
      // Вызываем onOpen у всех, кто подписался
      // (но для простоты вызываем только один раз при создании)
    };

    socket.onmessage = (event) => {
      // Рассылаем сообщение ВСЕМ слушателям
      listeners.forEach(listener => listener(event.data));
    };

    socket.onclose = () => {
        console.log('Отключено от сервера');
        if (onClose) onClose(); // <--- Вот это уберет предупреждение
        socket = null;
        listeners = [];
    };

    socket.onerror = (error) => {
      console.error('Ошибка WebSocket:', error);
    };
  }

  // Если передан onOpen — вызываем его после подключения
  if (onOpen) {
    const checkOpen = setInterval(() => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        clearInterval(checkOpen);
        onOpen();
      }
    }, 100);
  }
}

export function sendMessage(message: string) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(message);
  } else {
    console.error('Нет соединения с сервером');
  }
}

export function disconnect() {
  if (socket) {
    socket.close();
    socket = null;
    listeners = [];
  }
}