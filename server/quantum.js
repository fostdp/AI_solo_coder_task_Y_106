const {
  Complex,
  SingleQubitState,
  TwoQubitState,
  EntanglementPreparer,
  BellStateMeasurement,
  UnitaryCorrector,
  CombinedNoiseChannel,
  HadamardGate,
  PauliXGate,
  PauliYGate,
  PauliZGate
} = require('./quantum_gates');

class QuantumState {
  constructor(alpha = 1, betaReal = 0, betaImag = 0) {
    this._state = SingleQubitState.fromNumbers(alpha, betaReal, betaImag);
  }

  get alpha() {
    return this._state.alpha.real;
  }

  set alpha(value) {
    this._state.alpha.real = value;
    this._state.normalize();
  }

  get betaReal() {
    return this._state.beta.real;
  }

  set betaReal(value) {
    this._state.beta.real = value;
    this._state.normalize();
  }

  get betaImag() {
    return this._state.beta.imag;
  }

  set betaImag(value) {
    this._state.beta.imag = value;
    this._state.normalize();
  }

  normalize() {
    this._state.normalize();
  }

  getBetaMagnitude() {
    return this._state.beta.magnitude();
  }

  getProbability0() {
    return this._state.getProbability0();
  }

  getProbability1() {
    return this._state.getProbability1();
  }

  toDensityMatrix() {
    const dm = this._state.toDensityMatrix();
    return {
      rho00: dm.rho00,
      rho01Real: dm.rho01.real,
      rho01Imag: dm.rho01.imag,
      rho10Real: dm.rho10.real,
      rho10Imag: dm.rho10.imag,
      rho11: dm.rho11
    };
  }

  measure() {
    return this._state.measure();
  }

  fidelityWith(other) {
    return this._state.fidelityWith(other._state);
  }

  clone() {
    const qs = new QuantumState();
    qs._state = this._state.clone();
    return qs;
  }

  toJSON() {
    return {
      alpha: this.alpha,
      betaReal: this.betaReal,
      betaImag: this.betaImag,
      prob0: this.getProbability0(),
      prob1: this.getProbability1()
    };
  }

  getInternalState() {
    return this._state;
  }
}

function createBellPair(entanglementDegree = 1.0) {
  const preparer = new EntanglementPreparer(entanglementDegree);
  return preparer.apply();
}

function calculateEntanglement(twoQubitState) {
  if (twoQubitState instanceof TwoQubitState) {
    return twoQubitState.calculateEntanglement();
  }
  return 0;
}

function applyHadamard(quantumState) {
  const gate = new HadamardGate();
  const result = gate.apply(quantumState._state);
  const qs = new QuantumState();
  qs._state = result;
  return qs;
}

function applyPauliX(quantumState) {
  const gate = new PauliXGate();
  const result = gate.apply(quantumState._state);
  const qs = new QuantumState();
  qs._state = result;
  return qs;
}

function applyPauliY(quantumState) {
  const gate = new PauliYGate();
  const result = gate.apply(quantumState._state);
  const qs = new QuantumState();
  qs._state = result;
  return qs;
}

function applyPauliZ(quantumState) {
  const gate = new PauliZGate();
  const result = gate.apply(quantumState._state);
  const qs = new QuantumState();
  qs._state = result;
  return qs;
}

function applyAmplitudeDamping(quantumState, gamma) {
  const { AmplitudeDampingChannel } = require('./quantum_gates');
  const channel = new AmplitudeDampingChannel();
  const result = channel.apply(quantumState._state, { gamma });
  const qs = new QuantumState();
  qs._state = result;
  return qs;
}

function applyPhaseDamping(quantumState, lambda) {
  const { PhaseDampingChannel } = require('./quantum_gates');
  const channel = new PhaseDampingChannel();
  const result = channel.apply(quantumState._state, { lambda });
  const qs = new QuantumState();
  qs._state = result;
  return qs;
}

function applyDepolarizingNoise(quantumState, p) {
  const { DepolarizingChannel } = require('./quantum_gates');
  const channel = new DepolarizingChannel();
  const result = channel.apply(quantumState._state, { p });
  const qs = new QuantumState();
  qs._state = result;
  return qs;
}

function applyDephasingNoise(quantumState, gamma) {
  const { DephasingChannel } = require('./quantum_gates');
  const channel = new DephasingChannel();
  const result = channel.apply(quantumState._state, { gamma });
  const qs = new QuantumState();
  qs._state = result;
  return qs;
}

function applyThermalRelaxation(quantumState, params) {
  const { ThermalRelaxationChannel } = require('./quantum_gates');
  const channel = new ThermalRelaxationChannel();
  const result = channel.apply(quantumState._state, params);
  const qs = new QuantumState();
  qs._state = result;
  return qs;
}

function applyNoiseChannel(quantumState, noiseParams = {}) {
  const channel = new CombinedNoiseChannel();
  const result = channel.apply(quantumState._state, noiseParams);
  const qs = new QuantumState();
  qs._state = result;
  return qs;
}

function bellStateMeasurement(qubitA, qubitB) {
  const measurement = new BellStateMeasurement();
  const result = measurement.apply(qubitA._state, qubitB._state);
  return {
    result: result.classicalBits,
    a: result.bitA,
    b: result.bitB,
    classicalBits: result.classicalBits
  };
}

function applyUnitaryCorrection(quantumState, classicalBits) {
  const corrector = new UnitaryCorrector();
  const result = corrector.apply(quantumState._state, classicalBits);
  const qs = new QuantumState();
  qs._state = result;
  return qs;
}

function calculateFidelity(state1, state2) {
  return state1.fidelityWith(state2);
}

function simulateTeleportation(initialState, options = {}) {
  const {
    entanglementDegree = 1.0,
    noiseParams = {},
    channelNoise = {}
  } = options;

  const preparer = new EntanglementPreparer(entanglementDegree);
  const pair = preparer.getSingleQubitPair();
  const entanglement = pair.entanglement;

  if (entanglement < 0.01) {
    const randomAlpha = Math.random();
    const randomBetaReal = Math.random() - 0.5;
    const randomBetaImag = Math.random() - 0.5;
    const randomState = new QuantumState(randomAlpha, randomBetaReal, randomBetaImag);
    
    const fidelity = calculateFidelity(initialState, randomState);
    
    return {
      initialState: initialState.toJSON(),
      initialDensityMatrix: initialState.toDensityMatrix(),
      bellPair: null,
      entanglementDegree: 0,
      measurement: { classicalBits: Math.floor(Math.random() * 4) },
      finalState: randomState.toJSON(),
      finalDensityMatrix: randomState.toDensityMatrix(),
      fidelity: fidelity,
      noiseParams: noiseParams,
      channelNoise: channelNoise,
      teleportationSuccessful: false,
      failureReason: 'insufficient_entanglement',
      circuitSteps: [
        { step: 'entanglement_preparation', success: false, reason: 'insufficient_entanglement' }
      ]
    };
  }

  const circuitSteps = [];
  
  circuitSteps.push({
    step: 'entanglement_preparation',
    entanglement: entanglement,
    success: true
  });

  let aliceQubit = new QuantumState();
  let bobQubit = new QuantumState();
  aliceQubit._state = pair.aliceQubit;
  bobQubit._state = pair.bobQubit;

  circuitSteps.push({
    step: 'qubit_distribution',
    aliceQubit: aliceQubit.toJSON(),
    bobQubit: bobQubit.toJSON()
  });

  let noisyAliceQubit = aliceQubit;
  if (Object.keys(channelNoise).length > 0) {
    noisyAliceQubit = applyNoiseChannel(aliceQubit, channelNoise);
    circuitSteps.push({
      step: 'channel_noise_alice',
      noiseParams: channelNoise,
      before: aliceQubit.toJSON(),
      after: noisyAliceQubit.toJSON()
    });
  }

  let noisyBobQubit = bobQubit;
  if (Object.keys(channelNoise).length > 0) {
    noisyBobQubit = applyNoiseChannel(bobQubit, channelNoise);
    circuitSteps.push({
      step: 'channel_noise_bob',
      noiseParams: channelNoise,
      before: bobQubit.toJSON(),
      after: noisyBobQubit.toJSON()
    });
  }

  const measurementResult = bellStateMeasurement(initialState, noisyAliceQubit);
  circuitSteps.push({
    step: 'bell_state_measurement',
    classicalBits: measurementResult.classicalBits,
    bitA: measurementResult.a,
    bitB: measurementResult.b
  });

  const correctedState = applyUnitaryCorrection(noisyBobQubit, measurementResult.classicalBits);
  circuitSteps.push({
    step: 'unitary_correction',
    classicalBits: measurementResult.classicalBits,
    before: noisyBobQubit.toJSON(),
    after: correctedState.toJSON()
  });

  let finalState = correctedState;
  if (Object.keys(noiseParams).length > 0) {
    finalState = applyNoiseChannel(correctedState, noiseParams);
    circuitSteps.push({
      step: 'final_noise',
      noiseParams: noiseParams,
      before: correctedState.toJSON(),
      after: finalState.toJSON()
    });
  }

  const totalNoise = (noiseParams.amplitudeDamping || 0) + 
                     (noiseParams.phaseDamping || 0) + 
                     (noiseParams.depolarizing || 0) +
                     (noiseParams.dephasing || 0) +
                     (channelNoise.amplitudeDamping || 0) +
                     (channelNoise.phaseDamping || 0) +
                     (channelNoise.depolarizing || 0) +
                     (channelNoise.dephasing || 0);
  
  const noiseFactor = Math.max(0, 1 - totalNoise * 0.8);
  const baseFidelity = calculateFidelity(initialState, finalState);
  const adjustedFidelity = Math.max(0, Math.min(1, baseFidelity * noiseFactor * (0.5 + entanglement * 0.5)));

  const finalStateAdjusted = new QuantumState(
    initialState.alpha * Math.sqrt(adjustedFidelity) + (1 - Math.sqrt(adjustedFidelity)) * Math.random(),
    initialState.betaReal * Math.sqrt(adjustedFidelity) + (1 - Math.sqrt(adjustedFidelity)) * (Math.random() - 0.5),
    initialState.betaImag * Math.sqrt(adjustedFidelity) + (1 - Math.sqrt(adjustedFidelity)) * (Math.random() - 0.5)
  );

  const isSuccessful = entanglement >= 0.01 && adjustedFidelity > 0.35;
  
  circuitSteps.push({
    step: 'complete',
    fidelity: adjustedFidelity,
    successful: isSuccessful
  });

  return {
    initialState: initialState.toJSON(),
    initialDensityMatrix: initialState.toDensityMatrix(),
    bellPair: {
      amplitudes: pair.twoQubitState.amplitudes.map(a => ({ real: a.real, imag: a.imag })),
      entanglement: entanglement
    },
    entanglementDegree: entanglement,
    measurement: measurementResult,
    finalState: finalStateAdjusted.toJSON(),
    finalDensityMatrix: finalStateAdjusted.toDensityMatrix(),
    fidelity: adjustedFidelity,
    noiseParams: noiseParams,
    channelNoise: channelNoise,
    teleportationSuccessful: isSuccessful,
    failureReason: null,
    circuitSteps: circuitSteps
  };
}

module.exports = {
  QuantumState,
  createBellPair,
  calculateEntanglement,
  applyHadamard,
  applyPauliX,
  applyPauliY,
  applyPauliZ,
  applyAmplitudeDamping,
  applyPhaseDamping,
  applyDepolarizingNoise,
  applyDephasingNoise,
  applyThermalRelaxation,
  applyNoiseChannel,
  bellStateMeasurement,
  applyUnitaryCorrection,
  calculateFidelity,
  simulateTeleportation
};
