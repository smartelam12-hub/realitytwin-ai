import React, { useState } from 'react';
import { CloudRain, Map as MapIcon } from 'lucide-react';
import type { Zone } from '../types';
import { GoogleMap3D } from '../components/digital-twin/GoogleMap3D';

export const MapViewPage: React.FC<{ zones: Zone[] }> = ({ zones }) => {
  const [rainfallMm, setRainfallMm] = useState(120);
  const [selectedCode, setSelectedCode] = useState<string>(zones[0]?.zone_code || 'ZONE-A');

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
            Photorealistic 3D Map View
          </span>
          <h1 className="font-display mt-1.5 text-2xl font-bold text-white">Photorealistic 3D Map — Rain & Flooding</h1>
          <p className="mt-1 text-sm text-slate-400">
            Google Photorealistic 3D Tiles with rainfall overlay and flood-risk zones. Adjust rainfall to see rain drop and water flooding.
          </p>
        </div>
        <div className="glass-panel flex flex-wrap items-center gap-4 rounded-xl px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <CloudRain className="h-4 w-4 text-cyan-400" />
            <label className="text-xs text-slate-300">Rainfall</label>
            <input
              type="range"
              min={0}
              max={200}
              value={rainfallMm}
              onChange={(e) => setRainfallMm(Number(e.target.value))}
              className="w-32 accent-cyan-400"
            />
            <span className="w-14 text-right font-mono text-xs text-cyan-300">{rainfallMm} mm</span>
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-xl p-3">
        <GoogleMap3D
          zones={zones}
          selectedZoneCode={selectedCode}
          onSelectZone={(z) => setSelectedCode(z.zone_code)}
          rainfallMm={rainfallMm}
          rainEnabled={true}
          showRiskPads={true}
          cameraPreset="overview"
          heightClass="h-[640px]"
        />
      </div>
    </div>
  );
};