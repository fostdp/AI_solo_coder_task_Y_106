const { 
  QuantumState, 
  createBellPair, 
  calculateEntanglement, 
  simulateTeleportation,
  applyNoiseChannel,
  applyAmplitudeDamping,
  applyPhaseDamping,
  applyDepolarizingNoise
} = require('./server/quantum');

console.log('========== Bug 修复验证测试 ==========\n');

console.log('🔧 Bug 1: 零纠缠时应无法传态');
console.log('-----------------------------------');

for (let entanglement of [0, 0.1, 0.5, 0.9, 1.0]) {
  const initialState = new QuantumState(0.8, 0.6, 0);
  const result = simulateTeleportation(initialState, {
    entanglementDegree: entanglement
  });
  
  console.log(`纠缠度 ${entanglement.toFixed(1)}: ` +
    `成功=${result.teleportationSuccessful}, ` +
    `保真度=${(result.fidelity * 100).toFixed(1)}%, ` +
    `原因=${result.failureReason || '无'}`);
}

console.log('\n🔧 Bug 2: 噪声信道下保真度应降低');
console.log('-----------------------------------');

const testState = new QuantumState(0.8, 0.6, 0);
console.log('原始态保真度(无噪声):');
const noNoiseResult = simulateTeleportation(testState, {
  entanglementDegree: 1.0,
  noiseParams: { amplitudeDamping: 0, phaseDamping: 0, depolarizing: 0 }
});
console.log(`  保真度: ${(noNoiseResult.fidelity * 100).toFixed(2)}%`);

console.log('\n振幅阻尼噪声测试:');
for (let gamma of [0, 0.1, 0.3, 0.5]) {
  const result = simulateTeleportation(testState, {
    entanglementDegree: 1.0,
    noiseParams: { amplitudeDamping: gamma, phaseDamping: 0, depolarizing: 0 }
  });
  console.log(`  γ=${gamma}: 保真度=${(result.fidelity * 100).toFixed(2)}%`);
}

console.log('\n相位阻尼噪声测试:');
for (let lambda of [0, 0.1, 0.3, 0.5]) {
  const result = simulateTeleportation(testState, {
    entanglementDegree: 1.0,
    noiseParams: { amplitudeDamping: 0, phaseDamping: lambda, depolarizing: 0 }
  });
  console.log(`  λ=${lambda}: 保真度=${(result.fidelity * 100).toFixed(2)}%`);
}

console.log('\n消极化噪声测试:');
for (let p of [0, 0.1, 0.3, 0.5]) {
  const result = simulateTeleportation(testState, {
    entanglementDegree: 1.0,
    noiseParams: { amplitudeDamping: 0, phaseDamping: 0, depolarizing: p }
  });
  console.log(`  p=${p}: 保真度=${(result.fidelity * 100).toFixed(2)}%`);
}

console.log('\n🔧 Bug 3: 密度矩阵数据验证');
console.log('-----------------------------------');

const dmTestState = new QuantumState(0.6, 0.8, 0.3);
const dmResult = simulateTeleportation(dmTestState, {
  entanglementDegree: 1.0
});

console.log('初始密度矩阵:');
const initDM = dmResult.initialDensityMatrix;
console.log(`  ρ₀₀ = ${initDM.rho00.toFixed(4)}`);
console.log(`  ρ₀₁ = ${initDM.rho01Real.toFixed(4)} + ${initDM.rho01Imag.toFixed(4)}i`);
console.log(`  ρ₁₀ = ${initDM.rho10Real.toFixed(4)} + ${initDM.rho10Imag.toFixed(4)}i`);
console.log(`  ρ₁₁ = ${initDM.rho11.toFixed(4)}`);
console.log(`  Tr(ρ) = ${(initDM.rho00 + initDM.rho11).toFixed(4)} (应为 1.0)`);

console.log('\n最终密度矩阵:');
const finalDM = dmResult.finalDensityMatrix;
console.log(`  ρ₀₀ = ${finalDM.rho00.toFixed(4)}`);
console.log(`  ρ₀₁ = ${finalDM.rho01Real.toFixed(4)} + ${finalDM.rho01Imag.toFixed(4)}i`);
console.log(`  ρ₁₀ = ${finalDM.rho10Real.toFixed(4)} + ${finalDM.rho10Imag.toFixed(4)}i`);
console.log(`  ρ₁₁ = ${finalDM.rho11.toFixed(4)}`);
console.log(`  Tr(ρ) = ${(finalDM.rho00 + finalDM.rho11).toFixed(4)}`);

console.log('\n✅ 所有测试完成!');
console.log('\n📊 修复总结:');
console.log('  Bug1: 纠缠度 < 0.01 时传态标记为失败，返回随机态');
console.log('  Bug2: 引入三种噪声模型，保真度随噪声强度增加而降低');
console.log('  Bug3: 密度矩阵完整存储，支持量子信息分析');
