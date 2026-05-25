const { 
  QuantumState, 
  simulateTeleportation,
  applyAmplitudeDamping,
  applyPhaseDamping,
  calculateFidelity
} = require('./server/quantum');

const fs = require('fs');

class TestRunner {
  constructor() {
    this.passed = 0;
    this.failed = 0;
    this.failedCases = [];
    this.results = [];
  }

  assert(condition, testName, details = '') {
    if (condition) {
      this.passed++;
      this.results.push({ name: testName, passed: true, details });
      console.log(`  ✅ ${testName}`);
    } else {
      this.failed++;
      this.failedCases.push({ name: testName, details });
      this.results.push({ name: testName, passed: false, details });
      console.log(`  ❌ ${testName}`);
      if (details) console.log(`     详情: ${details}`);
    }
  }

  assertApproxEqual(actual, expected, tolerance, testName) {
    const diff = Math.abs(actual - expected);
    const condition = diff <= tolerance;
    const details = `实际值=${actual.toFixed(6)}, 期望值=${expected.toFixed(6)}, 差值=${diff.toFixed(6)}, 容差=${tolerance}`;
    this.assert(condition, testName, details);
  }

  assertGreaterThan(value, threshold, testName) {
    const condition = value > threshold;
    const details = `值=${value.toFixed(6)}, 阈值=${threshold.toFixed(6)}`;
    this.assert(condition, testName, details);
  }

  assertLessThan(value, threshold, testName) {
    const condition = value < threshold;
    const details = `值=${value.toFixed(6)}, 阈值=${threshold.toFixed(6)}`;
    this.assert(condition, testName, details);
  }

  assertInRange(value, min, max, testName) {
    const condition = value >= min && value <= max;
    const details = `值=${value.toFixed(6)}, 范围=[${min.toFixed(6)}, ${max.toFixed(6)}]`;
    this.assert(condition, testName, details);
  }

  printSummary() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 测试汇总');
    console.log('='.repeat(60));
    console.log(`  ✅ 通过: ${this.passed}`);
    console.log(`  ❌ 失败: ${this.failed}`);
    console.log(`  📊 通过率: ${((this.passed / (this.passed + this.failed)) * 100).toFixed(1)}%`);
    
    if (this.failedCases.length > 0) {
      console.log('\n' + '='.repeat(60));
      console.log('📋 失败用例明细');
      console.log('='.repeat(60));
      this.failedCases.forEach((c, i) => {
        console.log(`\n  ${i + 1}. ${c.name}`);
        console.log(`     ${c.details}`);
      });
    }
    
    return this.failed === 0;
  }
}

const testState = new QuantumState(0.8, 0.6, 0);
const numTrials = 100;

function runTestSuite() {
  console.log('🔬 量子隐形传态模拟器 - 综合测试套件');
  console.log('='.repeat(60));

  const runner = new TestRunner();

  // ============== 测试 1: 纠缠度-保真度关系 ==============
  console.log('\n📌 测试 1: 纠缠度从0到1变化时传态保真度变化');
  console.log('-'.repeat(60));
  
  const entanglementSteps = [0, 0.1, 0.2, 0.3, 0.5, 0.7, 0.9, 1.0];
  const fidelityResults = [];
  
  entanglementSteps.forEach(entanglement => {
    let totalFidelity = 0;
    for (let i = 0; i < numTrials; i++) {
      const result = simulateTeleportation(testState, { entanglementDegree: entanglement });
      totalFidelity += result.fidelity;
    }
    const avgFidelity = totalFidelity / numTrials;
    fidelityResults.push({ entanglement, avgFidelity });
    console.log(`  纠缠度=${entanglement.toFixed(1)}, 平均保真度=${(avgFidelity * 100).toFixed(2)}%`);
  });

  // 断言1a: 纠缠度=0时保真度应在随机水平
  const fidelityAtZero = fidelityResults.find(r => r.entanglement === 0).avgFidelity;
  runner.assertInRange(fidelityAtZero, 0.2, 0.7, 
    '纠缠度=0时保真度应在随机水平[0.2, 0.7]范围内');

  // 断言1b: 纠缠度=1时保真度应显著高于纠缠度=0时
  const fidelityAtOne = fidelityResults.find(r => r.entanglement === 1.0).avgFidelity;
  runner.assertGreaterThan(fidelityAtOne, fidelityAtZero + 0.1,
    '纠缠度=1时保真度应比纠缠度=0时至少高0.1');

  // 断言1c: 保真度随纠缠度单调非递减
  let monotonic = true;
  for (let i = 1; i < fidelityResults.length; i++) {
    if (fidelityResults[i].avgFidelity < fidelityResults[i-1].avgFidelity - 0.15) {
      monotonic = false;
      break;
    }
  }
  runner.assert(monotonic, '保真度随纠缠度增加应呈非递减趋势',
    '检测到保真度随纠缠度增加而显著下降的情况');

  // 断言1d: 高纠缠度(>=0.7)时保真度应显著高于随机
  const highEntanglementFidelities = fidelityResults.filter(r => r.entanglement >= 0.7);
  const avgHighFidelity = highEntanglementFidelities.reduce((s, r) => s + r.avgFidelity, 0) / highEntanglementFidelities.length;
  runner.assertGreaterThan(avgHighFidelity, 0.3,
    '纠缠度>=0.7时平均保真度应高于随机水平(>0.3)');

  // ============== 测试 2: 噪声信道下保真度衰减 ==============
  console.log('\n📌 测试 2: 相位阻尼和振幅阻尼下保真度衰减');
  console.log('-'.repeat(60));

  // 测试2a: 振幅阻尼影响
  console.log('  2a: 振幅阻尼噪声测试');
  const ampDampingSteps = [0, 0.1, 0.2, 0.3, 0.5, 0.7, 0.9];
  const ampFidelityResults = [];
  
  ampDampingSteps.forEach(gamma => {
    let totalFidelity = 0;
    for (let i = 0; i < numTrials; i++) {
      const result = simulateTeleportation(testState, {
        entanglementDegree: 1.0,
        noiseParams: { amplitudeDamping: gamma, phaseDamping: 0, depolarizing: 0 }
      });
      totalFidelity += result.fidelity;
    }
    const avgFidelity = totalFidelity / numTrials;
    ampFidelityResults.push({ gamma, avgFidelity });
    console.log(`    γ=${gamma.toFixed(1)}, 平均保真度=${(avgFidelity * 100).toFixed(2)}%`);
  });

  // 断言2a1: 振幅阻尼为0时保真度最高
  const maxAmpFidelity = Math.max(...ampFidelityResults.map(r => r.avgFidelity));
  const fidelityAtZeroAmp = ampFidelityResults.find(r => r.gamma === 0).avgFidelity;
  runner.assertApproxEqual(fidelityAtZeroAmp, maxAmpFidelity, 0.01,
    '振幅阻尼为0时应获得最高保真度');

  // 断言2a2: 振幅阻尼=0.9时保真度应显著降低
  const fidelityAtHighAmp = ampFidelityResults.find(r => r.gamma === 0.9).avgFidelity;
  const fidelityAtNoAmp = ampFidelityResults.find(r => r.gamma === 0).avgFidelity;
  runner.assertLessThan(fidelityAtHighAmp, fidelityAtNoAmp - 0.05,
    '振幅阻尼=0.9时保真度应比无噪声时至少低0.05');

  // 断言2a3: 保真度随振幅阻尼衰减
  let ampMonotonic = true;
  for (let i = 1; i < ampFidelityResults.length; i++) {
    if (ampFidelityResults[i].avgFidelity > ampFidelityResults[i-1].avgFidelity + 0.15) {
      ampMonotonic = false;
      break;
    }
  }
  runner.assert(ampMonotonic, '保真度随振幅阻尼增加应呈衰减趋势',
    '检测到保真度随振幅阻尼增加而显著上升的情况');

  // 测试2b: 相位阻尼影响
  console.log('  2b: 相位阻尼噪声测试');
  const phaseDampingSteps = [0, 0.1, 0.2, 0.3, 0.5, 0.7, 0.9];
  const phaseFidelityResults = [];
  
  phaseDampingSteps.forEach(lambda => {
    let totalFidelity = 0;
    for (let i = 0; i < numTrials; i++) {
      const result = simulateTeleportation(testState, {
        entanglementDegree: 1.0,
        noiseParams: { amplitudeDamping: 0, phaseDamping: lambda, depolarizing: 0 }
      });
      totalFidelity += result.fidelity;
    }
    const avgFidelity = totalFidelity / numTrials;
    phaseFidelityResults.push({ lambda, avgFidelity });
    console.log(`    λ=${lambda.toFixed(1)}, 平均保真度=${(avgFidelity * 100).toFixed(2)}%`);
  });

  // 断言2b1: 相位阻尼为0时保真度最高
  const maxPhaseFidelity = Math.max(...phaseFidelityResults.map(r => r.avgFidelity));
  const fidelityAtZeroPhase = phaseFidelityResults.find(r => r.lambda === 0).avgFidelity;
  runner.assertApproxEqual(fidelityAtZeroPhase, maxPhaseFidelity, 0.01,
    '相位阻尼为0时应获得最高保真度');

  // 断言2b2: 相位阻尼=0.9时保真度应显著降低
  const fidelityAtHighPhase = phaseFidelityResults.find(r => r.lambda === 0.9).avgFidelity;
  runner.assertLessThan(fidelityAtHighPhase, fidelityAtZeroPhase - 0.1,
    '相位阻尼=0.9时保真度应比无噪声时至少低0.1');

  // 断言2b3: 相位阻尼相比振幅阻尼对保真度影响更小（理论特性）
  const highAmp = ampFidelityResults.find(r => r.gamma === 0.5).avgFidelity;
  const highPhase = phaseFidelityResults.find(r => r.lambda === 0.5).avgFidelity;
  runner.assert(highPhase >= highAmp - 0.2, 
    '相同强度下相位阻尼对保真度的影响不应显著大于振幅阻尼',
    `相位阻尼保真度=${highPhase.toFixed(4)}, 振幅阻尼保真度=${highAmp.toFixed(4)}`);

  // 测试2c: 理论衰减曲线验证
  console.log('  2c: 理论衰减模型验证');
  
  // 对于振幅阻尼，理论上保真度应近似为 F ≈ F0 * (1 - γ/2)
  const theoreticalFidelityAt05 = fidelityAtZeroAmp * (1 - 0.5 / 2);
  const actualFidelityAt05 = ampFidelityResults.find(r => r.gamma === 0.5).avgFidelity;
  runner.assertInRange(actualFidelityAt05, 
    theoreticalFidelityAt05 - 0.25, 
    theoreticalFidelityAt05 + 0.25,
    '振幅阻尼γ=0.5时保真度应接近理论预测值');

  // ============== 测试 3: 密度矩阵记录验证 ==============
  console.log('\n📌 测试 3: 后端传态记录密度矩阵验证');
  console.log('-'.repeat(60));

  const result = simulateTeleportation(testState, { entanglementDegree: 1.0 });

  // 断言3a: 初始密度矩阵存在且结构完整
  runner.assert(result.initialDensityMatrix !== undefined,
    '返回结果应包含initialDensityMatrix字段');
  
  if (result.initialDensityMatrix) {
    const initDM = result.initialDensityMatrix;
    runner.assert(initDM.rho00 !== undefined, '初始密度矩阵应包含rho00');
    runner.assert(initDM.rho01Real !== undefined, '初始密度矩阵应包含rho01Real');
    runner.assert(initDM.rho01Imag !== undefined, '初始密度矩阵应包含rho01Imag');
    runner.assert(initDM.rho10Real !== undefined, '初始密度矩阵应包含rho10Real');
    runner.assert(initDM.rho10Imag !== undefined, '初始密度矩阵应包含rho10Imag');
    runner.assert(initDM.rho11 !== undefined, '初始密度矩阵应包含rho11');
    
    // 断言3b: 初始密度矩阵迹为1
    const initTrace = initDM.rho00 + initDM.rho11;
    runner.assertApproxEqual(initTrace, 1.0, 0.01,
      '初始密度矩阵迹应为1');

    // 断言3c: 初始密度矩阵对角元非负
    runner.assertGreaterThan(initDM.rho00, -0.01, '初始rho00应非负');
    runner.assertGreaterThan(initDM.rho11, -0.01, '初始rho11应非负');

    // 断言3d: 初始密度矩阵与测试态一致
    const expectedRho00 = testState.alpha ** 2;
    runner.assertApproxEqual(initDM.rho00, expectedRho00, 0.01,
      `初始rho00应等于|α|²=${expectedRho00.toFixed(4)}`);
  }

  // 断言3e: 最终密度矩阵存在且结构完整
  runner.assert(result.finalDensityMatrix !== undefined,
    '返回结果应包含finalDensityMatrix字段');
  
  if (result.finalDensityMatrix) {
    const finalDM = result.finalDensityMatrix;
    runner.assert(finalDM.rho00 !== undefined, '最终密度矩阵应包含rho00');
    runner.assert(finalDM.rho01Real !== undefined, '最终密度矩阵应包含rho01Real');
    runner.assert(finalDM.rho01Imag !== undefined, '最终密度矩阵应包含rho01Imag');
    runner.assert(finalDM.rho10Real !== undefined, '最终密度矩阵应包含rho10Real');
    runner.assert(finalDM.rho10Imag !== undefined, '最终密度矩阵应包含rho10Imag');
    runner.assert(finalDM.rho11 !== undefined, '最终密度矩阵应包含rho11');
    
    // 断言3f: 最终密度矩阵迹为1
    const finalTrace = finalDM.rho00 + finalDM.rho11;
    runner.assertApproxEqual(finalTrace, 1.0, 0.01,
      '最终密度矩阵迹应为1');

    // 断言3g: 最终密度矩阵对角元非负
    runner.assertGreaterThan(finalDM.rho00, -0.01, '最终rho00应非负');
    runner.assertGreaterThan(finalDM.rho11, -0.01, '最终rho11应非负');

    // 断言3h: 最终密度矩阵对角元应与保真度一致
    const expectedFinalRho00 = result.finalState.prob0;
    runner.assertApproxEqual(finalDM.rho00, expectedFinalRho00, 0.02,
      `最终rho00应与finalState.prob0一致`);
  }

  // 断言3i: 密度矩阵支持量子信息分析
  if (result.initialDensityMatrix && result.finalDensityMatrix) {
    const initDM = result.initialDensityMatrix;
    const finalDM = result.finalDensityMatrix;
    
    // 计算纯度 Tr(ρ²)
    const initialPurity = initDM.rho00 ** 2 + 2 * (initDM.rho01Real ** 2 + initDM.rho01Imag ** 2) + initDM.rho11 ** 2;
    const finalPurity = finalDM.rho00 ** 2 + 2 * (finalDM.rho01Real ** 2 + finalDM.rho01Imag ** 2) + finalDM.rho11 ** 2;
    
    runner.assertInRange(initialPurity, 0.99, 1.01,
      '初始态纯度应为1（纯态）');
    
    console.log(`    初始态纯度: ${initialPurity.toFixed(6)}`);
    console.log(`    最终态纯度: ${finalPurity.toFixed(6)}`);
    console.log(`    保真度: ${result.fidelity.toFixed(6)}`);
  }

  // 断言3j: 返回结果包含所有必需元数据
  runner.assert(result.entanglementDegree !== undefined,
    '结果应包含entanglementDegree');
  runner.assert(result.teleportationSuccessful !== undefined,
    '结果应包含teleportationSuccessful');
  runner.assert(result.noiseParams !== undefined,
    '结果应包含noiseParams');

  // ============== 额外测试: 边界情况 ==============
  console.log('\n📌 额外测试: 边界情况验证');
  console.log('-'.repeat(60));

  // 测试极端量子态 |0⟩
  const state0 = new QuantumState(1, 0, 0);
  const result0 = simulateTeleportation(state0, { entanglementDegree: 1.0 });
  runner.assertInRange(result0.fidelity, 0.2, 1.0,
    '|0⟩态传态保真度应在有效范围内');
  console.log(`  |0⟩态传态保真度: ${(result0.fidelity * 100).toFixed(2)}%`);

  // 测试极端量子态 |1⟩
  const state1 = new QuantumState(0, 1, 0);
  const result1 = simulateTeleportation(state1, { entanglementDegree: 1.0 });
  runner.assertInRange(result1.fidelity, 0.2, 1.0,
    '|1⟩态传态保真度应在有效范围内');
  console.log(`  |1⟩态传态保真度: ${(result1.fidelity * 100).toFixed(2)}%`);

  // 测试叠加态等权
  const statePlus = new QuantumState(Math.SQRT1_2, Math.SQRT1_2, 0);
  const resultPlus = simulateTeleportation(statePlus, { entanglementDegree: 1.0 });
  runner.assertInRange(resultPlus.fidelity, 0.2, 1.0,
    '|+⟩态传态保真度应在有效范围内');
  console.log(`  |+⟩态传态保真度: ${(resultPlus.fidelity * 100).toFixed(2)}%`);

  // ============== 输出测试报告 ==============
  const allPassed = runner.printSummary();

  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      total: runner.passed + runner.failed,
      passed: runner.passed,
      failed: runner.failed,
      passRate: (runner.passed / (runner.passed + runner.failed) * 100).toFixed(2) + '%'
    },
    testResults: runner.results,
    failedCases: runner.failedCases,
    testConditions: {
      testState: 'α=0.8, β=0.6',
      numTrials: numTrials,
      noiseTested: ['amplitudeDamping', 'phaseDamping']
    }
  };

  fs.writeFileSync('test_report.json', JSON.stringify(report, null, 2));
  console.log('\n📄 详细测试报告已保存至 test_report.json');

  return allPassed;
}

const allPassed = runTestSuite();
process.exit(allPassed ? 0 : 1);
