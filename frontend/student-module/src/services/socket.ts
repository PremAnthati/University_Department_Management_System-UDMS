import io from 'socket.io-client';

class SocketService {
  private socket: any = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect(): any {
    if (this.socket?.connected) {
      return this.socket;
    }

    const socketUrl = process.env.REACT_APP_SOCKET_URL || window.location.origin;
    this.socket = io(socketUrl, {
      path: process.env.REACT_APP_SOCKET_PATH || '/student-socket',
      transports: ['websocket', 'polling'],
      timeout: 20000,
    });

    this.socket.on('connect', () => {
      console.log('Connected to server');
      this.reconnectAttempts = 0;

      // Join student room for notifications
    });

    this.socket.on('disconnect', (reason: any) => {
      console.log('Disconnected from server:', reason);
      this.handleReconnect();
    });

    this.socket.on('connect_error', (error: any) => {
      console.error('Connection error:', error);
      this.handleReconnect();
    });

    // Listen for notifications
    this.socket.on('notification', (data: any) => {
      console.log('Received notification:', data);
      // Handle notification (could trigger a toast or update state)
      this.handleNotification(data);
    });

    // Listen for approval/rejection updates
    this.socket.on('registration-status-update', (data: any) => {
      console.log('Registration status update:', data);
      this.handleStatusUpdate(data);
    });

    return this.socket;
  }

  private handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

      setTimeout(() => {
        this.socket?.connect();
      }, 2000 * this.reconnectAttempts); // Exponential backoff
    } else {
      console.error('Max reconnection attempts reached');
    }
  }

  private handleNotification(data: any) {
    // Create a browser notification
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(data.title, {
        body: data.message,
        icon: '/favicon.ico'
      });
    }

    // Dispatch custom event for React components to listen to
    window.dispatchEvent(new CustomEvent('student-notification', { detail: data }));
  }

  private handleStatusUpdate(data: any) {
    // Dispatch custom event for status updates
    window.dispatchEvent(new CustomEvent('registration-status-update', { detail: data }));
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // Request notification permission
  static requestNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      return Promise.resolve('denied');
    }

    if (Notification.permission === 'granted') {
      return Promise.resolve('granted');
    }

    if (Notification.permission === 'denied') {
      return Promise.resolve('denied');
    }

    return Notification.requestPermission();
  }
}

const socketService = new SocketService();
export default socketService;
