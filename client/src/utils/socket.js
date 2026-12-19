import { io } from 'socket.io-client';

// Not connected at load: the server reads the sign-in cookie in 'join:admin', so connect after sign-in
const socket = io(import.meta.env.VITE_API_URL, {
    autoConnect: false,
    withCredentials: true
})

// Joins the admin room on every (re)connect. Returns the cleanup for useEffect.
const listenOrderEvents = (handler) => {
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
    listenOrderEvents,
    socket
}
