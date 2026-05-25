const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'quantum.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS teleport_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    initial_alpha REAL,
    initial_beta_real REAL,
    initial_beta_imag REAL,
    measurement_result INTEGER,
    final_alpha REAL,
    final_beta_real REAL,
    final_beta_imag REAL,
    fidelity REAL,
    entanglement_degree REAL,
    teleportation_successful INTEGER,
    failure_reason TEXT,
    rho00 REAL,
    rho01_real REAL,
    rho01_imag REAL,
    rho10_real REAL,
    rho10_imag REAL,
    rho11 REAL,
    final_rho00 REAL,
    final_rho01_real REAL,
    final_rho01_imag REAL,
    final_rho10_real REAL,
    final_rho10_imag REAL,
    final_rho11 REAL,
    noise_amplitude_damping REAL,
    noise_phase_damping REAL,
    noise_depolarizing REAL,
    channel_amplitude_damping REAL,
    channel_phase_damping REAL,
    channel_depolarizing REAL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS quantum_states (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    state_type TEXT,
    alpha REAL,
    beta_real REAL,
    beta_imag REAL,
    description TEXT,
    rho00 REAL,
    rho01_real REAL,
    rho01_imag REAL,
    rho10_real REAL,
    rho10_imag REAL,
    rho11 REAL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS fidelity_time_series (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    record_id INTEGER,
    step INTEGER,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    fidelity REAL,
    state_alpha REAL,
    state_beta_real REAL,
    state_beta_imag REAL,
    step_type TEXT,
    FOREIGN KEY (record_id) REFERENCES teleport_records(id)
  )`);
});

function saveTeleportRecord(record) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare(`INSERT INTO teleport_records 
      (initial_alpha, initial_beta_real, initial_beta_imag, 
       measurement_result, final_alpha, final_beta_real, final_beta_imag, fidelity,
       entanglement_degree, teleportation_successful, failure_reason,
       rho00, rho01_real, rho01_imag, rho10_real, rho10_imag, rho11,
       final_rho00, final_rho01_real, final_rho01_imag, final_rho10_real, final_rho10_imag, final_rho11,
       noise_amplitude_damping, noise_phase_damping, noise_depolarizing,
       channel_amplitude_damping, channel_phase_damping, channel_depolarizing)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    
    stmt.run(
      record.initialAlpha,
      record.initialBetaReal,
      record.initialBetaImag,
      record.measurementResult,
      record.finalAlpha,
      record.finalBetaReal,
      record.finalBetaImag,
      record.fidelity,
      record.entanglementDegree || 1.0,
      record.teleportationSuccessful ? 1 : 0,
      record.failureReason || null,
      record.rho00 || null,
      record.rho01Real || null,
      record.rho01Imag || null,
      record.rho10Real || null,
      record.rho10Imag || null,
      record.rho11 || null,
      record.finalRho00 || null,
      record.finalRho01Real || null,
      record.finalRho01Imag || null,
      record.finalRho10Real || null,
      record.finalRho10Imag || null,
      record.finalRho11 || null,
      record.noiseAmplitudeDamping || 0,
      record.noisePhaseDamping || 0,
      record.noiseDepolarizing || 0,
      record.channelAmplitudeDamping || 0,
      record.channelPhaseDamping || 0,
      record.channelDepolarizing || 0,
      function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID });
      }
    );
    stmt.finalize();
  });
}

function getTeleportHistory(limit = 50) {
  return new Promise((resolve, reject) => {
    db.all(`SELECT * FROM teleport_records ORDER BY timestamp DESC LIMIT ?`, [limit], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function getDensityMatrixAnalysis() {
  return new Promise((resolve, reject) => {
    db.all(`SELECT 
      id, timestamp, fidelity, entanglement_degree,
      teleportation_successful, failure_reason,
      rho00, rho01_real, rho01_imag, rho10_real, rho10_imag, rho11,
      final_rho00, final_rho01_real, final_rho01_imag, 
      final_rho10_real, final_rho10_imag, final_rho11,
      noise_amplitude_damping, noise_phase_damping, noise_depolarizing
      FROM teleport_records 
      ORDER BY timestamp DESC 
      LIMIT 100`, [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function saveQuantumState(state) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare(`INSERT INTO quantum_states 
      (state_type, alpha, beta_real, beta_imag, description,
       rho00, rho01_real, rho01_imag, rho10_real, rho10_imag, rho11)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    
    stmt.run(
      state.stateType,
      state.alpha,
      state.betaReal,
      state.betaImag,
      state.description,
      state.rho00 || null,
      state.rho01Real || null,
      state.rho01Imag || null,
      state.rho10Real || null,
      state.rho10Imag || null,
      state.rho11 || null,
      function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID });
      }
    );
    stmt.finalize();
  });
}

function getQuantumStates() {
  return new Promise((resolve, reject) => {
    db.all(`SELECT * FROM quantum_states ORDER BY timestamp DESC`, [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function saveFidelityTimeSeries(recordId, timeSeries) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare(`INSERT INTO fidelity_time_series 
      (record_id, step, fidelity, state_alpha, state_beta_real, state_beta_imag, step_type)
      VALUES (?, ?, ?, ?, ?, ?, ?)`);
    
    db.serialize(() => {
      timeSeries.forEach((point, index) => {
        stmt.run(
          recordId,
          index,
          point.fidelity,
          point.alpha || null,
          point.betaReal || null,
          point.betaImag || null,
          point.stepType || null
        );
      });
      stmt.finalize((err) => {
        if (err) reject(err);
        else resolve({ count: timeSeries.length });
      });
    });
  });
}

function getFidelityTimeSeries(recordId) {
  return new Promise((resolve, reject) => {
    db.all(`SELECT * FROM fidelity_time_series WHERE record_id = ? ORDER BY step ASC`, 
      [recordId], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function getFidelityStatistics() {
  return new Promise((resolve, reject) => {
    db.all(`SELECT 
      strftime('%Y-%m-%d %H:00:00', timestamp) as time_window,
      COUNT(*) as count,
      AVG(fidelity) as avg_fidelity,
      MIN(fidelity) as min_fidelity,
      MAX(fidelity) as max_fidelity,
      AVG(entanglement_degree) as avg_entanglement
      FROM teleport_records
      WHERE timestamp >= datetime('now', '-24 hours')
      GROUP BY time_window
      ORDER BY time_window DESC`, [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

module.exports = {
  saveTeleportRecord,
  getTeleportHistory,
  getDensityMatrixAnalysis,
  saveQuantumState,
  getQuantumStates,
  saveFidelityTimeSeries,
  getFidelityTimeSeries,
  getFidelityStatistics
};
