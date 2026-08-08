import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.routes';

const app = express();
const PORT = Number(process.env.PORT || 5000);
const allowedOrigins = (process.env.FRONTEND_URLS || process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: { message: 'Too many requests from this IP, please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Enable CORS with credentials support (required for cookies)
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Origin is not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Read cookies
app.use(cookieParser());

// Limit requests on auth routes
app.use('/api/auth', authLimiter);

// Increase payload limits for receiving multiple base64 face images
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Routing
app.use('/api', authRoutes);

// Server check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'node-backend' });
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found', path: req.path });
});

app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[API ERROR]', error);
  res.status(500).json({ message: 'Internal server error' });
});

// Start listening
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Node backend running on port ${PORT}`);
});
