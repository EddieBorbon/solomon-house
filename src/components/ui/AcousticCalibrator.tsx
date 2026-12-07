'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import * as Tone from 'tone';
import { audioManager } from '../../lib/AudioManager';
import { useUIPanelStore } from '../../state/useUIPanelStore';

/**
 * Calibrador Acústico Básico (roadmap 4.4).
 *
 * Asistente interactivo que reproduce tonos de prueba espacializados en
 * direcciones conocidas (frente, atrás, arriba, abajo, izquierda, derecha)
 * alrededor del oyente, para que el usuario verifique la localización
 * binaural y ajuste manualmente la escala del modelo acústico (atenuación
 * por distancia) según su percepción y auriculares. La calibración se
 * persiste en localStorage y se re-aplica en cada sesión.
 */

const STORAGE_KEY = 'solomon-house:acoustic-calibration';

interface Calibration {
  rolloffFactor: number;
  refDistance: number;
}

/** Desplazamientos relativos a la cabeza: x = derecha, y = arriba, -z = frente. */
const TEST_DIRECTIONS: { label: string; offset: [number, number, number] }[] = [
  { label: 'Frente', offset: [0, 0, -3] },
  { label: 'Atrás', offset: [0, 0, 3] },
  { label: 'Izquierda', offset: [-3, 0, 0] },
  { label: 'Derecha', offset: [3, 0, 0] },
  { label: 'Arriba', offset: [0, 3, 0] },
  { label: 'Abajo', offset: [0, -3, 0] },
];

function loadCalibration(): Calibration | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Calibration) : null;
  } catch {
    return null;
  }
}

type Vec3 = [number, number, number];

const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return l > 1e-6 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 0, 0];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/**
 * Convierte un desplazamiento relativo a la cabeza (x = derecha, y = arriba,
 * -z = frente) en un desplazamiento en el mundo, según hacia dónde mira el
 * oyente. Así «Frente» suena de frente aunque la cámara esté girada.
 */
function headToWorld(offset: Vec3): Vec3 {
  const listener = Tone.getListener();
  let forward = norm([listener.forwardX.value, listener.forwardY.value, listener.forwardZ.value]);
  let up = norm([listener.upX.value, listener.upY.value, listener.upZ.value]);
  let right = norm(cross(forward, up));
  if (Math.hypot(...forward) < 0.5 || Math.hypot(...right) < 0.5) {
    forward = [0, 0, -1];
    up = [0, 1, 0];
    right = [1, 0, 0];
  } else {
    up = cross(right, forward);
  }
  const [x, y, z] = offset;
  return [
    right[0] * x + up[0] * y - forward[0] * z,
    right[1] * x + up[1] * y - forward[1] * z,
    right[2] * x + up[2] * y - forward[2] * z,
  ];
}

interface TestToneHandle {
  /** Nivel del tono de prueba en cada oído (0..1), medido tras la HRTF. */
  getLevels: () => [number, number];
}

const TONE_SECONDS = 1;

/** Reproduce un tono de prueba de 1s en una posición relativa a la cabeza del oyente. */
async function playTestTone(offset: Vec3): Promise<TestToneHandle> {
  await Tone.start();

  const listener = Tone.getListener();
  const world = headToWorld(offset);

  const panner = new Tone.Panner3D({
    panningModel: 'HRTF',
    positionX: listener.positionX.value + world[0],
    positionY: listener.positionY.value + world[1],
    positionZ: listener.positionZ.value + world[2],
  }).toDestination();

  // Medidores por oído: la salida estéreo del panner se separa en izquierda y derecha
  const split = new Tone.Split(2);
  const meterLeft = new Tone.Meter({ normalRange: true, smoothing: 0.5 });
  const meterRight = new Tone.Meter({ normalRange: true, smoothing: 0.5 });
  panner.connect(split);
  split.connect(meterLeft, 0);
  split.connect(meterRight, 1);

  const oscillator = new Tone.Oscillator(440, 'sine').connect(panner);
  oscillator.volume.value = -12;
  oscillator.start();
  oscillator.stop(`+${TONE_SECONDS}`);

  let disposed = false;
  // Liberación explícita de los nodos de prueba (roadmap 2.5)
  setTimeout(() => {
    disposed = true;
    oscillator.dispose();
    panner.dispose();
    split.dispose();
    meterLeft.dispose();
    meterRight.dispose();
  }, TONE_SECONDS * 1000 + 500);

  const read = (meter: Tone.Meter): number => {
    const value = meter.getValue();
    const level = Array.isArray(value) ? value[0] : value;
    return Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 0;
  };
  return { getLevels: () => (disposed ? [0, 0] : [read(meterLeft), read(meterRight)]) };
}

/** Posición del punto de la fuente en cada vista del diagrama (planta y perfil). */
const TOP_VIEW: Record<string, [number, number]> = {
  Frente: [90, 28], 'Atrás': [90, 152], Izquierda: [28, 90], Derecha: [152, 90], Arriba: [90, 90], Abajo: [90, 90],
};
const SIDE_VIEW: Record<string, [number, number]> = {
  Frente: [332, 90], 'Atrás': [208, 90], Izquierda: [270, 90], Derecha: [270, 90], Arriba: [270, 28], Abajo: [270, 152],
};

/**
 * Cabeza virtual: muestra, vista desde arriba y de perfil, de dónde viene el
 * tono de prueba, y el nivel que llega a cada oído.
 */
function VirtualHead({
  active,
  levels,
  onPick,
}: {
  active: string | null;
  levels: [number, number];
  onPick: (label: string) => void;
}) {
  const top = active ? TOP_VIEW[active] : null;
  const side = active ? SIDE_VIEW[active] : null;
  // Escala en decibelios (-54 dB .. -6 dB) para que el medidor se lea bien
  const width = (level: number) =>
    `${Math.max(0, Math.min(100, ((20 * Math.log10(level + 1e-6) + 54) / 48) * 100))}%`;
  const label = (name: string, x: number, y: number, anchor: 'start' | 'middle' | 'end' = 'middle') => (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      onClick={() => onPick(name)}
      className={`cursor-pointer select-none ${active === name ? 'fill-amber-300' : 'fill-gray-400 hover:fill-cyan-300'}`}
      style={{ fontSize: 9, letterSpacing: '0.08em' }}
    >
      {name.toUpperCase()}
    </text>
  );
  const source = (pos: [number, number] | null, cx: number) =>
    pos && (
      <g>
        <line x1={cx} y1={90} x2={pos[0]} y2={pos[1]} stroke="#fcd34d" strokeWidth={1} strokeDasharray="3 3" />
        <circle cx={pos[0]} cy={pos[1]} r={9} fill="none" stroke="#fcd34d" strokeWidth={1} opacity={0.6}>
          <animate attributeName="r" values="5;14" dur="1s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0" dur="1s" repeatCount="indefinite" />
        </circle>
        <circle cx={pos[0]} cy={pos[1]} r={5} fill="#fcd34d" />
      </g>
    );

  return (
    <div className="border border-white/10 rounded-lg p-2 bg-white/[0.03]">
      <svg viewBox="0 0 360 180" className="w-full" role="img" aria-label="Cabeza virtual con la dirección del tono de prueba">
        {/* Vista desde arriba */}
        <circle cx={90} cy={90} r={62} fill="none" stroke="#334155" strokeDasharray="2 4" />
        <ellipse cx={69} cy={90} rx={3.5} ry={7} fill="#0f172a" stroke="#94a3b8" />
        <ellipse cx={111} cy={90} rx={3.5} ry={7} fill="#0f172a" stroke="#94a3b8" />
        <path d="M85 70 L90 60 L95 70 Z" fill="#0f172a" stroke="#94a3b8" />
        <ellipse cx={90} cy={90} rx={20} ry={23} fill="#0f172a" stroke="#e2e8f0" strokeWidth={1.2} />
        {label('Frente', 90, 14)}
        {label('Atrás', 90, 176)}
        {label('Izquierda', 2, 78, 'start')}
        {label('Derecha', 178, 78, 'end')}
        {source(top, 90)}
        <line x1={180} y1={8} x2={180} y2={172} stroke="#1e293b" />
        {/* Vista de perfil (la nariz mira a la derecha) */}
        <circle cx={270} cy={90} r={62} fill="none" stroke="#334155" strokeDasharray="2 4" />
        <path
          d="M250 94 C249 68 285 62 288 84 L296 94 L289 96 L289 105 C284 114 273 111 271 118 L257 118 C258 108 251 105 250 94 Z"
          fill="#0f172a"
          stroke="#e2e8f0"
          strokeWidth={1.2}
        />
        <ellipse cx={267} cy={91} rx={3.5} ry={6.5} fill="#020617" stroke="#94a3b8" />
        {label('Arriba', 270, 14)}
        {label('Abajo', 270, 176)}
        {source(side, 270)}
      </svg>
      <p className="text-[10px] text-gray-500 text-center -mt-1 mb-1">
        Vista desde arriba · vista de perfil · el tono suena a 3 m de tu cabeza
      </p>
      <div className="grid grid-cols-2 gap-3 text-[10px] text-gray-400">
        {(['Oído izquierdo', 'Oído derecho'] as const).map((name, index) => (
          <div key={name}>
            {name}
            <div className="h-1.5 mt-1 bg-white/10 rounded overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-amber-300"
                style={{ width: width(levels[index]) }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AcousticCalibrator() {
  const activeModal = useUIPanelStore((s) => s.activeModal);
  const closeModal = useUIPanelStore((s) => s.closeModal);
  const open = activeModal === 'calibrator';
  const [calibration, setCalibration] = useState<Calibration>({
    rolloffFactor: 2,
    refDistance: 1,
  });
  const [activeDirection, setActiveDirection] = useState<string | null>(null);
  const [levels, setLevels] = useState<[number, number]>([0, 0]);
  const meterLoop = useRef<number | null>(null);

  // Cargar y aplicar la calibración persistida al iniciar la sesión
  useEffect(() => {
    const saved = loadCalibration();
    if (saved) {
      setCalibration(saved);
      audioManager.applySpatialCalibration(saved);
    }
  }, []);

  useEffect(
    () => () => {
      if (meterLoop.current !== null) cancelAnimationFrame(meterLoop.current);
    },
    []
  );

  const applyCalibration = useCallback((updated: Calibration) => {
    setCalibration(updated);
    audioManager.applySpatialCalibration(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Almacenamiento no disponible: la calibración vivirá solo en sesión
    }
  }, []);

  /** Lanza el tono de una dirección y sigue su nivel por oído mientras suena. */
  const playDirection = useCallback(async (label: string) => {
    const direction = TEST_DIRECTIONS.find((d) => d.label === label);
    if (!direction) return;
    setActiveDirection(label);
    const tone = await playTestTone(direction.offset);
    if (meterLoop.current !== null) cancelAnimationFrame(meterLoop.current);
    const until = performance.now() + TONE_SECONDS * 1000 + 300;
    const tick = () => {
      if (performance.now() > until) {
        setLevels([0, 0]);
        meterLoop.current = null;
        return;
      }
      setLevels(tone.getLevels());
      meterLoop.current = requestAnimationFrame(tick);
    };
    meterLoop.current = requestAnimationFrame(tick);
  }, []);

  return (
    <>
      {open && (
        <div
          className="fixed top-14 left-[21rem] w-96 bg-black/95 border border-cyan-500/40 backdrop-blur-md rounded-xl p-4 font-mono text-sm text-gray-200 space-y-4 shadow-2xl"
          // Por encima de las etiquetas HTML de la escena 3D, que usan un z-index muy alto
          style={{ zIndex: 16777300 }}
        >
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-cyan-300 font-bold mb-1">Calibración acústica</h3>
              <p className="text-xs text-gray-400">
                Usa auriculares. Reproduce cada tono y verifica que lo percibes
                en la dirección indicada; ajusta la escala si las distancias no
                se sienten naturales.
              </p>
            </div>
            <button onClick={closeModal} className="text-gray-400 hover:text-white px-1">
              ✕
            </button>
          </div>

          <VirtualHead active={activeDirection} levels={levels} onPick={playDirection} />

          <div className="grid grid-cols-3 gap-1">
            {TEST_DIRECTIONS.map(({ label }) => (
              <button
                key={label}
                onClick={() => playDirection(label)}
                className={`px-2 py-1 rounded text-xs transition-colors ${
                  activeDirection === label ? 'bg-amber-400/30 text-amber-100' : 'bg-white/10 hover:bg-cyan-500/30'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="block">
            <span className="text-xs text-gray-400">
              Escala de atenuación (rolloff): {calibration.rolloffFactor.toFixed(1)}
            </span>
            <input
              type="range"
              min={0.5}
              max={4}
              step={0.1}
              value={calibration.rolloffFactor}
              onChange={(e) =>
                applyCalibration({ ...calibration, rolloffFactor: Number(e.target.value) })
              }
              className="w-full"
            />
          </label>

          <label className="block">
            <span className="text-xs text-gray-400">
              Distancia de referencia: {calibration.refDistance.toFixed(1)} m
            </span>
            <input
              type="range"
              min={0.5}
              max={5}
              step={0.1}
              value={calibration.refDistance}
              onChange={(e) =>
                applyCalibration({ ...calibration, refDistance: Number(e.target.value) })
              }
              className="w-full"
            />
          </label>

          <button
            onClick={() => applyCalibration({ rolloffFactor: 2, refDistance: 1 })}
            className="w-full px-2 py-1 bg-white/10 hover:bg-white/20 rounded text-xs transition-colors"
          >
            Restablecer valores por defecto
          </button>
        </div>
      )}
    </>
  );
}
