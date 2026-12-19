import { io } from 'socket.io-client';

const socket = io(import.meta.env.VITE_API_URL, {
    autoConnect: false,
    withCredentials: true
})

const ListenOrderEvents = (handler) => {
    const join = () => socket.emit('join:admin');

    socket.on('connect', join);
    socket.on('orders:event', handler);
    socket.connect();

    return () => {
        socket.off('connect', join);
        socket.off('orders:event', handler);
        socket.disconnect();
    }
}

export {
    ListenOrderEvents,
    socket
}
