class Complex {
  constructor(real = 0, imag = 0) {
    this.real = real;
    this.imag = imag;
  }

  static add(a, b) {
    return new Complex(a.real + b.real, a.imag + b.imag);
  }

  static multiply(a, b) {
    return new Complex(
      a.real * b.real - a.imag * b.imag,
      a.real * b.imag + a.imag * b.real
    );
  }

  static multiplyScalar(c, scalar) {
    return new Complex(c.real * scalar, c.imag * scalar);
  }

  static conjugate(c) {
    return new Complex(c.real, -c.imag);
  }

  magnitudeSquared() {
    return this.real * this.real + this.imag * this.imag;
  }

  magnitude() {
    return Math.sqrt(this.magnitudeSquared());
  }

  clone() {
    return new Complex(this.real, this.imag);
  }

  toString() {
    if (Math.abs(this.imag) < 1e-10) {
      return `${this.real.toFixed(4)}`;
    }
    if (Math.abs(this.real) < 1e-10) {
      return `${this.imag.toFixed(4)}i`;
    }
    const sign = this.imag >= 0 ? '+' : '-';
    return `${this.real.toFixed(4)}${sign}${Math.abs(this.imag).toFixed(4)}i`;
  }
}

class SingleQubitState {
  constructor(alpha = new Complex(1, 0), beta = new Complex(0, 0)) {
    this.alpha = alpha.clone();
    this.beta = beta.clone();
    this.normalize();
  }

  static fromNumbers(alphaReal, betaReal, betaImag = 0) {
    return new SingleQubitState(
      new Complex(alphaReal, 0),
      new Complex(betaReal, betaImag)
    );
  }

  normalize() {
    const norm = Math.sqrt(
      this.alpha.magnitudeSquared() + this.beta.magnitudeSquared()
    );
    if (norm > 0) {
      this.alpha = Complex.multiplyScalar(this.alpha, 1 / norm);
      this.beta = Complex.multiplyScalar(this.beta, 1 / norm);
    }
  }

  getProbability0() {
    return this.alpha.magnitudeSquared();
  }

  getProbability1() {
    return this.beta.magnitudeSquared();
  }

  measure() {
    const p0 = this.getProbability0();
    const result = Math.random() < p0 ? 0 : 1;
    if (result === 0) {
      this.alpha = new Complex(1, 0);
      this.beta = new Complex(0, 0);
    } else {
      this.alpha = new Complex(0, 0);
      this.beta = new Complex(1, 0);
    }
    return result;
  }

  toDensityMatrix() {
    const alphaConj = Complex.conjugate(this.alpha);
    const betaConj = Complex.conjugate(this.beta);
    
    return {
      rho00: Complex.multiply(this.alpha, alphaConj).real,
      rho01: Complex.multiply(this.alpha, betaConj),
      rho10: Complex.multiply(this.beta, alphaConj),
      rho11: Complex.multiply(this.beta, betaConj).real
    };
  }

  fidelityWith(other) {
    const overlapReal = this.alpha.real * other.alpha.real + 
                         this.alpha.imag * other.alpha.imag +
                         this.beta.real * other.beta.real + 
                         this.beta.imag * other.beta.imag;
    const overlapImag = this.alpha.real * other.alpha.imag - 
                         this.alpha.imag * other.alpha.real +
                         this.beta.real * other.beta.imag - 
                         this.beta.imag * other.beta.real;
    return overlapReal * overlapReal + overlapImag * overlapImag;
  }

  clone() {
    return new SingleQubitState(this.alpha, this.beta);
  }

  toJSON() {
    return {
      alpha: { real: this.alpha.real, imag: this.alpha.imag },
      beta: { real: this.beta.real, imag: this.beta.imag },
      prob0: this.getProbability0(),
      prob1: this.getProbability1()
    };
  }
}

class TwoQubitState {
  constructor() {
    this.amplitudes = [
      new Complex(1, 0),
      new Complex(0, 0),
      new Complex(0, 0),
      new Complex(0, 0)
    ];
  }

  static fromAmplitudes(amps) {
    const state = new TwoQubitState();
    state.amplitudes = amps.map(a => new Complex(a.real || a, a.imag || 0));
    state.normalize();
    return state;
  }

  normalize() {
    let norm = 0;
    for (const amp of this.amplitudes) {
      norm += amp.magnitudeSquared();
    }
    norm = Math.sqrt(norm);
    if (norm > 0) {
      this.amplitudes = this.amplitudes.map(a => Complex.multiplyScalar(a, 1 / norm));
    }
  }

  getAmplitude(index) {
    return this.amplitudes[index].clone();
  }

  setAmplitude(index, real, imag = 0) {
    this.amplitudes[index] = new Complex(real, imag);
  }

  calculateEntanglement() {
    const a = this.amplitudes[0].real;
    const b = this.amplitudes[1].real;
    const c = this.amplitudes[2].real;
    const d = this.amplitudes[3].real;
    
    const det = a * d - b * c;
    const concurrence = 2 * Math.abs(det);
    
    return Math.min(1, Math.max(0, concurrence));
  }

  clone() {
    const newState = new TwoQubitState();
    newState.amplitudes = this.amplitudes.map(a => a.clone());
    return newState;
  }
}

class QuantumGate {
  constructor(name) {
    this.name = name;
  }

  apply(state) {
    throw new Error('apply() must be implemented by subclasses');
  }
}

class HadamardGate extends QuantumGate {
  constructor() {
    super('Hadamard');
  }

  apply(state) {
    const H = Math.SQRT1_2;
    const newAlpha = Complex.add(
      Complex.multiplyScalar(state.alpha, H),
      Complex.multiplyScalar(state.beta, H)
    );
    const newBeta = Complex.add(
      Complex.multiplyScalar(state.alpha, H),
      Complex.multiplyScalar(state.beta, -H)
    );
    return new SingleQubitState(newAlpha, newBeta);
  }
}

class PauliXGate extends QuantumGate {
  constructor() {
    super('Pauli-X');
  }

  apply(state) {
    return new SingleQubitState(state.beta.clone(), state.alpha.clone());
  }
}

class PauliYGate extends QuantumGate {
  constructor() {
    super('Pauli-Y');
  }

  apply(state) {
    const newAlpha = new Complex(state.beta.imag, -state.beta.real);
    const newBeta = new Complex(-state.alpha.imag, state.alpha.real);
    return new SingleQubitState(newAlpha, newBeta);
  }
}

class PauliZGate extends QuantumGate {
  constructor() {
    super('Pauli-Z');
  }

  apply(state) {
    const newBeta = Complex.multiplyScalar(state.beta, -1);
    return new SingleQubitState(state.alpha.clone(), newBeta);
  }
}

class CN0TGate extends QuantumGate {
  constructor() {
    super('CNOT');
  }

  apply(twoQubitState) {
    const result = twoQubitState.clone();
    const temp = result.amplitudes[3].clone();
    result.amplitudes[3] = result.amplitudes[2].clone();
    result.amplitudes[2] = temp;
    return result;
  }
}

class EntanglementPreparer extends QuantumGate {
  constructor(entanglementDegree = 1.0) {
    super('EntanglementPreparation');
    this.entanglementDegree = Math.max(0, Math.min(1, entanglementDegree));
  }

  apply() {
    const state = new TwoQubitState();
    
    const phiPlus = this.entanglementDegree * Math.SQRT1_2;
    const separable = Math.sqrt(1 - this.entanglementDegree * this.entanglementDegree) * 0.5;
    
    state.setAmplitude(0, phiPlus + separable, 0);
    state.setAmplitude(1, separable, 0);
    state.setAmplitude(2, separable, 0);
    state.setAmplitude(3, phiPlus + separable, 0);
    
    state.normalize();
    return state;
  }

  getSingleQubitPair() {
    const twoQubitState = this.apply();
    const amps = twoQubitState.amplitudes;
    
    const aliceAlpha = Math.sqrt(amps[0].real ** 2 + amps[1].real ** 2);
    const aliceBeta = Math.sqrt(amps[2].real ** 2 + amps[3].real ** 2);
    
    const bobAlpha = Math.sqrt(amps[0].real ** 2 + amps[2].real ** 2);
    const bobBeta = Math.sqrt(amps[1].real ** 2 + amps[3].real ** 2);
    
    const aliceQubit = SingleQubitState.fromNumbers(aliceAlpha, 0, aliceBeta);
    const bobQubit = SingleQubitState.fromNumbers(bobAlpha, 0, bobBeta);
    
    return {
      aliceQubit,
      bobQubit,
      twoQubitState,
      entanglement: twoQubitState.calculateEntanglement()
    };
  }
}

class BellStateMeasurement extends QuantumGate {
  constructor() {
    super('BellStateMeasurement');
  }

  apply(qubitA, qubitB) {
    const hadamard = new HadamardGate();
    const hA = hadamard.apply(qubitA);
    
    const combinedAmplitudes = [];
    for (let a = 0; a < 2; a++) {
      for (let b = 0; b < 2; b++) {
        const ampA = a === 0 ? hA.alpha : hA.beta;
        const ampB = b === 0 ? qubitB.alpha : qubitB.beta;
        const combined = Complex.multiply(ampA, ampB);
        combinedAmplitudes.push({ a, b, amplitude: combined });
      }
    }

    const probs = combinedAmplitudes.map(s => s.amplitude.magnitudeSquared());
    const totalProb = probs.reduce((a, b) => a + b, 0);
    const random = Math.random() * totalProb;
    
    let cumulative = 0;
    let resultIndex = 0;
    for (let i = 0; i < combinedAmplitudes.length; i++) {
      cumulative += probs[i];
      if (random < cumulative) {
        resultIndex = i;
        break;
      }
    }

    const result = combinedAmplitudes[resultIndex];
    const aPost = result.a === 0 ? new Complex(1, 0) : new Complex(0, 0);
    const bPost = result.b === 0 ? new Complex(1, 0) : new Complex(0, 0);
    
    return {
      classicalBits: (result.a << 1) | result.b,
      bitA: result.a,
      bitB: result.b,
      postMeasurementA: new SingleQubitState(aPost, new Complex(0, 0)),
      postMeasurementB: new SingleQubitState(bPost, new Complex(0, 0))
    };
  }
}

class UnitaryCorrector extends QuantumGate {
  constructor() {
    super('UnitaryCorrection');
    this.pauliX = new PauliXGate();
    this.pauliY = new PauliYGate();
    this.pauliZ = new PauliZGate();
  }

  apply(state, classicalBits) {
    switch (classicalBits) {
      case 0:
        return state.clone();
      case 1:
        return this.pauliX.apply(state);
      case 2:
        return this.pauliZ.apply(state);
      case 3:
        return this.pauliY.apply(state);
      default:
        return state.clone();
    }
  }
}

class NoiseChannel {
  constructor(name) {
    this.name = name;
  }

  apply(state, params = {}) {
    throw new Error('apply() must be implemented by subclasses');
  }
}

class AmplitudeDampingChannel extends NoiseChannel {
  constructor() {
    super('AmplitudeDamping');
  }

  apply(state, params = {}) {
    const gamma = params.gamma || 0;
    if (gamma <= 0) return state.clone();
    
    const p1 = state.getProbability1();
    const result = state.clone();
    
    result.alpha = Complex.multiplyScalar(result.alpha, Math.sqrt(1 - gamma));
    result.beta = Complex.multiplyScalar(result.beta, Math.sqrt(1 - gamma));
    result.normalize();
    
    if (Math.random() < gamma * p1) {
      return SingleQubitState.fromNumbers(1, 0, 0);
    }
    
    return result;
  }
}

class PhaseDampingChannel extends NoiseChannel {
  constructor() {
    super('PhaseDamping');
  }

  apply(state, params = {}) {
    const lambda = params.lambda || 0;
    if (lambda <= 0) return state.clone();
    
    const result = state.clone();
    const cos = Math.sqrt(1 - lambda);
    const sin = Math.sqrt(lambda);
    
    const newBetaReal = result.beta.real * cos - result.beta.imag * sin;
    const newBetaImag = result.beta.real * sin + result.beta.imag * cos;
    result.beta = new Complex(newBetaReal, newBetaImag);
    
    return result;
  }
}

class DepolarizingChannel extends NoiseChannel {
  constructor() {
    super('Depolarizing');
  }

  apply(state, params = {}) {
    const p = params.p || 0;
    if (p <= 0) return state.clone();
    
    if (Math.random() < p) {
      const axis = Math.floor(Math.random() * 3);
      const pauliX = new PauliXGate();
      const pauliY = new PauliYGate();
      const pauliZ = new PauliZGate();
      
      switch (axis) {
        case 0: return pauliX.apply(state);
        case 1: return pauliY.apply(state);
        case 2: return pauliZ.apply(state);
        default: return state.clone();
      }
    }
    
    return state.clone();
  }
}

class DephasingChannel extends NoiseChannel {
  constructor() {
    super('Dephasing');
  }

  apply(state, params = {}) {
    const gamma = params.gamma || 0;
    if (gamma <= 0) return state.clone();
    
    const phase = (Math.random() - 0.5) * 2 * Math.PI * gamma;
    const cos = Math.cos(phase);
    const sin = Math.sin(phase);
    
    const result = state.clone();
    const newBetaReal = result.beta.real * cos - result.beta.imag * sin;
    const newBetaImag = result.beta.real * sin + result.beta.imag * cos;
    result.beta = new Complex(newBetaReal, newBetaImag);
    
    return result;
  }
}

class ThermalRelaxationChannel extends NoiseChannel {
  constructor() {
    super('ThermalRelaxation');
  }

  apply(state, params = {}) {
    const { T1 = 1, T2 = 1, time = 0.1, temperature = 0 } = params;
    
    if (time <= 0 || T1 <= 0) return state.clone();
    
    const gamma1 = 1 - Math.exp(-time / T1);
    const gamma2 = 1 - Math.exp(-time / T2);
    
    const p1 = state.getProbability1();
    const result = state.clone();
    
    if (temperature === 0) {
      if (Math.random() < gamma1 * p1) {
        return SingleQubitState.fromNumbers(1, 0, 0);
      }
    }
    
    const phaseDamping = Math.sqrt(1 - gamma2);
    result.beta = Complex.multiplyScalar(result.beta, phaseDamping);
    result.normalize();
    
    return result;
  }
}

class CombinedNoiseChannel extends NoiseChannel {
  constructor() {
    super('CombinedNoise');
    this.amplitudeDamping = new AmplitudeDampingChannel();
    this.phaseDamping = new PhaseDampingChannel();
    this.depolarizing = new DepolarizingChannel();
    this.dephasing = new DephasingChannel();
    this.thermalRelaxation = new ThermalRelaxationChannel();
  }

  apply(state, params = {}) {
    let result = state.clone();
    
    if (params.amplitudeDamping > 0) {
      result = this.amplitudeDamping.apply(result, { gamma: params.amplitudeDamping });
    }
    
    if (params.phaseDamping > 0) {
      result = this.phaseDamping.apply(result, { lambda: params.phaseDamping });
    }
    
    if (params.depolarizing > 0) {
      result = this.depolarizing.apply(result, { p: params.depolarizing });
    }
    
    if (params.dephasing > 0) {
      result = this.dephasing.apply(result, { gamma: params.dephasing });
    }
    
    if (params.thermalRelaxation) {
      result = this.thermalRelaxation.apply(result, params.thermalRelaxation);
    }
    
    return result;
  }
}

function createQuantumCircuit() {
  const hadamard = new HadamardGate();
  const pauliX = new PauliXGate();
  const pauliY = new PauliYGate();
  const pauliZ = new PauliZGate();
  const cnot = new CN0TGate();
  const entanglementPreparer = new EntanglementPreparer();
  const bellMeasurement = new BellStateMeasurement();
  const unitaryCorrector = new UnitaryCorrector();
  const noiseChannel = new CombinedNoiseChannel();
  
  return {
    gates: {
      hadamard,
      pauliX,
      pauliY,
      pauliZ,
      cnot
    },
    operations: {
      prepareEntanglement: (degree) => {
        const preparer = new EntanglementPreparer(degree);
        return preparer.getSingleQubitPair();
      },
      bellMeasurement: (q1, q2) => bellMeasurement.apply(q1, q2),
      unitaryCorrection: (q, bits) => unitaryCorrector.apply(q, bits),
      applyNoise: (q, params) => noiseChannel.apply(q, params)
    }
  };
}

module.exports = {
  Complex,
  SingleQubitState,
  TwoQubitState,
  QuantumGate,
  HadamardGate,
  PauliXGate,
  PauliYGate,
  PauliZGate,
  CN0TGate,
  EntanglementPreparer,
  BellStateMeasurement,
  UnitaryCorrector,
  NoiseChannel,
  AmplitudeDampingChannel,
  PhaseDampingChannel,
  DepolarizingChannel,
  DephasingChannel,
  ThermalRelaxationChannel,
  CombinedNoiseChannel,
  createQuantumCircuit
};
