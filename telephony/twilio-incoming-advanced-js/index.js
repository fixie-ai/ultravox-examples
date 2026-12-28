import express from 'express';
import 'dotenv/config'

const port = 3000;
const app = express();

// Webhook signatures cover the exact bytes of the body, so keep them.
app.use(express.json({ verify: (req, res, body) => { req.rawBody = body; } }));
app.use(express.urlencoded({ extended: true })); 

// Import our routes and mount them
import { router as twilioRoutes } from './routes/twilio.js';
import { router as makeRoutes } from './routes/make.js';
import { router as calRoutes } from './routes/cal.js';
import { router as ragRoutes } from './routes/rag.js';
import { requireToolsSecret, requireUltravoxSignature } from './auth.js';

// This server is public. Each route must check who is calling; the Twilio routes do it themselves.
app.use('/twilio/', twilioRoutes);
app.use('/make/', requireUltravoxSignature, makeRoutes);
app.use('/cal/', requireToolsSecret, calRoutes);
app.use('/rag/', requireToolsSecret, ragRoutes);

// Start server
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});