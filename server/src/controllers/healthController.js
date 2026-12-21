import mongoose from "mongoose";

export function getLiveStatus(req, res) {
  res.status(200).json({
    success: true,
    data: { status: "live" },
  });
}

export function getReadyStatus(req, res) {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    data: {
      status: databaseConnected ? "ready" : "not_ready",
      database: databaseConnected ? "connected" : "disconnected",
    },
  });
}
