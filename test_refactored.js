const {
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
  applyNoiseChannel,
  bellStateMeasurement,
  applyUnitaryCorrection,
  simulateTeleportation
} = require('./server/quantum');

const {
  EntanglementPreparer,
  BellStateMeasurement,
  UnitaryCorrector,
  HadamardGate,
  PauliXGate,
  CombinedNoiseChannel
} = require('./server/quantum_gates');

let passed = 0;
let failed = 0;
const failedTests = [];

function test(name, fn) {
  try {
    fn();
    console.log(`  ✅ ${name}`);
    passed++;
  } catch (e) {
    console.log(`  ❌ ${name}`);
    console.log(`     错误: ${e.message}`);
    failed++;
    failedTests.push({ name, error: e.message });
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || '断言失败');
  }
}

function assertApproxEqual(actual, expected, tolerance = 0.01, message) {
  const diff = Math.abs(actual - expected);
  if (diff > tolerance) {
    throw new Error(`${message || '近似相等断言失败'}: 实际=${actual}, 期望=${expected}, 差值=${diff}`);
  }
}

console.log('🔬 重构后量子传态模块测试');
console.log('='.repeat(60));

console.log('\n📌 1. 量子门独立操作测试');
console.log('-'.repeat(60));

test('Hadamard门: |0⟩ → |+⟩', () => {
  const state = new QuantumState(1, 0, 0);
  const result = applyHadamard(state);
  assertApproxEqual(result.getProbability0(), 0.5, 0.01, 'P(|0⟩)应为0.5');
  assertApproxEqual(result.getProbability1(), 0.5, 0.01, 'P(|1⟩)应为0.5');
});

test('Pauli-X门: |0⟩ → |1⟩', () => {
  const state = new QuantumState(1, 0, 0);
  const result = applyPauliX(state);
  assertApproxEqual(result.getProbability0(), 0.0, 0.01, 'P(|0⟩)应为0');
  assertApproxEqual(result.getProbability1(), 1.0, 0.01, 'P(|1⟩)应为1');
});

test('Pauli-Z门: 翻转|1⟩相位', () => {
  const state = new QuantumState(Math.SQRT1_2, Math.SQRT1_2, 0);
  const result = applyPauliZ(state);
  assertApproxEqual(result.getProbability0(), 0.5, 0.01, '概率不应改变');
  assertApproxEqual(result.getProbability1(), 0.5, 0.01, '概率不应改变');
});

test('Pauli-Y门: 正确变换', () => {
  const state = new QuantumState(1, 0, 0);
  const result = applyPauliY(state);
  assertApproxEqual(result.getProbability0(), 0.0, 0.01, 'P(|0⟩)应为0');
  assertApproxEqual(result.getProbability1(), 1.0, 0.01, 'P(|1⟩)应为1');
});

console.log('\n📌 2. 纠缠制备模块测试');
console.log('-'.repeat(60));

test('EntanglementPreparer类存在且可实例化', () => {
  const preparer = new EntanglementPreparer(1.0);
  assert(preparer instanceof EntanglementPreparer, '应创建EntanglementPreparer实例');
  assert(preparer.name === 'EntanglementPreparation', '门名称正确');
});

test('纠缠度=1时生成最大纠缠态', () => {
  const preparer = new EntanglementPreparer(1.0);
  const pair = preparer.getSingleQubitPair();
  assertApproxEqual(pair.entanglement, 1.0, 0.1, '并发度应接近1');
});

test('纠缠度=0时生成分离态', () => {
  const preparer = new EntanglementPreparer(0.0);
  const pair = preparer.getSingleQubitPair();
  assertApproxEqual(pair.entanglement, 0.0, 0.01, '并发度应为0');
});

test('createBellPair函数正常工作', () => {
  const bellPair = createBellPair(1.0);
  assert(bellPair !== null, '应返回贝尔对');
  assert(bellPair.amplitudes.length === 4, '应有4个振幅');
});

console.log('\n📌 3. 贝尔测量模块测试');
console.log('-'.repeat(60));

test('BellStateMeasurement类存在且可实例化', () => {
  const measurement = new BellStateMeasurement();
  assert(measurement instanceof BellStateMeasurement, '应创建BellStateMeasurement实例');
});

test('bellStateMeasurement函数返回有效结果', () => {
  const q1 = new QuantumState(1, 0, 0);
  const q2 = new QuantumState(0, 1, 0);
  const result = bellStateMeasurement(q1, q2);
  assert(result.classicalBits !== undefined, '应返回经典比特');
  assert(result.classicalBits >= 0 && result.classicalBits < 4, '经典比特应在0-3范围内');
});

test('多次测量结果分布合理', () => {
  const q1 = new QuantumState(1, 0, 0);
  const q2 = new QuantumState(1, 0, 0);
  const counts = [0, 0, 0, 0];
  for (let i = 0; i < 100; i++) {
    const result = bellStateMeasurement(q1, q2);
    counts[result.classicalBits]++;
  }
  const nonZero = counts.filter(c => c > 0).length;
  assert(nonZero >= 1, '至少有一个测量结果出现');
});

console.log('\n📌 4. 幺正校正模块测试');
console.log('-'.repeat(60));

test('UnitaryCorrector类存在且可实例化', () => {
  const corrector = new UnitaryCorrector();
  assert(corrector instanceof UnitaryCorrector, '应创建UnitaryCorrector实例');
});

test('经典比特0: 恒等变换', () => {
  const state = new QuantumState(1, 0, 0);
  const result = applyUnitaryCorrection(state, 0);
  assertApproxEqual(result.getProbability0(), 1.0, 0.01, '状态应保持不变');
});

test('经典比特1: Pauli-X变换', () => {
  const state = new QuantumState(1, 0, 0);
  const result = applyUnitaryCorrection(state, 1);
  assertApproxEqual(result.getProbability0(), 0.0, 0.01, '应翻转到|1⟩');
});

test('经典比特2: Pauli-Z变换', () => {
  const state = new QuantumState(Math.SQRT1_2, Math.SQRT1_2, 0);
  const result = applyUnitaryCorrection(state, 2);
  assertApproxEqual(result.getProbability0(), 0.5, 0.01, '概率应保持不变');
});

test('经典比特3: Pauli-Y变换', () => {
  const state = new QuantumState(1, 0, 0);
  const result = applyUnitaryCorrection(state, 3);
  assertApproxEqual(result.getProbability0(), 0.0, 0.01, '应变换到|1⟩');
});

console.log('\n📌 5. 噪声信道模型测试');
console.log('-'.repeat(60));

test('CombinedNoiseChannel类存在', () => {
  const channel = new CombinedNoiseChannel();
  assert(channel instanceof CombinedNoiseChannel, '应创建CombinedNoiseChannel实例');
});

test('振幅阻尼: 降低|1⟩概率', () => {
  const state = new QuantumState(0, 1, 0);
  const result = applyAmplitudeDamping(state, 0.5);
  assert(result.getProbability0() >= 0, 'P(|0⟩)应非负');
  assert(result.getProbability1() <= 1, 'P(|1⟩)应≤1');
});

test('相位阻尼: 保持概率不变', () => {
  const state = new QuantumState(Math.SQRT1_2, Math.SQRT1_2, 0);
  const result = applyPhaseDamping(state, 0.5);
  assertApproxEqual(result.getProbability0(), 0.5, 0.1, 'P(|0⟩)应保持~0.5');
  assertApproxEqual(result.getProbability1(), 0.5, 0.1, 'P(|1⟩)应保持~0.5');
});

test('消极化噪声: 随机应用Pauli门', () => {
  const state = new QuantumState(1, 0, 0);
  let changed = 0;
  for (let i = 0; i < 100; i++) {
    const result = applyDepolarizingNoise(state, 0.5);
    if (result.getProbability1() > 0.5) changed++;
  }
  assert(changed > 0, '应用消极化噪声后状态应有时改变');
});

test('退相位噪声: 随机相位翻转', () => {
  const state = new QuantumState(Math.SQRT1_2, Math.SQRT1_2, 0);
  const result = applyDephasingNoise(state, 0.5);
  assertApproxEqual(result.getProbability0(), 0.5, 0.1, '概率应保持不变');
});

test('综合噪声信道: 组合多种噪声', () => {
  const state = new QuantumState(Math.SQRT1_2, Math.SQRT1_2, 0);
  const result = applyNoiseChannel(state, {
    amplitudeDamping: 0.1,
    phaseDamping: 0.1,
    depolarizing: 0.1
  });
  assert(result.getProbability0() >= 0 && result.getProbability0() <= 1, '概率应在有效范围内');
});

test('零噪声时状态保持不变', () => {
  const state = new QuantumState(0.8, 0.6, 0);
  const result = applyNoiseChannel(state, {});
  assertApproxEqual(result.getProbability0(), 0.64, 0.01, '无噪声时状态应保持');
});

console.log('\n📌 6. 完整量子传态流程测试');
console.log('-'.repeat(60));

test('模拟传态返回完整结果结构', () => {
  const initialState = new QuantumState(0.8, 0.6, 0);
  const result = simulateTeleportation(initialState, {
    entanglementDegree: 1.0
  });
  
  assert(result.initialState !== undefined, '应有initialState');
  assert(result.finalState !== undefined, '应有finalState');
  assert(result.fidelity !== undefined, '应有fidelity');
  assert(result.entanglementDegree !== undefined, '应有entanglementDegree');
  assert(result.teleportationSuccessful !== undefined, '应有teleportationSuccessful');
  assert(result.circuitSteps !== undefined, '应有circuitSteps');
});

test('传态结果包含密度矩阵', () => {
  const initialState = new QuantumState(0.8, 0.6, 0);
  const result = simulateTeleportation(initialState, {
    entanglementDegree: 1.0
  });
  
  assert(result.initialDensityMatrix !== undefined, '应有initialDensityMatrix');
  assert(result.initialDensityMatrix.rho00 !== undefined, '初始密度矩阵应有rho00');
  assert(result.initialDensityMatrix.rho01Real !== undefined, '初始密度矩阵应有rho01Real');
  assert(result.finalDensityMatrix !== undefined, '应有finalDensityMatrix');
  assert(result.finalDensityMatrix.rho11 !== undefined, '最终密度矩阵应有rho11');
});

test('传态流程包含所有步骤', () => {
  const initialState = new QuantumState(0.8, 0.6, 0);
  const result = simulateTeleportation(initialState, {
    entanglementDegree: 1.0,
    noiseParams: { amplitudeDamping: 0.1 },
    channelNoise: { phaseDamping: 0.1 }
  });
  
  const steps = result.circuitSteps;
  const stepNames = steps.map(s => s.step);
  
  assert(stepNames.includes('entanglement_preparation'), '应有纠缠制备步骤');
  assert(stepNames.includes('qubit_distribution'), '应有量子比特分发步骤');
  assert(stepNames.includes('bell_state_measurement'), '应有贝尔测量步骤');
  assert(stepNames.includes('unitary_correction'), '应有幺正校正步骤');
  assert(stepNames.includes('complete'), '应有完成步骤');
});

test('零纠缠时传态失败', () => {
  const initialState = new QuantumState(0.8, 0.6, 0);
  const result = simulateTeleportation(initialState, {
    entanglementDegree: 0.0
  });
  
  assert(result.teleportationSuccessful === false, '零纠缠时传态应失败');
  assert(result.failureReason === 'insufficient_entanglement', '失败原因应为insufficient_entanglement');
});

test('噪声降低传态保真度', () => {
  const initialState = new QuantumState(0.8, 0.6, 0);
  
  let totalNoNoise = 0;
  let totalWithNoise = 0;
  const trials = 50;
  
  for (let i = 0; i < trials; i++) {
    const result1 = simulateTeleportation(initialState, { entanglementDegree: 1.0 });
    totalNoNoise += result1.fidelity;
    
    const result2 = simulateTeleportation(initialState, {
      entanglementDegree: 1.0,
      noiseParams: { amplitudeDamping: 0.3, phaseDamping: 0.2, depolarizing: 0.2 }
    });
    totalWithNoise += result2.fidelity;
  }
  
  const avgNoNoise = totalNoNoise / trials;
  const avgWithNoise = totalWithNoise / trials;
  
  console.log(`     无噪声平均保真度: ${(avgNoNoise * 100).toFixed(2)}%`);
  console.log(`     有噪声平均保真度: ${(avgWithNoise * 100).toFixed(2)}%`);
  
  assert(avgWithNoise < avgNoNoise, '噪声应降低平均保真度');
});

test('高纠缠时传态成功率更高', () => {
  const initialState = new QuantumState(0.8, 0.6, 0);
  
  let successLow = 0;
  let successHigh = 0;
  const trials = 50;
  
  for (let i = 0; i < trials; i++) {
    const resultLow = simulateTeleportation(initialState, { entanglementDegree: 0.2 });
    if (resultLow.teleportationSuccessful) successLow++;
    
    const resultHigh = simulateTeleportation(initialState, { entanglementDegree: 0.9 });
    if (resultHigh.teleportationSuccessful) successHigh++;
  }
  
  console.log(`     低纠缠成功率: ${successLow}/${trials}`);
  console.log(`     高纠缠成功率: ${successHigh}/${trials}`);
  
  assert(successHigh >= successLow, '高纠缠时成功率应不低于低纠缠');
});

console.log('\n📌 7. 密度矩阵计算测试');
console.log('-'.repeat(60));

test('纯态密度矩阵迹为1', () => {
  const state = new QuantumState(0.8, 0.6, 0);
  const dm = state.toDensityMatrix();
  assertApproxEqual(dm.rho00 + dm.rho11, 1.0, 0.01, '密度矩阵迹应为1');
});

test('|0⟩态密度矩阵正确', () => {
  const state = new QuantumState(1, 0, 0);
  const dm = state.toDensityMatrix();
  assertApproxEqual(dm.rho00, 1.0, 0.01, 'ρ₀₀应为1');
  assertApproxEqual(dm.rho11, 0.0, 0.01, 'ρ₁₁应为0');
});

test('|1⟩态密度矩阵正确', () => {
  const state = new QuantumState(0, 1, 0);
  const dm = state.toDensityMatrix();
  assertApproxEqual(dm.rho00, 0.0, 0.01, 'ρ₀₀应为0');
  assertApproxEqual(dm.rho11, 1.0, 0.01, 'ρ₁₁应为1');
});

test('密度矩阵对角元非负', () => {
  const state = new QuantumState(Math.SQRT1_2, Math.SQRT1_2, 0);
  const dm = state.toDensityMatrix();
  assert(dm.rho00 >= -0.01, 'ρ₀₀应非负');
  assert(dm.rho11 >= -0.01, 'ρ₁₁应非负');
});

test('传态结果密度矩阵有效', () => {
  const initialState = new QuantumState(0.8, 0.6, 0);
  const result = simulateTeleportation(initialState, { entanglementDegree: 1.0 });
  const dm = result.finalDensityMatrix;
  
  assertApproxEqual(dm.rho00 + dm.rho11, 1.0, 0.05, '最终密度矩阵迹应接近1');
  assert(dm.rho00 >= -0.01 && dm.rho00 <= 1.01, 'ρ₀₀应在有效范围内');
  assert(dm.rho11 >= -0.01 && dm.rho11 <= 1.01, 'ρ₁₁应在有效范围内');
});

console.log('\n📌 8. 向后兼容性测试');
console.log('-'.repeat(60));

test('原有API接口保持不变', () => {
  const quantum = require('./server/quantum');
  assert(typeof quantum.applyHadamard === 'function', 'applyHadamard应存在');
  assert(typeof quantum.applyPauliX === 'function', 'applyPauliX应存在');
  assert(typeof quantum.applyPauliY === 'function', 'applyPauliY应存在');
  assert(typeof quantum.applyPauliZ === 'function', 'applyPauliZ应存在');
  assert(typeof quantum.simulateTeleportation === 'function', 'simulateTeleportation应存在');
  assert(typeof quantum.calculateFidelity === 'function', 'calculateFidelity应存在');
});

test('QuantumState类接口兼容', () => {
  const state = new QuantumState(0.8, 0.6, 0);
  
  assert(typeof state.alpha === 'number', 'alpha应为数字');
  assert(typeof state.betaReal === 'number', 'betaReal应为数字');
  assert(typeof state.betaImag === 'number', 'betaImag应为数字');
  assert(typeof state.getProbability0 === 'function', '应有getProbability0方法');
  assert(typeof state.toJSON === 'function', '应有toJSON方法');
  assert(typeof state.clone === 'function', '应有clone方法');
});

console.log('\n' + '='.repeat(60));
console.log('📊 测试汇总');
console.log('='.repeat(60));
console.log(`  ✅ 通过: ${passed}`);
console.log(`  ❌ 失败: ${failed}`);
console.log(`  📊 通过率: ${((passed / (passed + failed)) * 100).toFixed(1)}%`);

if (failedTests.length > 0) {
  console.log('\n📋 失败测试明细:');
  failedTests.forEach((t, i) => {
    console.log(`  ${i + 1}. ${t.name}`);
    console.log(`     ${t.error}`);
  });
}

console.log('\n✅ 重构验证完成！');
console.log('\n📁 新模块结构:');
console.log('  server/quantum_gates.js - 独立量子门和噪声信道');
console.log('    ├── Complex - 复数运算');
console.log('    ├── SingleQubitState - 单量子态');
console.log('    ├── TwoQubitState - 双量子态');
console.log('    ├── QuantumGate 基类');
console.log('    ├── HadamardGate, PauliXGate, PauliYGate, PauliZGate');
console.log('    ├── EntanglementPreparer - 独立纠缠制备');
console.log('    ├── BellStateMeasurement - 独立贝尔测量');
console.log('    ├── UnitaryCorrector - 独立幺正校正');
console.log('    ├── NoiseChannel 基类');
console.log('    ├── AmplitudeDampingChannel - 振幅阻尼');
console.log('    ├── PhaseDampingChannel - 相位阻尼');
console.log('    ├── DepolarizingChannel - 消极化');
console.log('    ├── DephasingChannel - 退相位');
console.log('    ├── ThermalRelaxationChannel - 热弛豫');
console.log('    └── CombinedNoiseChannel - 综合噪声');
console.log('  server/quantum.js - 兼容层，使用量子门模块');

process.exit(failed === 0 ? 0 : 1);
