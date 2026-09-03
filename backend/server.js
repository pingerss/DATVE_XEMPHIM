const http = require('http');
const app = require('./app');
const { sequelize } = require('./models');
require('dotenv').config();

const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

// Setup Socket.io
const { Server } = require('socket.io');
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  }
});

// Save io to app so it can be accessed in controllers
app.set('io', io);

io.on('connection', (socket) => {
  console.log(`[Socket] connected: ${socket.id}`);

  socket.on('join_screening', (screeningId) => {
    socket.join(`screening_${screeningId}`);
    console.log(`[Socket] ${socket.id} joined room: screening_${screeningId}`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket] disconnected: ${socket.id}`);
  });
});

async function startServer() {
  try {
    // Test DB connection
    await sequelize.authenticate();
    console.log(' Database connected successfully');

    server.listen(PORT, () => {
      console.log(` Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error(' Unable to connect to database:', error.message);
    process.exit(1);
  }
}

// Start Server
startServer();