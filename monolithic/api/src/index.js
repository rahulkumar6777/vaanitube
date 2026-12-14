import express from "express";

// create an instance of express
const app = express();


// Enable trust proxy
app.set('trust proxy', process.env.TRUSTED_PROXIES?.split(',').map(ip => ip.trim()) || false);


// ye middleware is used to record http metrics for observability
import { httpMetrics } from "./modules/platform/observability/http-metrics.middleware.js";
app.use(httpMetrics);


// middleware to parse JSON request bodies
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ extended: false, limit: '32kb', parameterLimit: 40 }));


// cors
import cors from 'cors';
import { corsOption } from "./utils/security/cors.js";
app.use(cors(corsOption));


// cookie-parser
import cookieParser from 'cookie-parser';
app.use(cookieParser());


// important security middleware
import helmet from "helmet";
import hpp from "hpp";
app.use(helmet());
app.use(hpp());
app.use((error, _req, res, _next) => {
    const status = error.status === 413 ? 413 : 400;
    return res.status(status).json({ message: 'Invalid request body' });
});


export default app;
