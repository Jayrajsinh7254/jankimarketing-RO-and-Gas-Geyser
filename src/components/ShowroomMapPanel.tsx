import React, { useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Circle,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Clock, ExternalLink, MapPin, MessageCircle, Navigation, Phone, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { COVERAGE_ZONES, JANKI_BUSINESS_INFO, lookupPinProfile } from '../data/products';
import { buildServiceDispatchMessage, buildWhatsAppUrl } from '../utils/whatsapp';

interface ShowroomMapPanelProps {
  pinCode: string;
  onPinChange?: (pin: string) => void;
  compact?: boolean;
}

interface ResolvedPlace {
  position: { lat: number; lng: number };
  displayName: string;
  formattedAddress: string;
  googleMapsURI?: string;
}

const ShowroomMapInner: React.FC<{
  pinCode: string;
  activeZoneId: 'express' | 'standard' | 'metro';
  onResolvedShowroom: (place: ResolvedPlace | null) => void;
}> = ({ pinCode, activeZoneId, onResolvedShowroom }) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [showroom, setShowroom] = useState<ResolvedPlace | null>(null);
  const [searchedPinLoc, setSearchedPinLoc] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();

  // Resolve Janki Marketing Maninagar Showroom live via Places API (New) — zero hardcoded coordinates
  useEffect(() => {
    if (!placesLib || showroom) return;
    let cancelled = false;

    async function lookupShowroom() {
      try {
        const PlaceClass = (placesLib as unknown as {
          Place?: {
            searchByText: (req: {
              textQuery: string;
              fields: string[];
              region?: string;
              maxResultCount?: number;
            }) => Promise<{
              places?: Array<{
                location?: { lat: () => number; lng: () => number };
                displayName?: string;
                formattedAddress?: string;
                googleMapsURI?: string;
              }>;
            }>;
          };
        }).Place;

        if (!PlaceClass?.searchByText) return;

        const { places } = await PlaceClass.searchByText({
          textQuery: 'Janki Marketing Daxini Society Maninagar Ahmedabad Gujarat 380008',
          fields: ['displayName', 'location', 'formattedAddress', 'googleMapsURI'],
          region: 'IN',
          maxResultCount: 1,
        });

        let first = places?.[0];
        if (!first?.location) {
          const fallback = await PlaceClass.searchByText({
            textQuery: 'Daxini Society Maninagar Ahmedabad 380008',
            fields: ['displayName', 'location', 'formattedAddress', 'googleMapsURI'],
            region: 'IN',
            maxResultCount: 1,
          });
          first = fallback.places?.[0];
        }

        if (!cancelled && first?.location) {
          const resolved: ResolvedPlace = {
            position: {
              lat: first.location.lat(),
              lng: first.location.lng(),
            },
            displayName: first.displayName || JANKI_BUSINESS_INFO.name,
            formattedAddress: first.formattedAddress || JANKI_BUSINESS_INFO.shortAddress,
            googleMapsURI: first.googleMapsURI,
          };
          setShowroom(resolved);
          onResolvedShowroom(resolved);
          if (map) {
            map.panTo(resolved.position);
            map.setZoom(12);
          }
        }
      } catch (err: unknown) {
        const msg = String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    }

    lookupShowroom();
    return () => {
      cancelled = true;
    };
  }, [placesLib, showroom, map, onResolvedShowroom]);

  // Resolve user-entered Ahmedabad PIN live via Places API (New)
  useEffect(() => {
    const cleanPin = pinCode.replace(/\D/g, '');
    if (!placesLib || cleanPin.length !== 6) {
      setSearchedPinLoc(null);
      return;
    }
    let cancelled = false;

    async function lookupPin() {
      try {
        const PlaceClass = (placesLib as unknown as {
          Place?: {
            searchByText: (req: {
              textQuery: string;
              fields: string[];
              region?: string;
              maxResultCount?: number;
            }) => Promise<{
              places?: Array<{
                location?: { lat: () => number; lng: () => number };
                displayName?: string;
              }>;
            }>;
          };
        }).Place;
        if (!PlaceClass?.searchByText) return;

        const { places } = await PlaceClass.searchByText({
          textQuery: `${cleanPin}, Ahmedabad, Gujarat, India`,
          fields: ['displayName', 'location'],
          region: 'IN',
          maxResultCount: 1,
        });
        const match = places?.[0];
        if (!cancelled && match?.location) {
          setSearchedPinLoc({
            lat: match.location.lat(),
            lng: match.location.lng(),
            label: `PIN ${cleanPin}`,
          });
        }
      } catch {
        // Non-blocking PIN pin lookup
      }
    }

    lookupPin();
    return () => {
      cancelled = true;
    };
  }, [placesLib, pinCode]);

  if (!showroom) return null;

  return (
    <>
      {/* Concentric Ahmedabad Dispatch Zones around live Showroom Position */}
      {COVERAGE_ZONES.slice()
        .reverse()
        .map((zone) => {
          const isHighlighted = zone.id === activeZoneId;
          return (
            <Circle
              key={zone.id}
              center={showroom.position}
              radius={zone.radiusMeters}
              strokeColor={zone.strokeColor}
              strokeOpacity={isHighlighted ? 0.9 : 0.4}
              strokeWeight={isHighlighted ? 2.5 : 1.2}
              fillColor={zone.fillColor}
              fillOpacity={isHighlighted ? zone.fillOpacity + 0.06 : zone.fillOpacity}
            />
          );
        })}

      {/* Maninagar Showroom AdvancedMarker */}
      <AdvancedMarker
        ref={markerRef}
        position={showroom.position}
        title={JANKI_BUSINESS_INFO.name}
        onClick={() => setInfoOpen((v) => !v)}
      >
        <Pin background="#005baf" borderColor="#0a2540" glyphColor="#ffffff" scale={1.2} />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={270} onCloseClick={() => setInfoOpen(false)}>
          <div className="p-1 space-y-1.5 text-[#0a2540]">
            <div className="text-xs font-extrabold text-[#005baf]">{showroom.displayName}</div>
            <div className="text-[11px] text-[#404754] leading-snug">{showroom.formattedAddress}</div>
            <div className="text-[11px] font-semibold text-[#0a2540]">{JANKI_BUSINESS_INFO.hours}</div>
            {showroom.googleMapsURI && (
              <a
                href={showroom.googleMapsURI}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#005baf] hover:underline pt-0.5"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </InfoWindow>
      )}

      {/* Optional Active PIN Marker */}
      {searchedPinLoc && pinCode.replace(/\D/g, '') !== '380008' && (
        <AdvancedMarker position={{ lat: searchedPinLoc.lat, lng: searchedPinLoc.lng }} title={searchedPinLoc.label}>
          <Pin background="#00a86b" borderColor="#065f46" glyphColor="#ffffff" scale={0.95} />
        </AdvancedMarker>
      )}
    </>
  );
};

export const ShowroomMapPanel: React.FC<ShowroomMapPanelProps> = ({
  pinCode,
  onPinChange,
  compact = false,
}) => {
  const { lang, t } = useLanguage();
  const [apiKey, setApiKey] = useState<string>(
    () => (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? ''
  );
  const [configLoaded, setConfigLoaded] = useState<boolean>(Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY));
  const [resolvedShowroom, setResolvedShowroom] = useState<ResolvedPlace | null>(null);

  useEffect(() => {
    if (apiKey) {
      setConfigLoaded(true);
      return;
    }
    let cancelled = false;
    fetch('/api/maps-config')
      .then((r) => (r.ok ? r.json() : { apiKey: '' }))
      .then((data: { apiKey?: string }) => {
        if (!cancelled) {
          setApiKey(data.apiKey ?? '');
          setConfigLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setConfigLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  const pinProfile = useMemo(
    () => lookupPinProfile(pinCode || JANKI_BUSINESS_INFO.defaultPin),
    [pinCode]
  );

  const directionsHref =
    resolvedShowroom?.googleMapsURI ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${JANKI_BUSINESS_INFO.name}, ${JANKI_BUSINESS_INFO.shortAddress}`
    )}`;

  const waHref = buildWhatsAppUrl(
    buildServiceDispatchMessage({
      serviceType: 'Showroom Visit / Technician Dispatch',
      pinCode: pinCode || JANKI_BUSINESS_INFO.defaultPin,
    })
  );

  return (
    <section className="card-aquatic rounded-2xl overflow-hidden">
      <div className="px-6 py-5 border-b border-[#d6e6f5] bg-[#f9fcff] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-tech text-[11px] font-bold text-[#005baf] uppercase tracking-wider">
            LIVE GOOGLE MAPS · SERVICE COVERAGE GRID
          </p>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0a2540] mt-0.5">
            {t('map.title')}
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          {onPinChange && (
            <input
              type="text"
              value={pinCode}
              onChange={(e) => onPinChange(e.target.value)}
              placeholder="PIN e.g. 380008"
              aria-label="Enter Ahmedabad PIN code for service zone check"
              className="w-32 h-9 px-3 rounded-lg bg-white border border-[#d6e6f5] font-tech text-xs text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
            />
          )}
          <a
            href={directionsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3.5 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Directions</span>
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Live Interactive Google Map */}
        <div className={`lg:col-span-7 relative ${compact ? 'h-[340px]' : 'h-[390px] sm:h-[430px]'} bg-[#eaf4fc]`}>
          {!configLoaded ? (
            <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-[#404754]">
              Loading Maninagar Showroom Map...
            </div>
          ) : apiKey ? (
            <APIProvider
              apiKey={apiKey}
              libraries={['marker', 'places']}
              language={lang === 'gu' ? 'gu' : 'en'}
              region="IN"
            >
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultZoom={11}
                defaultCenter={{ lat: 23.0, lng: 72.6 }}
                gestureHandling="cooperative"
                streetViewControl={false}
                mapTypeControl={false}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                className="w-full h-full"
              >
                <ShowroomMapInner
                  pinCode={pinCode}
                  activeZoneId={pinProfile.zoneTierId}
                  onResolvedShowroom={setResolvedShowroom}
                />
              </GoogleMap>
            </APIProvider>
          ) : (
            <div className="w-full h-full p-6 flex flex-col items-center justify-center text-center space-y-3 bg-[#f4f9fd]">
              <MapPin className="w-8 h-8 text-[#005baf]" />
              <div className="max-w-sm space-y-1">
                <p className="text-sm font-bold text-[#0a2540]">Maninagar Showroom Location</p>
                <p className="text-xs text-[#404754]">{JANKI_BUSINESS_INFO.shortAddress}</p>
              </div>
              <a
                href={directionsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-4 rounded-lg bg-[#005baf] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Showroom on Google Maps</span>
              </a>
            </div>
          )}
        </div>

        {/* Service Zone SLA Legend & Showroom Card */}
        <div className="lg:col-span-5 p-6 bg-white border-t lg:border-t-0 lg:border-l border-[#d6e6f5] flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#f4f9fd] border border-[#d6e6f5] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-tech text-[11px] font-bold text-[#005baf] uppercase">
                  ACTIVE PIN · {pinCode || JANKI_BUSINESS_INFO.defaultPin}
                </span>
                <span className="text-[11px] font-bold text-[#00a86b]">
                  Avg {pinProfile.avgTds} ppm TDS
                </span>
              </div>
              <div className="text-xs font-bold text-[#0a2540]">{pinProfile.zone}</div>
              <div className="text-[11px] text-[#404754]">
                Earliest Technician Dispatch: <strong className="text-[#0a2540]">{pinProfile.technicianWindow}</strong>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="font-tech text-[11px] font-bold text-[#404754] uppercase tracking-wider">
                Ahmedabad Dispatch Zones
              </p>
              {COVERAGE_ZONES.map((z) => {
                const active = z.id === pinProfile.zoneTierId;
                return (
                  <div
                    key={z.id}
                    className={`p-3 rounded-xl border transition-colors ${
                      active ? 'bg-[#eaf4fc] border-[#005baf]' : 'bg-[#f9fcff] border-[#d6e6f5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0a2540] flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: z.strokeColor }}
                          aria-hidden="true"
                        />
                        <span>{z.tier}</span>
                      </span>
                    </div>
                    <p className="text-[11px] text-[#404754] mt-1">{z.areas}</p>
                    <p className="font-tech text-[11px] font-semibold text-[#005baf] mt-0.5">{z.sla}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#eaf4fc] space-y-3">
            <div className="flex items-center justify-between text-xs text-[#404754]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#005baf]" />
                <span>{JANKI_BUSINESS_INFO.hours}</span>
              </span>
              <a
                href="tel:+919426391638"
                className="font-tech font-bold text-[#0a2540] hover:text-[#005baf] inline-flex items-center gap-1"
              >
                <Phone className="w-3.5 h-3.5 text-[#005baf]" />
                <span>{JANKI_BUSINESS_INFO.phones[0]}</span>
              </a>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#717785] inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00a86b]" />
                <span>Opposite Goodluck Hall / ICICI ATM</span>
              </span>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-3.5 rounded-lg bg-[#00a86b] hover:bg-[#008f5a] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Dispatch</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
