/**
 * Health check service.
 *
 * Services hold business logic so controllers stay thin
 * (controller = "read request / send response", service = "do the work").
 */
import mongoose from "mongoose";

// mongoose.connection.readyState values → readable names
const DB_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

const getHealthStatus = () => {
  return {
    status: "ok",
    uptime: Math.round(process.uptime()), // seconds the server has been running
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    database: DB_STATES[mongoose.connection.readyState] || "unknown",
    // Actual database in use (from DB_NAME / the URI path) - lets you
    // confirm at a glance that frontend and backend point at the SAME
    // MongoDB database. Never includes credentials.
    databaseName: mongoose.connection.name || null,
  };
};

export { getHealthStatus };
