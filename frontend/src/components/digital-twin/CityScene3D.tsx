import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, Html, Line, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type { RiskCategory, Zone } from '../../types';
import {
  CAMERA_PRESETS,
  type CameraPresetKey,
  DEFAULT_LAYERS,
  DRAINAGE_PIPES,
  getRoadStatus,
  type LayerVisibility,
  rainfallToWaterY,
  ROAD_SEGMENTS,
  SAFE_ROUTE_POINTS,
  sampleTerrainHeight,
  ZONE_LAYOUTS,
} from '../../utils/cityModel';

const RISK_HEX: Record<RiskCategory, string> = {
  Critical: '#f43f5e',
  High: '#f97316',
  Moderate: '#eab308',
  Low: '#10b981',
};

function deterministic(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** Displaced heightfield terrain mesh colored by elevation */
const TerrainMesh: React.FC<{ wireframe: boolean }> = ({ wireframe }) => {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(13.2, 11.4, 52, 44);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color('#0c1e35');
    const cMid = new THREE.Color('#13233b');
    const cHigh = new THREE.Color('#16383b');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = sampleTerrainHeight(x, z);
      pos.setY(i, y);

      const t = Math.min(1, Math.max(0, (y + 0.3) / 1.15));
      if (t < 0.5) {
        tmp.copy(cLow).lerp(cMid, t * 2);
      } else {
        tmp.copy(cMid).lerp(cHigh, (t - 0.5) * 2);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial
        vertexColors
        roughness={0.86}
        metalness={0.12}
        wireframe={wireframe}
      />
    </mesh>
  );
};

/** Dynamic river & flood inundation plane */
const WaterSurface: React.FC<{ rainfallMm: number }> = ({ rainfallMm }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const targetY = rainfallToWaterY(rainfallMm);

  useFrame((state) => {
    if (!meshRef.current) return;
    const wave = Math.sin(state.clock.elapsedTime * 1.5) * 0.012;
    meshRef.current.position.y = THREE.MathUtils.lerp(
      meshRef.current.position.y,
      targetY + wave,
      0.08
    );
  });

  return (
    <mesh ref={meshRef} position={[0, targetY, 2.3]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[13.1, 6.8]} />
      <meshStandardMaterial
        color="#0284c7"
        emissive="#0369a1"
        emissiveIntensity={0.32}
        transparent
        opacity={0.58}
        roughness={0.18}
        metalness={0.38}
      />
    </mesh>
  );
};

/** Lightweight GPU Points rain particle system */
const RainParticles: React.FC<{ rainfallMm: number }> = ({ rainfallMm }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 420;

  const { geometry, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const vel = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (deterministic(i * 3 + 1) - 0.5) * 14;
      positions[i * 3 + 1] = deterministic(i * 3 + 2) * 8 + 0.5;
      positions[i * 3 + 2] = (deterministic(i * 3 + 3) - 0.5) * 12;
      vel[i] = 4.5 + deterministic(i * 7 + 5) * 3.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, speeds: vel };
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const intensityScale = 0.35 + (rainfallMm / 200) * 1.35;

  useFrame((_state, delta) => {
    if (!pointsRef.current) return;
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = pos.getY(i) - speeds[i] * intensityScale * delta;
      if (y < 0) y = 8.2;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  });

  if (rainfallMm < 25) return null;

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        color="#7dd3fc"
        size={0.075}
        transparent
        opacity={Math.min(0.85, 0.25 + (rainfallMm / 200) * 0.55)}
        depthWrite={false}
      />
    </points>
  );
};

/** Flood-aware road segments */
const RoadNetwork: React.FC<{ rainfallMm: number }> = ({ rainfallMm }) => {
  return (
    <group>
      {ROAD_SEGMENTS.map((road) => {
        const { status } = getRoadStatus(road, rainfallMm);
        const y = sampleTerrainHeight(road.x, road.z) + (road.isBridge ? 0.22 : 0.04);
        const color =
          status === 'Flooded' ? '#f43f5e' : status === 'Caution' ? '#f59e0b' : '#334155';
        const emissive =
          status === 'Flooded' ? '#e11d48' : status === 'Caution' ? '#b45309' : '#0f172a';
        return (
          <mesh
            key={road.id}
            position={[road.x, y, road.z]}
            rotation={[0, road.rotationY, 0]}
            receiveShadow
          >
            <boxGeometry args={[road.length, road.isBridge ? 0.08 : 0.035, road.width]} />
            <meshStandardMaterial
              color={color}
              emissive={emissive}
              emissiveIntensity={status === 'Flooded' ? 0.55 : status === 'Caution' ? 0.3 : 0.05}
              roughness={0.7}
            />
          </mesh>
        );
      })}
    </group>
  );
};

/** Drainage stormwater conduits leading to the river */
const DrainageLayer: React.FC = () => (
  <group>
    {DRAINAGE_PIPES.map((pipe) => {
      const pts = pipe.points.map(
        ([x, yOff, z]) => [x, sampleTerrainHeight(x, z) + yOff, z] as [number, number, number]
      );
      return (
        <group key={pipe.id}>
          <Line points={pts} color="#22d3ee" lineWidth={2.5} dashed dashSize={0.22} gapSize={0.14} />
          {pts.map((p, idx) => (
            <mesh key={`${pipe.id}-n-${idx}`} position={p}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial color="#06b6d4" emissive="#22d3ee" emissiveIntensity={0.7} />
            </mesh>
          ))}
        </group>
      );
    })}
  </group>
);

/** Smooth camera preset controller */
const CameraController: React.FC<{
  preset: CameraPresetKey | null;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}> = ({ preset, controlsRef }) => {
  const { camera } = useThree();
  const activeTarget = useRef<THREE.Vector3 | null>(null);
  const activePos = useRef<THREE.Vector3 | null>(null);

  useEffect(() => {
    if (!preset) return;
    const cfg = CAMERA_PRESETS[preset];
    activePos.current = new THREE.Vector3(...cfg.position);
    activeTarget.current = new THREE.Vector3(...cfg.target);
  }, [preset]);

  useFrame(() => {
    if (!activePos.current || !activeTarget.current || !controlsRef.current) return;
    camera.position.lerp(activePos.current, 0.08);
    controlsRef.current.target.lerp(activeTarget.current, 0.08);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(activePos.current) < 0.05 &&
      controlsRef.current.target.distanceTo(activeTarget.current) < 0.05
    ) {
      activePos.current = null;
      activeTarget.current = null;
    }
  });

  return null;
};

interface CityProps {
  zones: Zone[];
  selectedZoneCode: string | null;
  onSelectZone?: (zone: Zone) => void;
  rainfallMm?: number;
  heightClass?: string;
  layers?: LayerVisibility;
  cameraPreset?: CameraPresetKey | null;
}

const CityBlockGroup: React.FC<{
  zones: Zone[];
  selectedZoneCode: string | null;
  onSelectZone?: (zone: Zone) => void;
  rainfallMm: number;
  layers: LayerVisibility;
}> = ({ zones, selectedZoneCode, onSelectZone, rainfallMm, layers }) => {
  const cityAssets = useMemo(() => {
    return ZONE_LAYOUTS.map((layout, zIdx) => {
      const buildings: Array<{ x: number; z: number; w: number; d: number; h: number }> = [];
      for (let i = 0; i < layout.bCount; i++) {
        const s = zIdx * 100 + i * 19;
        const bx = layout.x + (deterministic(s + 1) - 0.5) * (layout.w - 0.75);
        const bz = layout.z + (deterministic(s + 2) - 0.5) * (layout.d - 0.75);
        const bw =
          layout.style === 'industrial'
            ? 0.58 + deterministic(s + 3) * 0.36
            : 0.32 + deterministic(s + 3) * 0.36;
        const bd =
          layout.style === 'industrial'
            ? 0.45 + deterministic(s + 4) * 0.32
            : 0.32 + deterministic(s + 4) * 0.36;
        const bh = 0.42 + deterministic(s + 5) * layout.maxH;
        buildings.push({ x: bx, z: bz, w: bw, d: bd, h: bh });
      }
      const trees =
        layout.style === 'greenbelt'
          ? Array.from({ length: 12 }, (_, ti) => {
              const s = 900 + ti * 31;
              return {
                x: layout.x + (deterministic(s + 1) - 0.5) * (layout.w - 0.4),
                z: layout.z + (deterministic(s + 2) - 0.5) * (layout.d - 0.4),
                h: 0.25 + deterministic(s + 3) * 0.22,
              };
            })
          : [];
      return { code: layout.code, style: layout.style, buildings, trees };
    });
  }, []);

  const safeRouteElevated = useMemo(
    () =>
      SAFE_ROUTE_POINTS.map(
        ([x, yOff, z]) => [x, sampleTerrainHeight(x, z) + yOff * 0.65, z] as [number, number, number]
      ),
    []
  );

  return (
    <group>
      {/* Plinth skirt */}
      <mesh position={[0, -0.58, 0]} receiveShadow>
        <boxGeometry args={[13.2, 0.52, 11.4]} />
        <meshStandardMaterial color="#070d1a" roughness={0.92} metalness={0.18} />
      </mesh>

      <TerrainMesh wireframe={layers.wireframe} />

      {layers.roads && <RoadNetwork rainfallMm={rainfallMm} />}
      {layers.drainage && <DrainageLayer />}

      {layers.safeRoute && (
        <Line
          points={safeRouteElevated}
          color="#10b981"
          lineWidth={3.5}
          dashed
          dashSize={0.35}
          gapSize={0.18}
        />
      )}

      {/* Zones, buildings, trees & labels */}
      {ZONE_LAYOUTS.map((layout, idx) => {
        const zone = zones.find((z) => z.zone_code === layout.code);
        const risk: RiskCategory = zone?.risk_category || 'Moderate';
        const color = RISK_HEX[risk];
        const isSelected = selectedZoneCode === layout.code;
        const baseY = sampleTerrainHeight(layout.x, layout.z);
        const assets = cityAssets[idx];

        return (
          <group
            key={layout.code}
            onClick={(e) => {
              e.stopPropagation();
              if (zone && onSelectZone) onSelectZone(zone);
            }}
          >
            {/* Risk overlay pad */}
            {layers.riskPads && (
              <mesh position={[layout.x, baseY + 0.03, layout.z]} receiveShadow>
                <boxGeometry args={[layout.w, 0.04, layout.d]} />
                <meshStandardMaterial
                  color={isSelected ? '#22d3ee' : color}
                  emissive={isSelected ? '#0891b2' : color}
                  emissiveIntensity={isSelected ? 0.55 : 0.18}
                  transparent
                  opacity={isSelected ? 0.62 : 0.34}
                  roughness={0.35}
                />
              </mesh>
            )}

            {/* Buildings */}
            {layers.buildings &&
              assets.buildings.map((b, bi) => {
                const by = sampleTerrainHeight(b.x, b.z);
                return (
                  <group key={`${layout.code}-b-${bi}`}>
                    <mesh
                      position={[b.x, by + b.h / 2, b.z]}
                      castShadow
                      receiveShadow
                    >
                      <boxGeometry args={[b.w, b.h, b.d]} />
                      <meshStandardMaterial
                        color={isSelected ? '#67e8f9' : '#334155'}
                        emissive={isSelected ? '#0e7490' : color}
                        emissiveIntensity={isSelected ? 0.3 : 0.07}
                        roughness={0.36}
                        metalness={0.58}
                      />
                    </mesh>
                    {/* Rooftop accent rim for taller commercial/mixed towers */}
                    {b.h > 1.35 && (
                      <mesh position={[b.x, by + b.h + 0.03, b.z]}>
                        <boxGeometry args={[b.w * 0.72, 0.05, b.d * 0.72]} />
                        <meshStandardMaterial
                          color={isSelected ? '#cffafe' : color}
                          emissive={isSelected ? '#22d3ee' : color}
                          emissiveIntensity={0.45}
                        />
                      </mesh>
                    )}
                  </group>
                );
              })}

            {/* Greenbelt stylized trees */}
            {layers.buildings &&
              assets.trees.map((t, ti) => {
                const ty = sampleTerrainHeight(t.x, t.z);
                return (
                  <mesh key={`${layout.code}-t-${ti}`} position={[t.x, ty + t.h / 2, t.z]} castShadow>
                    <coneGeometry args={[0.13, t.h, 6]} />
                    <meshStandardMaterial color="#059669" roughness={0.85} />
                  </mesh>
                );
              })}

            {/* Floating clickable 3D label */}
            {layers.labels && zone && (
              <Html
                position={[layout.x, baseY + (layers.buildings ? 1.9 : 0.5), layout.z]}
                center
                distanceFactor={16}
                zIndexRange={[10, 0]}
              >
                <button
                  type="button"
                  onClick={() => onSelectZone && onSelectZone(zone)}
                  className={`pointer-events-auto flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-lg backdrop-blur transition ${
                    isSelected
                      ? 'border-cyan-300 bg-cyan-500/30 text-white'
                      : 'border-slate-700/80 bg-slate-950/80 text-slate-200 hover:border-cyan-400/60'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  {zone.zone_code}
                  <span className="font-mono opacity-80">{zone.risk_score.toFixed(0)}</span>
                </button>
              </Html>
            )}
          </group>
        );
      })}

      {/* Dynamic river & inundation water */}
      <WaterSurface rainfallMm={rainfallMm} />

      {/* Rainfall particles */}
      {layers.rain && <RainParticles rainfallMm={rainfallMm} />}

      <Grid
        position={[0, -0.34, 0]}
        args={[28, 28]}
        cellSize={0.8}
        cellThickness={0.5}
        cellColor="#1e293b"
        sectionSize={3.2}
        sectionThickness={0.9}
        sectionColor="#0e7490"
        fadeDistance={26}
        fadeStrength={1.25}
      />
    </group>
  );
};

export const CityScene3D: React.FC<CityProps> = ({
  zones,
  selectedZoneCode,
  onSelectZone,
  rainfallMm = 120,
  heightClass = 'h-[360px]',
  layers = DEFAULT_LAYERS,
  cameraPreset = null,
}) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  return (
    <div className={`relative w-full overflow-hidden rounded-xl bg-[#050811] ${heightClass}`}>
      <Canvas
        shadows
        camera={{ position: CAMERA_PRESETS.overview.position, fov: 42 }}
        gl={{ antialias: true, powerPreference: 'default' }}
      >
        <color attach="background" args={['#050811']} />
        <fog attach="fog" args={['#050811', 15, 34]} />
        <ambientLight intensity={0.48} />
        <directionalLight position={[11, 15, 9]} intensity={1.15} castShadow color="#e0f2fe" />
        <pointLight position={[-6, 6, 4]} intensity={0.65} color="#22d3ee" />
        <CityBlockGroup
          zones={zones}
          selectedZoneCode={selectedZoneCode}
          onSelectZone={onSelectZone}
          rainfallMm={rainfallMm}
          layers={layers}
        />
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.08}
          maxPolarAngle={Math.PI / 2.12}
          minDistance={4.5}
          maxDistance={24}
        />
        <CameraController preset={cameraPreset} controlsRef={controlsRef} />
      </Canvas>

      {/* Legend overlay */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-700/60 bg-slate-950/75 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur">
        <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-rose-500" />Critical</span>
        <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-orange-500" />High</span>
        <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-amber-400" />Moderate</span>
        <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-emerald-500" />Low / Safe Route</span>
        {layers.drainage && (
          <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-cyan-400" />Drainage</span>
        )}
      </div>

      <div className="pointer-events-none absolute right-3 top-3 rounded-lg border border-cyan-500/30 bg-slate-950/75 px-2.5 py-1 font-mono text-[11px] text-cyan-300 backdrop-blur">
        Rainfall: {rainfallMm} mm
      </div>
    </div>
  );
};
