class QuantumTeleportationUI {
  constructor() {
    this.canvas = document.getElementById('quantumCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.blochCanvas = document.getElementById('blochCanvas');
    this.blochCtx = this.blochCanvas.getContext('2d');
    this.setupEventListeners();
    this.initState();
    this.loadHistory();
    this.animate();
  }

  initState() {
    this.alpha = 1;
    this.betaReal = 0;
    this.betaImag = 0;
    this.entanglementDegree = 1.0;
    this.amplitudeDamping = 0;
    this.phaseDamping = 0;
    this.depolarizing = 0;
    this.entanglementCreated = false;
    this.teleportationResult = null;
    this.animationPhase = 0;
    this.animationProgress = 0;
    this.particles = [];
    this.entanglementParticles = [];
    this.currentStep = 0;
    this.lastTeleportationData = null;
    this.finalState = null;
    this.updateDisplay();
    this.draw();
    this.drawBlochSphere();
  }

  setupEventListeners() {
    document.getElementById('alphaSlider').addEventListener('input', (e) => {
      this.alpha = parseFloat(e.target.value);
      this.updateDisplay();
    });

    document.getElementById('betaRealSlider').addEventListener('input', (e) => {
      this.betaReal = parseFloat(e.target.value);
      this.updateDisplay();
    });

    document.getElementById('betaImagSlider').addEventListener('input', (e) => {
      this.betaImag = parseFloat(e.target.value);
      this.updateDisplay();
    });

    document.getElementById('entanglementSlider').addEventListener('input', (e) => {
      this.entanglementDegree = parseFloat(e.target.value);
      document.getElementById('entanglementValue').textContent = this.entanglementDegree.toFixed(2);
      
      const warning = document.getElementById('entanglementWarning');
      if (this.entanglementDegree < 0.3) {
        warning.style.display = 'block';
      } else {
        warning.style.display = 'none';
      }
    });

    document.getElementById('ampDampingSlider').addEventListener('input', (e) => {
      this.amplitudeDamping = parseFloat(e.target.value);
      document.getElementById('ampDampingValue').textContent = this.amplitudeDamping.toFixed(2);
    });

    document.getElementById('phaseDampingSlider').addEventListener('input', (e) => {
      this.phaseDamping = parseFloat(e.target.value);
      document.getElementById('phaseDampingValue').textContent = this.phaseDamping.toFixed(2);
    });

    document.getElementById('depolarizingSlider').addEventListener('input', (e) => {
      this.depolarizing = parseFloat(e.target.value);
      document.getElementById('depolarizingValue').textContent = this.depolarizing.toFixed(2);
    });

    document.getElementById('createEntanglement').addEventListener('click', () => this.createEntanglement());
    document.getElementById('startTeleport').addEventListener('click', () => this.startTeleportation());
    document.getElementById('measure').addEventListener('click', () => this.performMeasurement());
    document.getElementById('reset').addEventListener('click', () => this.reset());
  }

  updateDisplay() {
    const norm = Math.sqrt(this.alpha ** 2 + this.betaReal ** 2 + this.betaImag ** 2) || 1;
    const alphaNorm = this.alpha / norm;
    const betaRealNorm = this.betaReal / norm;
    const betaImagNorm = this.betaImag / norm;
    const betaMag = Math.sqrt(betaRealNorm ** 2 + betaImagNorm ** 2);
    const prob0 = alphaNorm ** 2;
    const prob1 = betaMag ** 2;

    document.getElementById('alphaValue').textContent = alphaNorm.toFixed(2);
    document.getElementById('betaRealValue').textContent = betaRealNorm.toFixed(2);
    document.getElementById('betaImagValue').textContent = betaImagNorm.toFixed(2);
    document.getElementById('stateDisplay').textContent = 
      `${alphaNorm.toFixed(2)}|0⟩ + ${betaRealNorm.toFixed(2)}${betaImagNorm >= 0 ? '+' : ''}${betaImagNorm.toFixed(2)}i|1⟩`;
    document.getElementById('prob0').textContent = prob0.toFixed(2);
    document.getElementById('prob1').textContent = prob1.toFixed(2);

    const theta = 2 * Math.acos(Math.min(1, Math.abs(alphaNorm)));
    const phi = Math.atan2(betaImagNorm, betaRealNorm);
    const x = Math.sin(theta) * Math.cos(phi);
    const y = Math.sin(theta) * Math.sin(phi);
    const z = Math.cos(theta);

    document.getElementById('thetaValue').textContent = (theta * 180 / Math.PI).toFixed(1) + '°';
    document.getElementById('phiValue').textContent = (phi * 180 / Math.PI).toFixed(1) + '°';
    document.getElementById('blochX').textContent = x.toFixed(3);
    document.getElementById('blochY').textContent = y.toFixed(3);
    document.getElementById('blochZ').textContent = z.toFixed(3);

    this.drawBlochSphere();
  }

  createEntanglement() {
    this.entanglementCreated = true;
    this.animationPhase = 1;
    this.animationProgress = 0;
    this.particles = [];
    
    for (let i = 0; i < 20; i++) {
      this.entanglementParticles.push({
        x: 450,
        y: 250,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        life: 1,
        phase: Math.random() * Math.PI * 2
      });
    }

    setTimeout(() => {
      this.animationPhase = 2;
    }, 2000);
  }

  async startTeleportation() {
    if (!this.entanglementCreated) {
      alert('请先创建纠缠对！');
      return;
    }

    try {
      const norm = Math.sqrt(this.alpha ** 2 + this.betaReal ** 2 + this.betaImag ** 2) || 1;
      
      const noiseParams = {
        amplitudeDamping: this.amplitudeDamping,
        phaseDamping: this.phaseDamping,
        depolarizing: this.depolarizing
      };

      const channelNoise = {
        amplitudeDamping: this.amplitudeDamping * 0.5,
        phaseDamping: this.phaseDamping * 0.5,
        depolarizing: this.depolarizing * 0.5
      };

      const response = await fetch('/api/teleport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alpha: this.alpha / norm,
          betaReal: this.betaReal / norm,
          betaImag: this.betaImag / norm,
          entanglementDegree: this.entanglementDegree,
          noiseParams: noiseParams,
          channelNoise: channelNoise
        })
      });

      const result = await response.json();
      this.teleportationResult = result;
      this.currentStep = 1;
      this.animationPhase = 3;
      this.animationProgress = 0;
      this.lastTeleportationData = result;

      this.startTeleportAnimation(result);
    } catch (error) {
      console.error('Teleportation error:', error);
      alert('传态失败，请重试。');
    }
  }

  startTeleportAnimation(result) {
    let step = 0;
    const steps = [
      () => {
        this.currentStep = 1;
        this.animationPhase = 3;
      },
      () => {
        this.currentStep = 2;
      },
      () => {
        this.currentStep = 3;
        this.showResult(result);
      }
    ];

    const interval = setInterval(() => {
      if (step < steps.length) {
        steps[step]();
        step++;
      } else {
        clearInterval(interval);
        this.loadHistory();
      }
    }, 1500);
  }

  showResult(result) {
    this.finalState = result.finalState;
    const resultDiv = document.getElementById('resultDisplay');
    const initialProb0 = (result.initialState.prob0 * 100).toFixed(1);
    const finalProb0 = (result.finalState.prob0 * 100).toFixed(1);
    const fidelity = (result.fidelity * 100).toFixed(1);
    const entanglement = (result.entanglementDegree * 100).toFixed(1);

    let statusHtml = '';
    if (result.teleportationSuccessful) {
      statusHtml = `<div class="success">✅ 量子隐形传态成功！</div>`;
    } else {
      statusHtml = `<div style="color: #ef4444;">❌ 量子隐形传态失败</div>`;
      if (result.failureReason === 'insufficient_entanglement') {
        statusHtml += `<div style="color: #f59e0b; font-size: 0.85rem;">原因: 纠缠度不足 (${entanglement}%)</div>`;
      }
    }

    let densityMatrixHtml = '';
    if (result.finalDensityMatrix) {
      const dm = result.finalDensityMatrix;
      densityMatrixHtml = `
        <div style="margin-top: 10px; font-size: 0.85rem;">
          <div>密度矩阵 ρ:</div>
          <div style="font-family: monospace;">
            [${dm.rho00.toFixed(3)}, ${dm.rho01Real.toFixed(3)}${dm.rho01Imag >= 0 ? '+' : ''}${dm.rho01Imag.toFixed(3)}i]<br>
            [${dm.rho10Real.toFixed(3)}${dm.rho10Imag >= 0 ? '+' : ''}${dm.rho10Imag.toFixed(3)}i, ${dm.rho11.toFixed(3)}]
          </div>
        </div>
      `;
    }

    resultDiv.innerHTML = `
      ${statusHtml}
      <div>纠缠度: ${entanglement}%</div>
      <div>测量结果: <span class="measurement">${result.measurement.classicalBits.toString(2).padStart(2, '0')}</span></div>
      <div>初始态 P(|0⟩): ${initialProb0}%</div>
      <div>接收态 P(|0⟩): ${finalProb0}%</div>
      <div class="fidelity">保真度: ${fidelity}%</div>
      ${fidelity > 90 ? '🌟 完美传态！' : ''}
      ${densityMatrixHtml}
    `;
  }

  async performMeasurement() {
    try {
      const norm = Math.sqrt(this.alpha ** 2 + this.betaReal ** 2 + this.betaImag ** 2) || 1;
      
      const response = await fetch('/api/measure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alpha: this.alpha / norm,
          betaReal: this.betaReal / norm,
          betaImag: this.betaImag / norm
        })
      });

      const result = await response.json();
      
      const resultDiv = document.getElementById('resultDisplay');
      
      let dmHtml = '';
      if (result.densityMatrix) {
        const dm = result.densityMatrix;
        dmHtml = `
          <div style="margin-top: 10px; font-size: 0.85rem;">
            <div>测量前密度矩阵:</div>
            <div style="font-family: monospace;">
              [${dm.rho00.toFixed(3)}, ${dm.rho01Real.toFixed(3)}i]<br>
              [${dm.rho10Real.toFixed(3)}${dm.rho10Imag >= 0 ? '+' : ''}${dm.rho10Imag.toFixed(3)}i, ${dm.rho11.toFixed(3)}]
            </div>
          </div>
        `;
      }

      resultDiv.innerHTML = `
        <div class="measurement">📊 测量结果: |${result.measurement}⟩</div>
        <div>量子态已坍缩</div>
        ${dmHtml}
      `;

      if (result.measurement === 0) {
        this.alpha = 1;
        this.betaReal = 0;
        this.betaImag = 0;
      } else {
        this.alpha = 0;
        this.betaReal = 1;
        this.betaImag = 0;
      }

      document.getElementById('alphaSlider').value = this.alpha;
      document.getElementById('betaRealSlider').value = this.betaReal;
      document.getElementById('betaImagSlider').value = this.betaImag;
      this.updateDisplay();
    } catch (error) {
      console.error('Measurement error:', error);
    }
  }

  async loadHistory() {
    try {
      const response = await fetch('/api/history?limit=10');
      const history = await response.json();
      
      const historyDiv = document.getElementById('historyList');
      
      if (history.length === 0) {
        historyDiv.innerHTML = '<p class="placeholder">暂无记录</p>';
        return;
      }

      historyDiv.innerHTML = history.map(record => {
        const success = record.teleportation_successful === 1;
        return `
          <div class="history-item" style="border-left-color: ${success ? '#22c55e' : '#ef4444'};">
            <div class="time">${new Date(record.timestamp).toLocaleString()}</div>
            <div>测量: ${record.measurement_result.toString(2).padStart(2, '0')}</div>
            <div>纠缠度: ${(record.entanglement_degree * 100).toFixed(0)}%</div>
            <div class="fidelity-mini">保真度: ${(record.fidelity * 100).toFixed(1)}%</div>
            <div style="color: ${success ? '#22c55e' : '#ef4444'};">${success ? '✅ 成功' : '❌ 失败'}</div>
          </div>
        `;
      }).join('');

      const avgFidelity = history.reduce((sum, r) => sum + r.fidelity, 0) / history.length;
      const successRate = history.filter(r => r.teleportation_successful === 1).length / history.length;
      
      document.getElementById('avgFidelity').textContent = (avgFidelity * 100).toFixed(1) + '%';
      document.getElementById('successRate').textContent = (successRate * 100).toFixed(1) + '%';
    } catch (error) {
      console.error('History error:', error);
    }
  }

  reset() {
    this.initState();
    document.getElementById('entanglementSlider').value = 1.0;
    document.getElementById('entanglementValue').textContent = '1.00';
    document.getElementById('ampDampingSlider').value = 0;
    document.getElementById('ampDampingValue').textContent = '0.00';
    document.getElementById('phaseDampingSlider').value = 0;
    document.getElementById('phaseDampingValue').textContent = '0.00';
    document.getElementById('depolarizingSlider').value = 0;
    document.getElementById('depolarizingValue').textContent = '0.00';
    document.getElementById('entanglementWarning').style.display = 'none';
    document.getElementById('resultDisplay').innerHTML = '<p class="placeholder">等待执行隐形传态...</p>';
  }

  draw() {
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;

    ctx.clearRect(0, 0, width, height);

    this.drawBackground();
    this.drawAliceSection(150, 250, 'Alice', '#f472b6');
    this.drawBobSection(750, 250, 'Bob', '#22c55e');
    this.drawQuantumChannel();

    if (this.entanglementCreated || this.animationPhase >= 1) {
      this.drawEntanglement();
    }

    if (this.animationPhase >= 3) {
      this.drawTeleportation();
    }

    this.drawParticles();
  }

  drawBackground() {
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;

    ctx.strokeStyle = 'rgba(0, 212, 255, 0.1)';
    ctx.lineWidth = 1;
    
    for (let x = 0; x < width; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    
    for (let y = 0; y < height; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  drawQubit(x, y, label, color, opacity = 1) {
    const ctx = this.ctx;

    const gradient = ctx.createRadialGradient(x, y, 0, x, y, 60);
    gradient.addColorStop(0, color + Math.floor(opacity * 64).toString(16).padStart(2, '0'));
    gradient.addColorStop(1, 'transparent');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, 60, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('|ψ⟩', x, y);

    ctx.fillStyle = color;
    ctx.font = '14px Arial';
    ctx.fillText(label, x, y + 55);
    ctx.globalAlpha = 1;
  }

  drawAliceSection(x, y, label, color) {
    const ctx = this.ctx;
    
    const entanglementOpacity = this.entanglementDegree;
    
    this.drawQubit(x - 60, y - 80, '待传态', '#f472b6');
    
    if (this.entanglementCreated) {
      this.drawQubit(x - 60, y + 80, 'Alice', '#f472b6');
      this.drawQubit(x + 60, y + 80, '纠缠A', '#a855f7', entanglementOpacity);
      
      if (entanglementOpacity < 0.5) {
        ctx.fillStyle = '#f59e0b';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('⚠️ 弱纠缠', x + 60, y + 130);
      }
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('点击"创建纠缠对"', x + 60, y + 80);
      ctx.fillText('生成纠缠对', x + 60, y + 100);
    }

    ctx.fillStyle = color;
    ctx.font = 'bold 16px Arial';
    ctx.fillText(label, x, y - 150);
  }

  drawBobSection(x, y, label, color) {
    const ctx = this.ctx;
    
    const entanglementOpacity = this.entanglementDegree;
    
    if (this.entanglementCreated) {
      this.drawQubit(x, y + 80, '纠缠B', '#22c55e', entanglementOpacity);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('等待', x, y + 80);
    }

    if (this.currentStep >= 3) {
      if (this.teleportationResult && this.teleportationResult.teleportationSuccessful) {
        ctx.fillStyle = '#22c55e';
        ctx.font = 'bold 14px Arial';
        ctx.fillText('✅ 接收完成', x, y + 150);
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 14px Arial';
        ctx.fillText('❌ 传态失败', x, y + 150);
      }
    }

    ctx.fillStyle = color;
    ctx.font = 'bold 16px Arial';
    ctx.fillText(label, x, y - 150);
  }

  drawQuantumChannel() {
    const ctx = this.ctx;
    
    const noiseIntensity = this.amplitudeDamping + this.phaseDamping + this.depolarizing;
    const channelColor = noiseIntensity > 0.5 ? '#ef4444' : noiseIntensity > 0.2 ? '#f59e0b' : '#00d4ff';
    
    ctx.strokeStyle = channelColor;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 5]);
    ctx.beginPath();
    ctx.moveTo(300, 250);
    ctx.lineTo(600, 250);
    ctx.stroke();
    ctx.setLineDash([]);

    const arrowX = 450;
    const arrowY = 250;
    
    ctx.fillStyle = channelColor;
    ctx.font = '24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('⚡', arrowX, arrowY + 8);

    if (noiseIntensity > 0) {
      ctx.fillStyle = '#f59e0b';
      ctx.font = '12px Arial';
      ctx.fillText(`🔊 噪声: ${(noiseIntensity * 100 / 3).toFixed(0)}%`, arrowX, arrowY + 40);
    }
  }

  drawEntanglement() {
    const ctx = this.ctx;
    const time = Date.now() / 1000;
    const entanglementStrength = this.entanglementDegree;

    ctx.strokeStyle = `rgba(168, 85, 247, ${(0.5 + Math.sin(time * 3) * 0.3) * entanglementStrength})`;
    ctx.lineWidth = 4;
    ctx.setLineDash([]);
    ctx.beginPath();

    for (let t = 0; t <= 1; t += 0.01) {
      const x = 210 + t * 540;
      const y = 330 + Math.sin(t * Math.PI * 4 + time * 2) * 30 * entanglementStrength;
      if (t === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    this.entanglementParticles.forEach((p, i) => {
      if (Math.random() < entanglementStrength) {
        const px = 210 + (i / this.entanglementParticles.length) * 540 + Math.sin(time * 2 + p.phase) * 20;
        const py = 330 + Math.cos(time * 3 + p.phase) * 20;
        
        ctx.fillStyle = `rgba(168, 85, 247, ${0.8 * entanglementStrength})`;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  drawTeleportation() {
    const ctx = this.ctx;
    const time = Date.now() / 1000;

    if (this.currentStep >= 1) {
      ctx.fillStyle = 'rgba(244, 114, 182, 0.8)';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('🔍 贝尔态测量', 150, 380);
    }

    if (this.currentStep >= 2) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.8)';
      ctx.font = '14px Arial';
      ctx.fillText('📡 经典信息', 450, 180);

      const progress = (Date.now() % 3000) / 3000;
      const msgX = 150 + progress * 400;
      
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(msgX, 180, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.currentStep >= 3 && this.teleportationResult) {
      const success = this.teleportationResult.teleportationSuccessful;
      ctx.fillStyle = success ? 'rgba(34, 197, 94, 0.8)' : 'rgba(239, 68, 68, 0.8)';
      ctx.font = '14px Arial';
      ctx.fillText('⚛️ 幺正变换', 750, 380);
    }
  }

  drawParticles() {
    this.particles.forEach((p, index) => {
      this.ctx.fillStyle = `rgba(0, 212, 255, ${p.life})`;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      this.ctx.fill();

      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.01;

      if (p.life <= 0) {
        this.particles.splice(index, 1);
      }
    });
  }

  animate() {
    this.draw();
    requestAnimationFrame(() => this.animate());
  }

  drawBlochSphere() {
    const ctx = this.blochCtx;
    const width = this.blochCanvas.width;
    const height = this.blochCanvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 2 - 30;

    ctx.clearRect(0, 0, width, height);

    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
    gradient.addColorStop(0, 'rgba(15, 23, 42, 0.8)');
    gradient.addColorStop(1, 'rgba(30, 41, 59, 0.3)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(124, 58, 237, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, radius, radius * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(centerX, centerY, radius * 0.3, radius, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 212, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 212, 255, 0.5)';
    ctx.lineWidth = 1.5;
    
    ctx.beginPath();
    ctx.moveTo(centerX - radius, centerY);
    ctx.lineTo(centerX + radius, centerY);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(centerX, centerY - radius);
    ctx.lineTo(centerX, centerY + radius);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0, 212, 255, 0.8)';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('|0⟩', centerX, centerY - radius - 10);
    ctx.fillText('|1⟩', centerX, centerY + radius + 20);
    ctx.fillText('x', centerX + radius + 15, centerY + 5);
    ctx.fillText('-x', centerX - radius - 15, centerY + 5);

    const norm = Math.sqrt(this.alpha ** 2 + this.betaReal ** 2 + this.betaImag ** 2) || 1;
    const alphaNorm = this.alpha / norm;
    const betaRealNorm = this.betaReal / norm;
    const betaImagNorm = this.betaImag / norm;

    const theta = 2 * Math.acos(Math.min(1, Math.abs(alphaNorm)));
    const phi = Math.atan2(betaImagNorm, betaRealNorm);

    const projX = radius * Math.sin(theta) * Math.cos(phi);
    const projZ = radius * Math.cos(theta);

    const screenX = centerX + projX;
    const screenY = centerY - projZ * 0.5;

    ctx.strokeStyle = 'rgba(0, 212, 255, 0.3)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(screenX, screenY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(0, 212, 255, 0.8)';
    ctx.lineWidth = 2;
    const initialGradient = ctx.createRadialGradient(screenX, screenY, 0, screenX, screenY, 12);
    initialGradient.addColorStop(0, '#00d4ff');
    initialGradient.addColorStop(1, 'rgba(0, 212, 255, 0)');
    ctx.fillStyle = initialGradient;
    ctx.beginPath();
    ctx.arc(screenX, screenY, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#00d4ff';
    ctx.beginPath();
    ctx.arc(screenX, screenY, 6, 0, Math.PI * 2);
    ctx.fill();

    if (this.finalState) {
      const finalAlpha = this.finalState.alpha;
      const finalBetaReal = this.finalState.betaReal;
      const finalBetaImag = this.finalState.betaImag;

      const finalNorm = Math.sqrt(finalAlpha ** 2 + finalBetaReal ** 2 + finalBetaImag ** 2) || 1;
      const finalAlphaNorm = finalAlpha / finalNorm;
      const finalBetaRealNorm = finalBetaReal / finalNorm;
      const finalBetaImagNorm = finalBetaImag / finalNorm;

      const finalTheta = 2 * Math.acos(Math.min(1, Math.abs(finalAlphaNorm)));
      const finalPhi = Math.atan2(finalBetaImagNorm, finalBetaRealNorm);

      const finalProjX = radius * Math.sin(finalTheta) * Math.cos(finalPhi);
      const finalProjZ = radius * Math.cos(finalTheta);

      const finalScreenX = centerX + finalProjX;
      const finalScreenY = centerY - finalProjZ * 0.5;

      ctx.strokeStyle = 'rgba(244, 114, 182, 0.3)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(finalScreenX, finalScreenY);
      ctx.stroke();
      ctx.setLineDash([]);

      const finalGradient = ctx.createRadialGradient(finalScreenX, finalScreenY, 0, finalScreenX, finalScreenY, 12);
      finalGradient.addColorStop(0, '#f472b6');
      finalGradient.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = finalGradient;
      ctx.beginPath();
      ctx.arc(finalScreenX, finalScreenY, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(finalScreenX, finalScreenY, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(244, 114, 182, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(screenX, screenY);
      ctx.lineTo(finalScreenX, finalScreenY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = 'rgba(203, 213, 225, 0.6)';
    ctx.font = '10px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('3D 布洛赫球投影', 10, height - 10);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new QuantumTeleportationUI();
});
