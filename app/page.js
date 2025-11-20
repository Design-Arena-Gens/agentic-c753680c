"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export default function Page() {
  const [holeMm, setHoleMm] = useState(3); // di?metro del agujero
  const [isHugeRisk, setIsHugeRisk] = useState(false);
  const [running, setRunning] = useState(true);
  const [waterLevel, setWaterLevel] = useState(100); // %
  const lastTickRef = useRef(0);

  const resistanceOhms = useMemo(() => {
    // Analog?a: Agujero m?s peque?o => mayor resistencia.
    // Usamos una funci?n inversa simple para ilustrar (no realista f?sicamente):
    const minR = 1; // baja resistencia
    const maxR = 100; // alta resistencia
    const normalized = clamp(10 / holeMm, 0, 10); // menor di?metro => valor mayor
    return clamp(Math.round(minR + (normalized / 10) * (maxR - minR)), minR, maxR);
  }, [holeMm]);

  const currentAmps = useMemo(() => {
    // Analog?a simple: I ~ 1/R con una "tensi?n" constante virtual
    const V = 10; // volts (constante pedag?gica)
    return +(V / resistanceOhms).toFixed(2);
  }, [resistanceOhms]);

  const flowRate = useMemo(() => {
    // Caudal visual para drenar el "dep?sito": proporcional al ?rea ~ d^2
    const k = 0.006; // factor de velocidad
    const area = Math.PI * Math.pow(holeMm / 2, 2);
    return k * area; // unidades arbitrarias por segundo
  }, [holeMm]);

  useEffect(() => {
    if (!running) return;
    let rafId;
    const loop = (t) => {
      if (!lastTickRef.current) lastTickRef.current = t;
      const dt = (t - lastTickRef.current) / 1000; // segundos
      lastTickRef.current = t;
      setWaterLevel((prev) => clamp(prev - dt * flowRate * 100, 0, 100));
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [flowRate, running]);

  useEffect(() => {
    if (waterLevel === 0) setRunning(false);
  }, [waterLevel]);

  const setPreset = (size) => {
    if (size === "small") { setHoleMm(2); setIsHugeRisk(false); }
    if (size === "large") { setHoleMm(8); setIsHugeRisk(false); }
    if (size === "huge") { setHoleMm(18); setIsHugeRisk(true); }
    setRunning(true);
  };

  const resetBottle = () => {
    setWaterLevel(100);
    setRunning(true);
  };

  return (
    <div className="container">
      <div className="header">
        <span className="badge">?? Analog?a: Agua = Electricidad</span>
        <div className="row">
          <button className="button" onClick={resetBottle}>Reiniciar botella</button>
          <button className={`button ${running ? "active" : ""}`} onClick={() => setRunning((r) => !r)}>
            {running ? "Pausar" : "Reanudar"}
          </button>
        </div>
      </div>

      <h1 className="title">Corriente y resistencia con una botella de agua</h1>
      <p className="subtitle">El agua que sale representa la corriente el?ctrica. El tama?o del agujero representa la resistencia.</p>

      <div className="grid">
        <div className="panel">
          <div className="canvasWrap">
            <Scene waterLevel={waterLevel} holeMm={holeMm} huge={isHugeRisk} />
          </div>
          <p className="legend">Nivel de agua visual y chorro proporcional al tama?o del agujero.</p>
        </div>

        <div className="controls">
          <div className="panel">
            <div className="row" style={{justifyContent:'space-between'}}>
              <strong>Tapas r?pidas</strong>
              <div className="row">
                <button className={`button ${holeMm<=3 && !isHugeRisk? 'active':''}`} onClick={()=>setPreset('small')}>Agujero peque?o</button>
                <button className={`button ${holeMm>=8 && !isHugeRisk? 'active':''}`} onClick={()=>setPreset('large')}>Agujero grande</button>
                <button className={`button danger ${isHugeRisk? 'active':''}`} onClick={()=>setPreset('huge')}>Enorme (riesgo)</button>
              </div>
            </div>
            <div style={{height:8}}/>
            <label>
              Tama?o del agujero: {holeMm} mm
              <input className="slider" type="range" min={1} max={20} step={1} value={holeMm} onChange={(e)=>{ setHoleMm(parseInt(e.target.value,10)); setIsHugeRisk(parseInt(e.target.value,10) >= 16); setRunning(true); }} />
            </label>
          </div>

          <div className="kpi">
            <div className="kpiItem">
              <div className="kpiLabel">Resistencia (?) ? m?s peque?o = m?s resistencia</div>
              <div className="kpiValue">{resistanceOhms}</div>
            </div>
            <div className="kpiItem">
              <div className="kpiLabel">Corriente (A) ? con voltaje fijo</div>
              <div className="kpiValue">{currentAmps}</div>
            </div>
            <div className="kpiItem">
              <div className="kpiLabel">Nivel de agua restante</div>
              <div className="kpiValue">{waterLevel.toFixed(0)}%</div>
            </div>
          </div>

          <div className="panel footer">
            <strong>Por qu? funciona:</strong> Ves c?mo la resistencia (agujero peque?o) frena la corriente (agua que sale). Un agujero enorme deja salir mucho caudal r?pidamente ? igual que un cable sin resistencia adecuada puede implicar riesgo.
          </div>
        </div>
      </div>
    </div>
  );
}

function Scene({ waterLevel, holeMm, huge }) {
  const width = 520;
  const height = 440;
  const bottleX = 110;
  const bottleY = 40;
  const bottleW = 220;
  const bottleH = 360;
  const radius = 28;

  const waterTop = bottleY + (1 - waterLevel / 100) * (bottleH - 12);

  const streamLen = useMemo(() => clamp((holeMm - 1) * 10 + 10, 10, 260), [holeMm]);
  const streamWidth = useMemo(() => clamp(holeMm * 1.2, 2, 16), [holeMm]);

  const streamColor = huge ? "#fecaca" : "#22d3ee"; // rojo claro para riesgo, cian para normal

  return (
    <svg className="svgCanvas" viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <linearGradient id="gBottle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1f2937" />
          <stop offset="100%" stopColor="#0b1220" />
        </linearGradient>
        <linearGradient id="gWater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      {/* Sombra de fondo */}
      <rect x="0" y="0" width={width} height={height} fill="transparent" />

      {/* Botella */}
      <g>
        <rect x={bottleX} y={bottleY} width={bottleW} height={bottleH} rx={radius} ry={radius} fill="url(#gBottle)" stroke="#334155" strokeWidth="2" />
        {/* Cuello */}
        <rect x={bottleX + bottleW/2 - 24} y={bottleY - 28} width={48} height={28} rx={10} fill="#1f2937" stroke="#334155" />

        {/* Agua dentro */}
        <clipPath id="clipBottle">
          <rect x={bottleX+2} y={bottleY+2} width={bottleW-4} height={bottleH-4} rx={radius-6} ry={radius-6} />
        </clipPath>
        <g clipPath="url(#clipBottle)">
          <rect x={bottleX+2} y={waterTop} width={bottleW-4} height={bottleY + bottleH - waterTop - 2} fill="url(#gWater)" />
          {/* Ondas simples */}
          <path d={`M ${bottleX+10} ${waterTop+8} q 22 -8 44 0 t 44 0 t 44 0 t 44 0 t 44 0`} stroke="#a5f3fc" strokeOpacity="0.5" fill="none" />
        </g>

        {/* Agujero (abajo-centro) */}
        <circle cx={bottleX + bottleW/2} cy={bottleY + bottleH - 8} r={Math.max(2, holeMm/3)} fill="#0ea5e9" stroke="#0369a1" />
      </g>

      {/* Chorro de agua */}
      <g>
        <rect x={bottleX + bottleW/2 - streamWidth/2}
              y={bottleY + bottleH - 8}
              width={streamWidth}
              height={streamLen}
              fill={streamColor}
              opacity={0.85}
              rx={streamWidth/2}
        />
        {/* Gotas decorativas */}
        <circle cx={bottleX + bottleW/2 - streamWidth}
                cy={bottleY + bottleH - 8 + streamLen*0.6}
                r={Math.max(1.5, streamWidth*0.25)}
                fill={streamColor} opacity="0.7" />
        <circle cx={bottleX + bottleW/2 + streamWidth}
                cy={bottleY + bottleH - 8 + streamLen*0.78}
                r={Math.max(1.2, streamWidth*0.22)}
                fill={streamColor} opacity="0.7" />
      </g>

      {/* Recipiente */}
      <g>
        <rect x={bottleX + bottleW/2 - 110}
              y={bottleY + bottleH - 8 + streamLen}
              width={220}
              height={36}
              rx={10}
              fill="#0b1220"
              stroke="#334155"
        />
        <rect x={bottleX + bottleW/2 - 108}
              y={bottleY + bottleH - 8 + streamLen + 2}
              width={216}
              height={8}
              rx={4}
              fill="#172554"
        />
      </g>

      {/* Indicadores */}
      <g>
        <text x={width - 16} y={26} textAnchor="end" fill="#9ca3af" fontSize="12">Agujero: {holeMm} mm</text>
        <text x={width - 16} y={44} textAnchor="end" fill="#9ca3af" fontSize="12">R (?): {Math.round(10 / (holeMm||1) * 10)}</text>
        {huge && (
          <g>
            <text x={width - 16} y={66} textAnchor="end" fill="#fecaca" fontSize="12">?Cuidado! Caudal muy alto</text>
          </g>
        )}
      </g>
    </svg>
  );
}
