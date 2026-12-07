/**
 * In-browser Ridge Regression (L2-regularized multivariate linear regression)
 * for short-horizon stock return forecasting and technical regime analysis.
 *
 * All calculations run locally in JS on the selected price series.
 */

function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  const variance = arr.reduce((sum, v) => sum + (v - m) ** 2, 0) / arr.length;
  return Math.sqrt(variance);
}

export function computeRSI(prices, endIdx, period = 14) {
  const start = Math.max(1, endIdx - period + 1);
  let gains = 0;
  let losses = 0;
  let count = 0;

  for (let i = start; i <= endIdx; i += 1) {
    const diff = prices[i] - prices[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
    count += 1;
  }

  if (count === 0) return 50;
  const avgGain = gains / count;
  const avgLoss = losses / count;
  if (avgLoss === 0) return avgGain === 0 ? 50 : 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export function extractFeaturesAt(prices, idx) {
  const p = prices[idx];
  const sma5 = mean(prices.slice(Math.max(0, idx - 4), idx + 1));
  const sma20 = mean(prices.slice(Math.max(0, idx - 19), idx + 1));
  const p5 = prices[Math.max(0, idx - 5)];

  const smaGap5 = sma5 > 0 ? (p - sma5) / sma5 : 0;
  const smaGap20 = sma20 > 0 ? (p - sma20) / sma20 : 0;
  const mom5d = p5 > 0 ? (p - p5) / p5 : 0;
  const rsi14 = computeRSI(prices, idx, 14);
  const rsiNorm = (rsi14 - 50) / 50;

  const rets10 = [];
  for (let i = Math.max(1, idx - 9); i <= idx; i += 1) {
    rets10.push((prices[i] - prices[i - 1]) / prices[i - 1]);
  }
  const vol10 = stdDev(rets10);

  return {
    vector: [1, smaGap5, smaGap20, mom5d, rsiNorm, vol10],
    rsi14,
    smaGap5,
    smaGap20,
    mom5d,
    vol10,
  };
}

/**
 * Solve linear system A * x = b via Gaussian elimination with partial pivoting.
 */
export function solveLinearSystem(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col += 1) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row += 1) {
      if (Math.abs(M[row][col]) > maxAbs) {
        maxAbs = Math.abs(M[row][col]);
        pivotRow = row;
      }
    }
    if (pivotRow !== col) {
      [M[col], M[pivotRow]] = [M[pivotRow], M[col]];
    }

    const pivot = M[col][col];
    if (Math.abs(pivot) < 1e-12) continue;

    for (let j = col; j <= n; j += 1) {
      M[col][j] /= pivot;
    }

    for (let row = 0; row < n; row += 1) {
      if (row === col) continue;
      const factor = M[row][col];
      for (let j = col; j <= n; j += 1) {
        M[row][j] -= factor * M[col][j];
      }
    }
  }

  return M.map((row) => row[n]);
}

export function fitRidgeRegression(X, y, lambda = 1.0) {
  const nSamples = X.length;
  const nFeatures = X[0].length;

  const XtX = Array.from({ length: nFeatures }, () => Array(nFeatures).fill(0));
  const Xty = Array(nFeatures).fill(0);

  for (let i = 0; i < nSamples; i += 1) {
    const row = X[i];
    const target = y[i];
    for (let j = 0; j < nFeatures; j += 1) {
      Xty[j] += row[j] * target;
      for (let k = 0; k < nFeatures; k += 1) {
        XtX[j][k] += row[j] * row[k];
      }
    }
  }

  // L2 penalty on non-intercept features (j >= 1)
  for (let j = 1; j < nFeatures; j += 1) {
    XtX[j][j] += lambda;
  }

  return solveLinearSystem(XtX, Xty);
}

function predictRow(weights, row) {
  let sum = 0;
  for (let i = 0; i < weights.length; i += 1) {
    sum += weights[i] * row[i];
  }
  return sum;
}

const FEATURE_META = [
  { name: '5D Mean Reversion', key: 'smaGap5' },
  { name: '20D Trend Deviation', key: 'smaGap20' },
  { name: '5D Momentum', key: 'mom5d' },
  { name: 'RSI-14 Oscillator', key: 'rsiNorm' },
  { name: '10D Volatility', key: 'vol10' },
];

/**
 * Trains a Ridge Regression model with 80/20 chronological walk-forward validation
 * and generates a 14-day price forecast with 1-sigma confidence bounds.
 */
export function trainAndForecastStock(dailySeries, livePrice, { horizon = 14, lambda = 0.8 } = {}) {
  const prices = dailySeries.map((d) => d.price);
  if (Number.isFinite(livePrice) && prices.length > 0) {
    prices[prices.length - 1] = livePrice;
  }

  const forwardStep = 5;
  const startIdx = 20;
  const endIdx = prices.length - 1 - forwardStep;

  const samplesX = [];
  const samplesY = [];
  for (let i = startIdx; i <= endIdx; i += 1) {
    const feat = extractFeaturesAt(prices, i);
    const fwdRet = (prices[i + forwardStep] - prices[i]) / prices[i];
    samplesX.push(feat.vector);
    samplesY.push(fwdRet);
  }

  // Chronological 80/20 walk-forward validation
  const splitIdx = Math.max(10, Math.floor(samplesX.length * 0.8));
  const trainX = samplesX.slice(0, splitIdx);
  const trainY = samplesY.slice(0, splitIdx);
  const testX = samplesX.slice(splitIdx);
  const testY = samplesY.slice(splitIdx);

  const valWeights = fitRidgeRegression(trainX, trainY, lambda);

  let hits = 0;
  let sqErrSum = 0;
  const residuals = [];
  for (let i = 0; i < testX.length; i += 1) {
    const pred = predictRow(valWeights, testX[i]);
    const actual = testY[i];
    if ((pred >= 0 && actual >= 0) || (pred < 0 && actual < 0)) {
      hits += 1;
    }
    const err = actual - pred;
    sqErrSum += err * err;
    residuals.push(err);
  }

  const directionalAccuracyPct =
    testX.length > 0 ? Number(((hits / testX.length) * 100).toFixed(1)) : 50;
  const rmsePct =
    testX.length > 0 ? Number((Math.sqrt(sqErrSum / testX.length) * 100).toFixed(2)) : 2.5;
  const residualStd = Math.max(0.012, stdDev(residuals));

  // Refit on full available history for live forward inference
  const fullWeights = fitRidgeRegression(samplesX, samplesY, lambda);
  const latestFeat = extractFeaturesAt(prices, prices.length - 1);
  const rawPred5d = predictRow(fullWeights, latestFeat.vector);
  const clampedPred5d = Math.max(-0.12, Math.min(0.12, rawPred5d));

  // Iterative 14-day forecast path
  const workingPrices = [...prices];
  const currentPrice = workingPrices[workingPrices.length - 1];
  const forecastPoints = [];

  for (let day = 1; day <= horizon; day += 1) {
    const feat = extractFeaturesAt(workingPrices, workingPrices.length - 1);
    const pred5d = Math.max(-0.12, Math.min(0.12, predictRow(fullWeights, feat.vector)));
    const dailyStepRet = pred5d / forwardStep;
    const nextPrice = Math.max(10, workingPrices[workingPrices.length - 1] * (1 + dailyStepRet));
    workingPrices.push(nextPrice);

    const bandHalf = nextPrice * residualStd * Math.sqrt(day / forwardStep);
    forecastPoints.push({
      label: `+${day}D`,
      actual: null,
      predicted: Number(nextPrice.toFixed(2)),
      upper: Number((nextPrice + bandHalf).toFixed(2)),
      lower: Number(Math.max(10, nextPrice - bandHalf).toFixed(2)),
    });
  }

  // Last 20 historical points + seamless bridge to forecast
  const historyTail = dailySeries.slice(-20).map((pt, idx, arr) => {
    const isLast = idx === arr.length - 1;
    const val = isLast ? currentPrice : pt.price;
    return {
      label: pt.label,
      actual: Number(val.toFixed(2)),
      predicted: isLast ? Number(val.toFixed(2)) : null,
      upper: isLast ? Number(val.toFixed(2)) : null,
      lower: isLast ? Number(val.toFixed(2)) : null,
    };
  });

  const chartSeries = [...historyTail, ...forecastPoints];
  const projected14dPrice = forecastPoints[forecastPoints.length - 1]?.predicted ?? currentPrice;
  const projected14dPct =
    currentPrice > 0 ? ((projected14dPrice - currentPrice) / currentPrice) * 100 : 0;
  const predicted5dPct = clampedPred5d * 100;

  let signal = 'Neutral';
  if (predicted5dPct >= 0.45) signal = 'Bullish';
  else if (predicted5dPct <= -0.45) signal = 'Bearish';

  const featureImpacts = FEATURE_META.map((meta, idx) => {
    const featVal = latestFeat.vector[idx + 1];
    const weight = fullWeights[idx + 1];
    return {
      name: meta.name,
      weight: Number(weight.toFixed(3)),
      contributionPct: Number((featVal * weight * 100).toFixed(2)),
    };
  }).sort((a, b) => Math.abs(b.contributionPct) - Math.abs(a.contributionPct));

  return {
    signal,
    predicted5dPct: Number(predicted5dPct.toFixed(2)),
    projected14dPrice,
    projected14dPct: Number(projected14dPct.toFixed(2)),
    directionalAccuracyPct,
    rmsePct,
    trainCount: trainX.length,
    testCount: testX.length,
    rsi14: Number(latestFeat.rsi14.toFixed(1)),
    featureImpacts,
    chartSeries,
  };
}
