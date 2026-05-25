const express = require('express');
const cors = require('cors');
const path = require('path');
const { QuantumState, simulateTeleportation, createBellPair, calculateEntanglement } = require('./quantum');
const { 
  saveTeleportRecord, 
  getTeleportHistory, 
  saveQuantumState, 
  getQuantumStates, 
  getDensityMatrixAnalysis,
  saveFidelityTimeSeries,
  getFidelityTimeSeries,
  getFidelityStatistics
} = require('./database');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

app.post('/api/teleport', async (req, res) => {
  try {
    const { 
      alpha, 
      betaReal, 
      betaImag,
      entanglementDegree,
      noiseParams,
      channelNoise
    } = req.body;
    
    const initialState = new QuantumState(
      alpha !== undefined ? alpha : 1,
      betaReal !== undefined ? betaReal : 0,
      betaImag !== undefined ? betaImag : 0
    );

    const options = {
      entanglementDegree: entanglementDegree !== undefined ? entanglementDegree : 1.0,
      noiseParams: noiseParams || {},
      channelNoise: channelNoise || {}
    };

    const result = simulateTeleportation(initialState, options);

    const initialDM = result.initialDensityMatrix || initialState.toDensityMatrix();
    const finalDM = result.finalDensityMatrix;

    const savedRecord = await saveTeleportRecord({
      initialAlpha: result.initialState.alpha,
      initialBetaReal: result.initialState.betaReal,
      initialBetaImag: result.initialState.betaImag,
      measurementResult: result.measurement.classicalBits,
      finalAlpha: result.finalState.alpha,
      finalBetaReal: result.finalState.betaReal,
      finalBetaImag: result.finalState.betaImag,
      fidelity: result.fidelity,
      entanglementDegree: result.entanglementDegree,
      teleportationSuccessful: result.teleportationSuccessful,
      failureReason: result.failureReason,
      rho00: initialDM.rho00,
      rho01Real: initialDM.rho01Real,
      rho01Imag: initialDM.rho01Imag,
      rho10Real: initialDM.rho10Real,
      rho10Imag: initialDM.rho10Imag,
      rho11: initialDM.rho11,
      finalRho00: finalDM.rho00,
      finalRho01Real: finalDM.rho01Real,
      finalRho01Imag: finalDM.rho01Imag,
      finalRho10Real: finalDM.rho10Real,
      finalRho10Imag: finalDM.rho10Imag,
      finalRho11: finalDM.rho11,
      noiseAmplitudeDamping: result.noiseParams.amplitudeDamping || 0,
      noisePhaseDamping: result.noiseParams.phaseDamping || 0,
      noiseDepolarizing: result.noiseParams.depolarizing || 0,
      channelAmplitudeDamping: result.channelNoise.amplitudeDamping || 0,
      channelPhaseDamping: result.channelNoise.phaseDamping || 0,
      channelDepolarizing: result.channelNoise.depolarizing || 0
    });

    const timeSeries = result.circuitSteps ? result.circuitSteps.map((step, idx) => ({
      fidelity: step.fidelity || (idx === 0 ? 1.0 : result.fidelity),
      alpha: step.after ? step.after.alpha : (step.before ? step.before.alpha : initialState.alpha),
      betaReal: step.after ? step.after.betaReal : (step.before ? step.before.betaReal : initialState.betaReal),
      betaImag: step.after ? step.after.betaImag : (step.before ? step.before.betaImag : initialState.betaImag),
      stepType: step.step
    })) : [
      { fidelity: 1.0, alpha: initialState.alpha, betaReal: initialState.betaReal, betaImag: initialState.betaImag, stepType: 'initial' },
      { fidelity: result.fidelity, alpha: result.finalState.alpha, betaReal: result.finalState.betaReal, betaImag: result.finalState.betaImag, stepType: 'final' }
    ];
    
    await saveFidelityTimeSeries(savedRecord.id, timeSeries);

    res.json({ ...result, recordId: savedRecord.id, timeSeries });
  } catch (error) {
    console.error('Teleportation error:', error);
    res.status(500).json({ error: 'Teleportation simulation failed', details: error.message });
  }
});

app.get('/api/history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const history = await getTeleportHistory(limit);
    res.json(history);
  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

app.get('/api/density-analysis', async (req, res) => {
  try {
    const analysis = await getDensityMatrixAnalysis();
    res.json(analysis);
  } catch (error) {
    console.error('Density matrix analysis error:', error);
    res.status(500).json({ error: 'Failed to fetch density matrix analysis' });
  }
});

app.post('/api/state', async (req, res) => {
  try {
    const { stateType, alpha, betaReal, betaImag, description } = req.body;
    const state = new QuantumState(alpha, betaReal, betaImag);
    const densityMatrix = state.toDensityMatrix();
    
    const result = await saveQuantumState({
      stateType,
      alpha,
      betaReal,
      betaImag,
      description,
      rho00: densityMatrix.rho00,
      rho01Real: densityMatrix.rho01Real,
      rho01Imag: densityMatrix.rho01Imag,
      rho10Real: densityMatrix.rho10Real,
      rho10Imag: densityMatrix.rho10Imag,
      rho11: densityMatrix.rho11
    });
    res.json(result);
  } catch (error) {
    console.error('Save state error:', error);
    res.status(500).json({ error: 'Failed to save quantum state' });
  }
});

app.get('/api/states', async (req, res) => {
  try {
    const states = await getQuantumStates();
    res.json(states);
  } catch (error) {
    console.error('Get states error:', error);
    res.status(500).json({ error: 'Failed to fetch quantum states' });
  }
});

app.get('/api/bell-pair', (req, res) => {
  const entanglementDegree = parseFloat(req.query.entanglement) || 1.0;
  const bellState = createBellPair(entanglementDegree);
  const entanglement = calculateEntanglement(bellState);
  res.json({
    amplitudes: bellState.amplitudes,
    entanglement: entanglement
  });
});

app.post('/api/measure', (req, res) => {
  try {
    const { alpha, betaReal, betaImag } = req.body;
    const state = new QuantumState(
      alpha !== undefined ? alpha : 1,
      betaReal !== undefined ? betaReal : 0,
      betaImag !== undefined ? betaImag : 0
    );
    const densityMatrix = state.toDensityMatrix();
    const result = state.measure();
    res.json({
      measurement: result,
      state: state.toJSON(),
      densityMatrix: densityMatrix
    });
  } catch (error) {
    console.error('Measurement error:', error);
    res.status(500).json({ error: 'Measurement failed' });
  }
});

app.post('/api/calculate-entanglement', (req, res) => {
  try {
    const { amplitudes } = req.body;
    if (!amplitudes || amplitudes.length !== 4) {
      return res.status(400).json({ error: 'Invalid amplitudes' });
    }
    
    const twoQubitState = {
      amplitudes: amplitudes.map(a => ({ real: a.real || a, imag: a.imag || 0 }))
    };
    
    const entanglement = calculateEntanglement(twoQubitState);
    res.json({ entanglement });
  } catch (error) {
    console.error('Entanglement calculation error:', error);
    res.status(500).json({ error: 'Failed to calculate entanglement' });
  }
});

app.get('/api/fidelity-time-series/:recordId', async (req, res) => {
  try {
    const recordId = parseInt(req.params.recordId);
    const timeSeries = await getFidelityTimeSeries(recordId);
    res.json(timeSeries);
  } catch (error) {
    console.error('Fidelity time series error:', error);
    res.status(500).json({ error: 'Failed to fetch fidelity time series' });
  }
});

app.get('/api/fidelity-statistics', async (req, res) => {
  try {
    const statistics = await getFidelityStatistics();
    res.json(statistics);
  } catch (error) {
    console.error('Fidelity statistics error:', error);
    res.status(500).json({ error: 'Failed to fetch fidelity statistics' });
  }
});

app.listen(PORT, () => {
  console.log(`Quantum Teleportation Server running on http://localhost:${PORT}`);
});
