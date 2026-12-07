'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  useAgentCompanionStore,
  type AgentInstanceConfig,
} from '../../lib/agents/SonicGardener';
import { useWorldStore } from '../../state/useWorldStore';

/**
 * Presencia visible de los músicos acompañantes (agentes) en la escena.
 *
 * Cada agente activo tiene un halo de anillos que descansa sobre su baliza.
 * Cuando el agente coloca un objeto, el halo viaja hasta ese objeto y muestra
 * durante unos segundos la intención que el agente declaró. Así se ve quién
 * añadió qué, y por qué.
 */

/** Las mismas posiciones de reposo que usa la baliza de cada agente. */
const HOME_POSITIONS: [number, number, number][] = [
  [-3.5, 2.2, -3.5],
  [3.5, 2.2, -3.5],
  [0, 2.6, -4.5],
];

const AGENT_COLORS = ['#0891b2', '#7c3aed', '#ea580c'];

/** Segundos que el halo se queda sobre el objeto recién colocado. */
const VISIT_SECONDS = 6;

/** Las intenciones de espera no explican una acción: no se muestran en la ficha. */
const isIdleIntention = (text: string) => /^(Escuchando|En reposo)/.test(text);

function findObjectPosition(objectId: string): [number, number, number] | null {
  for (const grid of useWorldStore.getState().grids.values()) {
    const found = grid.objects.find((o) => o.id === objectId);
    if (found) return found.position;
  }
  return null;
}

interface Visit {
  objectId: string;
  intention: string;
}

function AgentHalo({ agent, index }: { agent: AgentInstanceConfig; index: number }) {
  const color = AGENT_COLORS[index % AGENT_COLORS.length];
  const home = HOME_POSITIONS[index % HOME_POSITIONS.length];

  const group = useRef<THREE.Group>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const ringC = useRef<THREE.Mesh>(null);
  const target = useRef(new THREE.Vector3(...home));
  const knownIds = useRef<Set<string> | null>(null);
  const lastIntention = useRef('');
  const [visit, setVisit] = useState<Visit | null>(null);

  // Recordar la última intención que explica una acción
  useEffect(() => {
    if (!isIdleIntention(agent.currentIntention)) lastIntention.current = agent.currentIntention;
  }, [agent.currentIntention]);

  // Detectar el objeto que el agente acaba de colocar
  useEffect(() => {
    if (knownIds.current === null) {
      knownIds.current = new Set(agent.ownedObjectIds);
      return;
    }
    const fresh = agent.ownedObjectIds.find((id) => !knownIds.current!.has(id));
    knownIds.current = new Set(agent.ownedObjectIds);
    if (!fresh) return;
    const intention = isIdleIntention(agent.currentIntention)
      ? lastIntention.current
      : agent.currentIntention;
    setVisit({ objectId: fresh, intention });
  }, [agent.ownedObjectIds, agent.currentIntention]);

  // Tras la visita, el halo vuelve a su baliza
  useEffect(() => {
    if (!visit) return;
    const timer = window.setTimeout(() => setVisit(null), VISIT_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [visit]);

  useFrame((_, delta) => {
    const position = visit ? findObjectPosition(visit.objectId) : null;
    if (position) target.current.set(position[0], position[1] + 1.1, position[2]);
    else target.current.set(home[0], home[1], home[2]);
    if (group.current) {
      group.current.position.lerp(target.current, 1 - Math.exp(-delta * 2.6));
    }
    if (ringA.current) ringA.current.rotation.z += delta * 0.9;
    if (ringB.current) ringB.current.rotation.x += delta * 0.6;
    if (ringC.current) ringC.current.rotation.y -= delta * 0.75;
  });

  return (
    <group ref={group} position={home}>
      {/* Velo translúcido */}
      <mesh>
        <sphereGeometry args={[0.62, 24, 16]} />
        <meshBasicMaterial color={color} transparent opacity={visit ? 0.28 : 0.14} depthWrite={false} />
      </mesh>
      {/* Anillos */}
      <mesh ref={ringA}>
        <torusGeometry args={[0.7, 0.022, 8, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} />
      </mesh>
      <mesh ref={ringB} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.58, 0.018, 8, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.7} />
      </mesh>
      <mesh ref={ringC} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.46, 0.015, 8, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.6} />
      </mesh>
      {/* Hilo hasta el objeto que acaba de colocar */}
      {visit && (
        <mesh position={[0, -0.55, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 1.1, 6]} />
          <meshBasicMaterial color={color} transparent opacity={0.8} />
        </mesh>
      )}

      {visit && (
        <Html position={[0.85, 0.35, 0]} distanceFactor={11} zIndexRange={[60, 0]}>
          <div
            className="w-64 px-3 py-2 bg-slate-950/95 border-l-2 font-mono pointer-events-none shadow-xl"
            style={{ borderColor: color }}
            data-testid="agent-intention-card"
          >
            <div className="text-[9px] font-bold tracking-[0.16em] uppercase" style={{ color }}>
              {agent.name}
            </div>
            <div className="text-[8px] tracking-[0.16em] uppercase text-slate-400 mt-1">
              Intención declarada
            </div>
            <div className="text-[11px] leading-snug text-slate-100 mt-0.5 font-sans">
              {visit.intention || 'Añade un objeto para acompañar.'}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

export function AgentPresence3D() {
  const agents = useAgentCompanionStore((s) => s.agents);
  return (
    <group name="agent-presence-3d">
      {agents.map((agent, index) =>
        agent.enabled ? <AgentHalo key={agent.id} agent={agent} index={index} /> : null
      )}
    </group>
  );
}
