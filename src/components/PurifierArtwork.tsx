import React from 'react';
import { ArtworkKind, PurifierProduct } from '../types/commerce';

interface PurifierArtworkProps {
  kind: ArtworkKind;
  mode?: 'exterior' | 'cutaway' | 'dimensions';
  accentVariant?: 'light' | 'slate';
  product?: PurifierProduct;
  className?: string;
}

export const PurifierArtwork: React.FC<PurifierArtworkProps> = ({
  kind,
  mode = 'exterior',
  accentVariant = 'light',
  product,
  className = '',
}) => {
  const isDarkBody = accentVariant === 'slate';
  const bodyFill = isDarkBody ? '#182b40' : '#ffffff';
  const bodySecondary = isDarkBody ? '#233b56' : '#f1f6fb';
  const bodyStroke = isDarkBody ? '#365474' : '#c9ddef';

  if (mode === 'cutaway') {
    const stages = product?.stages ?? [
      { step: 1, name: 'Sediment', media: '5 µm PP', micronRating: '5 µm', purpose: '' },
      { step: 2, name: 'Carbon Block', media: 'GAC', micronRating: '1 µm', purpose: '' },
      { step: 3, name: 'RO Membrane', media: 'TFC', micronRating: '0.0001 µm', purpose: '' },
      { step: 4, name: 'UV-C + Copper', media: '275nm + Cu', micronRating: 'Ionic', purpose: '' },
    ];
    return (
      <div
        className={`relative w-full h-full flex flex-col justify-between p-6 bg-gradient-to-br from-[#f4f9fd] via-[#ffffff] to-[#eaf4fc] ${className}`}
      >
        <div className="flex items-center justify-between text-xs font-tech text-[#404754]">
          <span>INTERNAL FLOW SCHEMATIC</span>
          <span className="text-[#005baf] font-semibold">
            {product?.stagesCount ?? stages.length}-STAGE ARCHITECTURE
          </span>
        </div>

        <svg viewBox="0 0 420 260" className="w-full h-auto my-auto" role="img" aria-label="Internal filtration cutaway diagram">
          <defs>
            <linearGradient id="waterFlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="45%" stopColor="#0088ff" />
              <stop offset="100%" stopColor="#00c2ff" />
            </linearGradient>
          </defs>
          {/* Outer cutaway frame */}
          <rect x="24" y="20" width="372" height="220" rx="14" fill="#ffffff" stroke="#d6e6f5" strokeWidth="1.5" />
          {/* Flow rail */}
          <path
            d="M 48 130 L 372 130"
            stroke="url(#waterFlowGrad)"
            strokeWidth="4"
            strokeDasharray="6 4"
            fill="none"
          />
          {stages.slice(0, 5).map((stage, idx) => {
            const x = 58 + idx * 66;
            const isRo = stage.name.toLowerCase().includes('ro');
            const isCopper = stage.name.toLowerCase().includes('copper');
            const fill = isRo ? '#eaf4fc' : isCopper ? '#fff5eb' : '#f4f9fd';
            const stroke = isRo ? '#005baf' : isCopper ? '#d97706' : '#b0c8eb';
            return (
              <g key={stage.step}>
                <rect x={x} y="54" width="46" height="148" rx="8" fill={fill} stroke={stroke} strokeWidth="1.5" />
                <rect x={x + 12} y="44" width="22" height="10" rx="3" fill="#0a2540" />
                <text
                  x={x + 23}
                  y="86"
                  textAnchor="middle"
                  className="font-tech"
                  fontSize="11"
                  fontWeight="700"
                  fill="#0a2540"
                >
                  0{stage.step}
                </text>
                <text
                  x={x + 23}
                  y="112"
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="600"
                  fill="#005baf"
                >
                  {stage.micronRating}
                </text>
                <line x1={x + 10} y1="126" x2={x + 36} y2="126" stroke={stroke} strokeWidth="1" strokeDasharray="2 2" />
                <line x1={x + 10} y1="142" x2={x + 36} y2="142" stroke={stroke} strokeWidth="1" strokeDasharray="2 2" />
                <line x1={x + 10} y1="158" x2={x + 36} y2="158" stroke={stroke} strokeWidth="1" strokeDasharray="2 2" />
                <text
                  x={x + 23}
                  y="186"
                  textAnchor="middle"
                  fontSize="8"
                  fontWeight="600"
                  fill="#404754"
                >
                  {stage.name.split(' ')[0]}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex items-center justify-between text-xs text-[#404754] border-t border-[#d6e6f5] pt-3">
          <span>Input: Up to {product?.maxInputTds ?? 2000} ppm</span>
          <span className="font-tech text-[#0a2540] font-semibold">
            Output: {product?.phRange ?? '7.6 – 8.2 pH'}
          </span>
        </div>
      </div>
    );
  }

  if (mode === 'dimensions') {
    return (
      <div
        className={`relative w-full h-full flex flex-col justify-between p-6 bg-gradient-to-br from-[#f4f9fd] via-[#ffffff] to-[#eaf4fc] ${className}`}
      >
        <div className="flex items-center justify-between text-xs font-tech text-[#404754]">
          <span>INSTALLATION CLEARANCE</span>
          <span className="text-[#005baf] font-semibold">{product?.dimensionsMm ?? '390 × 245 × 510 mm'}</span>
        </div>

        <svg viewBox="0 0 420 260" className="w-full h-auto my-auto" role="img" aria-label="Purifier dimensional blueprint">
          {/* Grid lines */}
          <rect x="40" y="25" width="340" height="205" fill="#f9fcff" stroke="#d6e6f5" strokeWidth="1" />
          {/* Blueprint chassis */}
          <rect x="135" y="55" width="130" height="145" rx="10" fill="#eaf4fc" stroke="#005baf" strokeWidth="1.75" />
          <rect x="155" y="75" width="90" height="55" rx="6" fill="#ffffff" stroke="#b0c8eb" strokeWidth="1" />
          {/* Width line */}
          <line x1="135" y1="40" x2="265" y2="40" stroke="#0a2540" strokeWidth="1.2" />
          <line x1="135" y1="34" x2="135" y2="46" stroke="#0a2540" strokeWidth="1.2" />
          <line x1="265" y1="34" x2="265" y2="46" stroke="#0a2540" strokeWidth="1.2" />
          <text x="200" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0a2540" className="font-tech">
            WIDTH {product?.dimensionsMm.split('×')[0]?.trim() ?? '390'} mm
          </text>
          {/* Height line */}
          <line x1="285" y1="55" x2="285" y2="200" stroke="#0a2540" strokeWidth="1.2" />
          <line x1="279" y1="55" x2="291" y2="55" stroke="#0a2540" strokeWidth="1.2" />
          <line x1="279" y1="200" x2="291" y2="200" stroke="#0a2540" strokeWidth="1.2" />
          <text x="330" y="132" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0a2540" className="font-tech">
            H {product?.dimensionsMm.split('×')[2]?.replace('mm', '').trim() ?? '510'} mm
          </text>
          {/* Inlet & Drain Ports */}
          <circle cx="155" cy="182" r="5" fill="#005baf" />
          <text x="90" y="185" fontSize="9" fill="#404754" fontWeight="600">
            1/4&quot; Inlet Port
          </text>
          <circle cx="245" cy="182" r="5" fill="#00a86b" />
          <text x="256" y="185" fontSize="9" fill="#404754" fontWeight="600">
            Reject / Drain
          </text>
        </svg>

        <div className="flex items-center justify-between text-xs text-[#404754] border-t border-[#d6e6f5] pt-3">
          <span>
            {product?.powerWatts ? `Power: ${product.powerWatts}W` : 'Battery Auto-Ignition · 0W AC'}
          </span>
          <span className="font-tech text-[#0a2540] font-semibold">
            {kind === 'gas-geyser'
              ? '1/2" Gas & Water Ports'
              : kind === 'dispenser'
                ? '20L Jar / RO Float Collar'
                : '1/4" Quick-Push Fittings'}
          </span>
        </div>
      </div>
    );
  }

  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
  }, [product?.imageUrl]);

  if (mode === 'exterior' && product?.imageUrl && !imgError) {
    return (
      <div
        className={`relative w-full h-full flex items-center justify-center bg-[#e7f2fa] overflow-hidden ${className}`}
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center bg-gradient-to-br from-[#f4f9fd] via-[#ffffff] to-[#e4f1fc] ${className}`}
    >
      <svg
        viewBox="0 0 360 270"
        className="w-full h-full max-h-[280px] p-4"
        role="img"
        aria-label={`${product?.name ?? kind} studio illustration`}
      >
        <defs>
          <radialGradient id={`halo-${kind}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00c2ff" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#00c2ff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`glass-${kind}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d5ecff" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0088ff" stopOpacity="0.28" />
          </linearGradient>
        </defs>

        {/* Studio ambient aura & floor shadow */}
        <circle cx="180" cy="130" r="105" fill={`url(#halo-${kind})`} />
        <ellipse cx="180" cy="240" rx="86" ry="11" fill="#0a2540" fillOpacity="0.08" />

        {kind === 'wall-mount' && (
          <g>
            {/* Main purifier chassis */}
            <rect x="108" y="30" width="144" height="196" rx="18" fill={bodyFill} stroke={bodyStroke} strokeWidth="2" />
            {/* Side bezel highlight */}
            <rect x="116" y="38" width="128" height="180" rx="13" fill={bodySecondary} opacity="0.45" />
            {/* Top dark naval status visor */}
            <rect x="122" y="46" width="116" height="44" rx="10" fill="#0a2540" />
            {/* Live TDS & Purity readout */}
            <text x="138" y="65" fontSize="8.5" fontWeight="600" fill="#75d1ff" className="font-tech">
              TDS OUT
            </text>
            <text x="138" y="81" fontSize="14" fontWeight="700" fill="#ffffff" className="font-tech">
              028 ppm
            </text>
            <text x="202" y="65" fontSize="8.5" fontWeight="600" fill="#75d1ff" className="font-tech">
              UV-C
            </text>
            <rect x="202" y="72" width="24" height="8" rx="4" fill="#00a86b" />
            {/* Crystalline water reservoir window */}
            <rect x="126" y="104" width="108" height="68" rx="10" fill={`url(#glass-${kind})`} stroke="#9bc8ef" strokeWidth="1.2" />
            <path d="M 127 140 Q 154 134 180 140 T 233 140 L 233 171 L 127 171 Z" fill="#0088ff" fillOpacity="0.22" />
            {/* Copper ring indicator */}
            <circle cx="180" cy="138" r="14" fill="#ffffff" fillOpacity="0.85" stroke="#005baf" strokeWidth="1.5" />
            <path d="M180 130 C180 130 186 137 186 141 A6 6 0 1 1 174 141 C174 137 180 130 180 130 Z" fill="#005baf" />
            {/* Dispense alcove & stainless spigot */}
            <rect x="134" y="182" width="92" height="36" rx="8" fill="#0a2540" fillOpacity="0.06" />
            <path d="M 176 184 L 176 196 C 176 199 179 201 182 201 L 188 201" stroke="#0a2540" strokeWidth="4" strokeLinecap="round" fill="none" />
            {/* Drip tray */}
            <rect x="150" y="214" width="60" height="6" rx="3" fill="#0a2540" />
          </g>
        )}

        {kind === 'under-sink' && (
          <g>
            {/* Compact tankless cabinet */}
            <rect x="86" y="64" width="136" height="162" rx="14" fill={bodyFill} stroke={bodyStroke} strokeWidth="2" />
            {/* Front magnetic service door */}
            <rect x="96" y="76" width="116" height="138" rx="10" fill={bodySecondary} stroke="#d6e6f5" strokeWidth="1" />
            {/* Three bayonet cartridge indicators */}
            <rect x="110" y="92" width="24" height="92" rx="6" fill="#ffffff" stroke="#b0c8eb" strokeWidth="1.5" />
            <rect x="142" y="92" width="24" height="92" rx="6" fill="#eaf4fc" stroke="#005baf" strokeWidth="1.5" />
            <rect x="174" y="92" width="24" height="92" rx="6" fill="#ffffff" stroke="#b0c8eb" strokeWidth="1.5" />
            <text x="122" y="142" textAnchor="middle" fontSize="8" fontWeight="700" fill="#404754" className="font-tech">
              CB
            </text>
            <text x="154" y="142" textAnchor="middle" fontSize="8" fontWeight="700" fill="#005baf" className="font-tech">
              RO
            </text>
            <text x="186" y="142" textAnchor="middle" fontSize="8" fontWeight="700" fill="#404754" className="font-tech">
              MIN
            </text>
            {/* Smart faucet beside unit */}
            <path d="M 252 224 L 252 104 C 252 80 286 80 286 104 L 286 122" stroke="#0a2540" strokeWidth="7" strokeLinecap="round" fill="none" />
            <rect x="241" y="212" width="22" height="14" rx="4" fill="#0a2540" />
            {/* Faucet LED ring */}
            <circle cx="252" cy="196" r="6" fill="#00c2ff" stroke="#ffffff" strokeWidth="2" />
            {/* Water stream */}
            <line x1="286" y1="128" x2="286" y2="178" stroke="#0088ff" strokeWidth="2.5" strokeDasharray="4 3" />
          </g>
        )}

        {kind === 'ionizer' && (
          <g>
            {/* Sleek ionizer tower */}
            <rect x="102" y="34" width="156" height="192" rx="20" fill={bodyFill} stroke={bodyStroke} strokeWidth="2" />
            {/* Center glass titanium chamber */}
            <rect x="118" y="50" width="124" height="72" rx="12" fill="#0a2540" />
            <text x="134" y="76" fontSize="9" fill="#75d1ff" className="font-tech" fontWeight="600">
              ALKALINE pH
            </text>
            <text x="134" y="102" fontSize="22" fill="#ffffff" className="font-tech" fontWeight="700">
              9.2 pH
            </text>
            <text x="206" y="88" fontSize="10" fill="#00c2ff" className="font-tech" fontWeight="700">
              -250 mV
            </text>
            {/* Touch preset buttons */}
            {[0, 1, 2, 3].map((i) => (
              <rect
                key={i}
                x={124 + i * 29}
                y="134"
                width="24"
                height="24"
                rx="6"
                fill={i === 1 ? '#005baf' : '#eaf4fc'}
                stroke={i === 1 ? '#005baf' : '#c0d8f0'}
                strokeWidth="1"
              />
            ))}
            {/* Dual stainless spout */}
            <rect x="136" y="170" width="88" height="44" rx="10" fill="#f4f9fd" stroke="#d6e6f5" strokeWidth="1" />
            <path d="M 164 174 L 164 190" stroke="#0a2540" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 196 174 L 196 188" stroke="#64748b" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        )}

        {kind === 'commercial' && (
          <g>
            {/* Heavy-duty steel frame */}
            <rect x="76" y="42" width="140" height="184" rx="10" fill="#0a2540" />
            <rect x="86" y="52" width="120" height="164" rx="6" fill="#f4f9fd" />
            {/* Twin vertical 300 GPD RO vessels */}
            <rect x="98" y="64" width="38" height="128" rx="8" fill="#ffffff" stroke="#005baf" strokeWidth="2" />
            <rect x="148" y="64" width="38" height="128" rx="8" fill="#ffffff" stroke="#005baf" strokeWidth="2" />
            <rect x="104" y="74" width="26" height="14" rx="3" fill="#005baf" />
            <rect x="154" y="74" width="26" height="14" rx="3" fill="#005baf" />
            {/* Pressure dial */}
            <circle cx="143" cy="144" r="14" fill="#ffffff" stroke="#0a2540" strokeWidth="2" />
            <line x1="143" y1="144" x2="150" y2="136" stroke="#005baf" strokeWidth="2" strokeLinecap="round" />
            {/* Pressurized 40L Hydro-Tank beside skid */}
            <rect x="228" y="96" width="58" height="126" rx="22" fill={bodyFill} stroke="#b0c8eb" strokeWidth="2" />
            <rect x="242" y="84" width="30" height="12" rx="3" fill="#0a2540" />
            <text x="257" y="164" textAnchor="middle" fontSize="11" fontWeight="700" fill="#005baf" className="font-tech">
              40L
            </text>
          </g>
        )}

        {kind === 'filter-kit' && (
          <g>
            {/* 4 OEM replacement cartridges lined up */}
            {[
              { x: 74, label: 'PP 5µm', color: '#ffffff', stroke: '#b0c8eb', top: '#0a2540' },
              { x: 130, label: 'GAC', color: '#f1f5f9', stroke: '#94a3b8', top: '#0a2540' },
              { x: 186, label: 'RO TFC', color: '#eaf4fc', stroke: '#005baf', top: '#005baf' },
              { x: 242, label: 'Cu+', color: '#fff7ed', stroke: '#d97706', top: '#b45309' },
            ].map((c) => (
              <g key={c.label}>
                <rect x={c.x} y="66" width="44" height="156" rx="10" fill={c.color} stroke={c.stroke} strokeWidth="2" />
                <rect x={c.x + 10} y="54" width="24" height="14" rx="4" fill={c.top} />
                <text
                  x={c.x + 22}
                  y="148"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill="#0a2540"
                  className="font-tech"
                >
                  {c.label}
                </text>
              </g>
            ))}
          </g>
        )}
        {kind === 'gas-geyser' && (
          <g>
            {/* Flue exhaust top collar */}
            <rect x="148" y="18" width="64" height="16" rx="4" fill="#64748b" />
            {/* Main geyser chassis */}
            <rect x="112" y="34" width="136" height="184" rx="14" fill={bodyFill} stroke={bodyStroke} strokeWidth="2" />
            {/* Upper flame louver */}
            <rect x="132" y="50" width="96" height="22" rx="4" fill="#e2e8f0" />
            {/* Digital temperature visor */}
            <rect x="146" y="88" width="68" height="32" rx="6" fill="#0a2540" />
            <text x="180" y="109" textAnchor="middle" fontSize="14" fontWeight="700" fill="#00c2ff" className="font-tech">
              45°C
            </text>
            {/* Gas / Water / Winter-Summer dials */}
            <circle cx="144" cy="158" r="11" fill="#f1f5f9" stroke="#005baf" strokeWidth="1.8" />
            <circle cx="180" cy="158" r="11" fill="#f1f5f9" stroke="#005baf" strokeWidth="1.8" />
            <circle cx="216" cy="158" r="11" fill="#f1f5f9" stroke="#0a2540" strokeWidth="1.8" />
            {/* Bottom brass water/gas fittings */}
            <rect x="134" y="218" width="12" height="16" rx="2" fill="#d97706" />
            <rect x="174" y="218" width="12" height="16" rx="2" fill="#b45309" />
            <rect x="214" y="218" width="12" height="16" rx="2" fill="#005baf" />
          </g>
        )}

        {kind === 'dispenser' && (
          <g>
            {/* Top 20L water bottle collar */}
            <rect x="144" y="20" width="72" height="44" rx="10" fill={`url(#glass-${kind})`} stroke="#9bc8ef" strokeWidth="1.5" />
            {/* Main dispenser cabinet */}
            <rect x="118" y="62" width="124" height="168" rx="12" fill={bodyFill} stroke={bodyStroke} strokeWidth="2" />
            {/* Dispense alcove */}
            <rect x="130" y="80" width="100" height="58" rx="8" fill="#0a2540" />
            {/* Triple taps: Hot, Normal, Cold */}
            <rect x="144" y="86" width="12" height="18" rx="3" fill="#ef4444" />
            <rect x="174" y="86" width="12" height="18" rx="3" fill="#e2e8f0" />
            <rect x="204" y="86" width="12" height="18" rx="3" fill="#0088ff" />
            {/* Drip tray */}
            <rect x="136" y="130" width="88" height="6" rx="3" fill="#475569" />
            {/* Lower cooling cabinet door */}
            <rect x="130" y="150" width="100" height="68" rx="8" fill={bodySecondary} stroke="#cbd5e1" strokeWidth="1.5" />
          </g>
        )}
      </svg>
    </div>
  );
};
