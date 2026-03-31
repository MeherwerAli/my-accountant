import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth';
import partyRoutes from './routes/parties';
import cashPaymentRoutes from './routes/cashPayments';
import officialPaymentRoutes from './routes/officialPayments';
import invoiceRoutes from './routes/invoices';
import vendorRoutes from './routes/vendor';
import salaryRoutes from './routes/salaries';
import reportRoutes from './routes/reports';
import dashboardRoutes from './routes/dashboard';
import { env } from './env';

const app = express();

// Allow multiple origins for local development
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  env.clientUrl
].filter((url, index, self) => url && self.indexOf(url) === index);

app.use(cors({ 
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true 
}));
app.use(helmet());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(morgan('dev'));

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: { title: 'Accounts Portal API', version: '1.0.0' },
    servers: [{ url: '/api' }],
  },
  apis: [],
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/auth', authRoutes);
app.use('/api', partyRoutes);
app.use('/api/cash-payments', cashPaymentRoutes);
app.use('/api/official-payments', officialPaymentRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api', vendorRoutes);
app.use('/api', salaryRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(errorHandler);

export default app;
