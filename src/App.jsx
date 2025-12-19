import React, { useState, useMemo } from 'react';
import './App.css';

// DH Transformation Matrix calculation
function dhTransform(theta, d, a, alpha) {
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  const ca = Math.cos(alpha);
  const sa = Math.sin(alpha);
  
  return [
    [ct, -st * ca, st * sa, a * ct],
    [st, ct * ca, -ct * sa, a * st],
    [0, sa, ca, d],
    [0, 0, 0, 1]
  ];
}

// Matrix multiplication
function matMul(A, B) {
  const result = [];
  for (let i = 0; i < 4; i++) {
    result[i] = [];
    for (let j = 0; j < 4; j++) {
      result[i][j] = 0;
      for (let k = 0; k < 4; k++) {
        result[i][j] += A[i][k] * B[k][j];
      }
    }
  }
  return result;
}

// Extract position from transformation matrix
function getPosition(T) {
  return [T[0][3], T[1][3], T[2][3]];
}

// Extract Z-axis direction from transformation matrix
function getZAxis(T) {
  return [T[0][2], T[1][2], T[2][2]];
}

// Extract X-axis direction from transformation matrix
function getXAxis(T) {
  return [T[0][0], T[1][0], T[2][0]];
}

// 3D to 2D isometric projection
function project3D(x, y, z, rotX, rotZ, scale, offsetX, offsetY) {
  // Rotate around Z axis
  const cosZ = Math.cos(rotZ);
  const sinZ = Math.sin(rotZ);
  const x1 = x * cosZ - y * sinZ;
  const y1 = x * sinZ + y * cosZ;
  const z1 = z;
  
  // Rotate around X axis
  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const x2 = x1;
  const y2 = y1 * cosX - z1 * sinX;
  const z2 = y1 * sinX + z1 * cosX;
  
  // Project to 2D (simple orthographic)
  return {
    x: offsetX + x2 * scale,
    y: offsetY - z2 * scale
  };
}

function Slider({ label, value, onChange, min, max, step = 1, unit = '', color = '#3B82F6' }) {
  return (
    <div className="slider-container">
      <div className="slider-header">
        <span style={{ color }}>{label}</span>
        <span className="slider-value">{value.toFixed(step < 1 ? 2 : 0)}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="slider"
        style={{ accentColor: color }}
      />
    </div>
  );
}

function App() {
  // Joint angles (in degrees for UI, converted to radians for calculation)
  const [theta1, setTheta1] = useState(0);
  const [theta2, setTheta2] = useState(0);
  const [theta3, setTheta3] = useState(0);
  
  // DH parameters
  const [d1, setD1] = useState(0.5);
  const [a2, setA2] = useState(1.0);
  const [a3, setA3] = useState(0.8);
  const [alpha1, setAlpha1] = useState(90);
  
  // View controls
  const [viewRotX, setViewRotX] = useState(0.5);
  const [viewRotZ, setViewRotZ] = useState(0.5);
  
  const scale = 120;
  const offsetX = 300;
  const offsetY = 250;

  // Calculate forward kinematics
  const { positions, frames } = useMemo(() => {
    const t1 = (theta1 * Math.PI) / 180;
    const t2 = (theta2 * Math.PI) / 180;
    const t3 = (theta3 * Math.PI) / 180;
    const a1 = (alpha1 * Math.PI) / 180;
    
    // Identity matrix for base frame
    const T0 = [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1]
    ];
    
    // DH transformations
    const T01 = dhTransform(t1, d1, 0, a1);
    const T12 = dhTransform(t2, 0, a2, 0);
    const T23 = dhTransform(t3, 0, a3, 0);
    
    // Chain transformations
    const T02 = matMul(T01, T12);
    const T03 = matMul(T02, T23);
    
    return {
      positions: [
        getPosition(T0),
        getPosition(T01),
        getPosition(T02),
        getPosition(T03),
      ],
      frames: [
        { T: T0, name: 'Base (Frame 0)' },
        { T: T01, name: 'Shoulder (Frame 1)' },
        { T: T02, name: 'Elbow (Frame 2)' },
        { T: T03, name: 'Wrist (Frame 3)' },
      ]
    };
  }, [theta1, theta2, theta3, d1, a2, a3, alpha1]);

  // Project all points
  const projectedPositions = positions.map(p => 
    project3D(p[0], p[1], p[2], viewRotX, viewRotZ, scale, offsetX, offsetY)
  );

  // Draw coordinate frame axes
  const drawFrame = (T, length = 0.3) => {
    const origin = getPosition(T);
    const xAxis = getXAxis(T);
    const zAxis = getZAxis(T);
    
    const o = project3D(origin[0], origin[1], origin[2], viewRotX, viewRotZ, scale, offsetX, offsetY);
    const xEnd = project3D(
      origin[0] + xAxis[0] * length,
      origin[1] + xAxis[1] * length,
      origin[2] + xAxis[2] * length,
      viewRotX, viewRotZ, scale, offsetX, offsetY
    );
    const zEnd = project3D(
      origin[0] + zAxis[0] * length,
      origin[1] + zAxis[1] * length,
      origin[2] + zAxis[2] * length,
      viewRotX, viewRotZ, scale, offsetX, offsetY
    );
    
    return (
      <g>
        <line x1={o.x} y1={o.y} x2={xEnd.x} y2={xEnd.y} stroke="#EF4444" strokeWidth="2" markerEnd="url(#arrowRed)" />
        <line x1={o.x} y1={o.y} x2={zEnd.x} y2={zEnd.y} stroke="#3B82F6" strokeWidth="2" markerEnd="url(#arrowBlue)" />
      </g>
    );
  };

  // Draw grid
  const drawGrid = () => {
    const lines = [];
    const gridSize = 2;
    const step = 0.5;
    
    for (let i = -gridSize; i <= gridSize; i += step) {
      const p1 = project3D(i, -gridSize, 0, viewRotX, viewRotZ, scale, offsetX, offsetY);
      const p2 = project3D(i, gridSize, 0, viewRotX, viewRotZ, scale, offsetX, offsetY);
      const p3 = project3D(-gridSize, i, 0, viewRotX, viewRotZ, scale, offsetX, offsetY);
      const p4 = project3D(gridSize, i, 0, viewRotX, viewRotZ, scale, offsetX, offsetY);
      
      lines.push(
        <line key={`gx${i}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#374151" strokeWidth="0.5" />,
        <line key={`gy${i}`} x1={p3.x} y1={p3.y} x2={p4.x} y2={p4.y} stroke="#374151" strokeWidth="0.5" />
      );
    }
    return lines;
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <h1>Interactive DH Parameter Visualization</h1>
        <p className="subtitle">3-DOF Anthropomorphic Arm — Learn Denavit-Hartenberg Convention</p>
      </header>

      <div className="main-content">
        {/* 3D Visualization */}
        <div className="panel visualization-panel">
          <svg width="600" height="450" className="visualization-svg">
            <defs>
              <marker id="arrowRed" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="#EF4444" />
              </marker>
              <marker id="arrowBlue" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="#3B82F6" />
              </marker>
            </defs>
            
            {/* Grid */}
            {drawGrid()}
            
            {/* World axes */}
            <g opacity="0.5">
              {(() => {
                const o = project3D(0, 0, 0, viewRotX, viewRotZ, scale, offsetX, offsetY);
                const x = project3D(2, 0, 0, viewRotX, viewRotZ, scale, offsetX, offsetY);
                const y = project3D(0, 2, 0, viewRotX, viewRotZ, scale, offsetX, offsetY);
                const z = project3D(0, 0, 2, viewRotX, viewRotZ, scale, offsetX, offsetY);
                return (
                  <>
                    <line x1={o.x} y1={o.y} x2={x.x} y2={x.y} stroke="#EF4444" strokeWidth="1" strokeDasharray="4" />
                    <line x1={o.x} y1={o.y} x2={y.x} y2={y.y} stroke="#10B981" strokeWidth="1" strokeDasharray="4" />
                    <line x1={o.x} y1={o.y} x2={z.x} y2={z.y} stroke="#3B82F6" strokeWidth="1" strokeDasharray="4" />
                    <text x={x.x + 5} y={x.y} fill="#EF4444" fontSize="12">X</text>
                    <text x={y.x + 5} y={y.y} fill="#10B981" fontSize="12">Y</text>
                    <text x={z.x + 5} y={z.y} fill="#3B82F6" fontSize="12">Z</text>
                  </>
                );
              })()}
            </g>
            
            {/* Robot arm links */}
            <polyline
              points={projectedPositions.map(p => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="#F59E0B"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            
            {/* Joints */}
            {projectedPositions.map((p, i) => (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r={i === 3 ? 10 : 8} 
                  fill={i === 3 ? '#10B981' : i === 0 ? '#6B7280' : '#F59E0B'} 
                  stroke="white" strokeWidth="2" 
                />
                <text x={p.x + 15} y={p.y + 5} fill="#9CA3AF" fontSize="11">
                  {['Base', 'Shoulder', 'Elbow', 'End'][i]}
                </text>
              </g>
            ))}
            
            {/* Coordinate frames at each joint */}
            {frames.map((frame, i) => (
              <g key={`frame${i}`} opacity="0.7">
                {drawFrame(frame.T, 0.25)}
              </g>
            ))}
            
            {/* Legend */}
            <g transform="translate(10, 20)">
              <text fill="#9CA3AF" fontSize="11">Axes: </text>
              <line x1="40" y1="-3" x2="60" y2="-3" stroke="#EF4444" strokeWidth="2" />
              <text x="65" fill="#EF4444" fontSize="10">X</text>
              <line x1="80" y1="-3" x2="100" y2="-3" stroke="#3B82F6" strokeWidth="2" />
              <text x="105" fill="#3B82F6" fontSize="10">Z</text>
            </g>
            
            {/* End-effector position display */}
            <g transform="translate(10, 420)">
              <text fill="#10B981" fontSize="12" fontFamily="monospace">
                End-effector: ({positions[3][0].toFixed(2)}, {positions[3][1].toFixed(2)}, {positions[3][2].toFixed(2)})
              </text>
            </g>
          </svg>
          
          {/* View controls */}
          <div className="view-controls">
            <div className="view-control">
              <label>View Rotation X</label>
              <input type="range" min="0" max={Math.PI} step="0.05" value={viewRotX}
                onChange={(e) => setViewRotX(parseFloat(e.target.value))}
              />
            </div>
            <div className="view-control">
              <label>View Rotation Z</label>
              <input type="range" min="0" max={Math.PI * 2} step="0.05" value={viewRotZ}
                onChange={(e) => setViewRotZ(parseFloat(e.target.value))}
              />
            </div>
          </div>
        </div>

        {/* Controls Panel */}
        <div className="panel controls-panel">
          <h2 className="panel-title" style={{ color: '#F59E0B' }}>Joint Angles (θ)</h2>
          
          <Slider label="θ₁ (Shoulder rotation)" value={theta1} onChange={setTheta1}
            min={-180} max={180} unit="°" color="#F59E0B" />
          <Slider label="θ₂ (Shoulder flexion)" value={theta2} onChange={setTheta2}
            min={-180} max={180} unit="°" color="#F59E0B" />
          <Slider label="θ₃ (Elbow flexion)" value={theta3} onChange={setTheta3}
            min={-180} max={180} unit="°" color="#F59E0B" />

          <h2 className="panel-title" style={{ color: '#A855F7', marginTop: '1.5rem' }}>DH Parameters</h2>
          
          <Slider label="d₁ (Shoulder height)" value={d1} onChange={setD1}
            min={0} max={1.5} step={0.05} unit="m" color="#A855F7" />
          <Slider label="a₂ (Upper arm length)" value={a2} onChange={setA2}
            min={0.2} max={2.0} step={0.05} unit="m" color="#A855F7" />
          <Slider label="a₃ (Forearm length)" value={a3} onChange={setA3}
            min={0.2} max={1.5} step={0.05} unit="m" color="#A855F7" />
          <Slider label="α₁ (Joint 1 twist)" value={alpha1} onChange={setAlpha1}
            min={0} max={180} unit="°" color="#A855F7" />

          {/* DH Table */}
          <div className="dh-table">
            <h3>Current DH Table</h3>
            <table>
              <thead>
                <tr>
                  <th>Joint</th>
                  <th>θ</th>
                  <th>d</th>
                  <th>a</th>
                  <th>α</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>1</td>
                  <td className="variable">{theta1}°</td>
                  <td>{d1.toFixed(2)}</td>
                  <td>0</td>
                  <td>{alpha1}°</td>
                </tr>
                <tr>
                  <td>2</td>
                  <td className="variable">{theta2}°</td>
                  <td>0</td>
                  <td>{a2.toFixed(2)}</td>
                  <td>0°</td>
                </tr>
                <tr>
                  <td>3</td>
                  <td className="variable">{theta3}°</td>
                  <td>0</td>
                  <td>{a3.toFixed(2)}</td>
                  <td>0°</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Quick presets */}
          <div className="presets">
            <h3>Quick Presets</h3>
            <div className="preset-buttons">
              <button onClick={() => { setTheta1(0); setTheta2(0); setTheta3(0); }}>
                Home Position
              </button>
              <button onClick={() => { setTheta1(0); setTheta2(90); setTheta3(0); }}>
                Reach Up
              </button>
              <button onClick={() => { setTheta1(45); setTheta2(45); setTheta3(-45); }}>
                Natural Pose
              </button>
              <button onClick={() => { setTheta1(90); setTheta2(0); setTheta3(-90); }}>
                Folded
              </button>
            </div>
          </div>
        </div>

        {/* Info Panel */}
        <div className="panel info-panel">
          <h2 className="panel-title" style={{ color: '#10B981' }}>Frame Positions</h2>
          
          {frames.map((frame, i) => (
            <div key={i} className="frame-info">
              <div className="frame-name" style={{
                color: i === 0 ? '#6B7280' : i === 3 ? '#10B981' : '#F59E0B'
              }}>
                {frame.name}
              </div>
              <div className="frame-coords">
                x: {positions[i][0].toFixed(3)}<br/>
                y: {positions[i][1].toFixed(3)}<br/>
                z: {positions[i][2].toFixed(3)}
              </div>
            </div>
          ))}
          
          {/* Explanation */}
          <div className="insight-box">
            <h3>Key Insight</h3>
            <p>
              <strong>α₁ = 90°</strong> tilts the z-axis from vertical to horizontal. 
              This allows Joint 2 to rotate the arm up/down (shoulder flexion) instead of left/right.
            </p>
            <p style={{ marginTop: '0.5rem' }}>
              Try setting α₁ = 0° to see what happens when there's no twist!
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="footer">
        <p>
          Created by <a href="https://linkedin.com/in/gizem-ozkaya" target="_blank" rel="noopener noreferrer">Gizem Özkaya</a> | 
          Biomechanist → Physical AI | 
          Based on Stanford CS223A
        </p>
        <p className="footer-sub">
          <a href="https://github.com/GizemBio" target="_blank" rel="noopener noreferrer">GitHub</a>
        </p>
      </footer>
    </div>
  );
}

export default App;
