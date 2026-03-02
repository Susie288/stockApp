// Simple in-memory metrics for the serverless environment
// In production, use Prometheus/DataDog/etc.

interface Metrics {
  totalRequests: number;
  totalErrors: number;
  startTime: number;
  requestsByEndpoint: Record<string, number>;
  errorsByEndpoint: Record<string, number>;
}

const metrics: Metrics = {
  totalRequests: 0,
  totalErrors: 0,
  startTime: Date.now(),
  requestsByEndpoint: {},
  errorsByEndpoint: {},
};

export function trackRequest(endpoint: string): void {
  metrics.totalRequests++;
  metrics.requestsByEndpoint[endpoint] =
    (metrics.requestsByEndpoint[endpoint] || 0) + 1;
}

export function trackError(endpoint: string): void {
  metrics.totalErrors++;
  metrics.errorsByEndpoint[endpoint] =
    (metrics.errorsByEndpoint[endpoint] || 0) + 1;
}

export function getMetrics() {
  return {
    totalRequests: metrics.totalRequests,
    totalErrors: metrics.totalErrors,
    uptime: Math.floor((Date.now() - metrics.startTime) / 1000),
    timestamp: new Date().toISOString(),
    requestsByEndpoint: { ...metrics.requestsByEndpoint },
    errorsByEndpoint: { ...metrics.errorsByEndpoint },
  };
}
