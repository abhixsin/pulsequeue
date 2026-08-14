import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { 
  Clock, 
  PhoneCall, 
  CheckCircle2, 
  ShieldAlert, 
  ChevronRight, 
  Compass, 
  Sliders,
  RefreshCw,
  Loader2,
  Navigation,
  LocateFixed,
  QrCode,
  X
} from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore';
import type { HospitalNode, QueueItem } from '../types/hospital';
import { 
  calculateHaversineDistance, 
  getEstimatedDriveTimeMin, 
  getRealWorldLocation, 
  fetchRealOverpassHospitals,
  fetchOsrmDrivingRoute
} from '../utils/geoUtils';

// Helper component that captures map instance for camera controls (flyTo)
function MapController({ center, onRegisterFlyTo }: { center: [number, number]; onRegisterFlyTo: (fn: () => void) => void }) {
  const map = useMap();
  const hasInitializedRef = useRef(false);

  useEffect(() => {
    if (!hasInitializedRef.current) {
      map.setView(center, 13, { animate: true });
      hasInitializedRef.current = true;
    }
  }, [center, map]);

  useEffect(() => {
    onRegisterFlyTo(() => {
      map.flyTo(center, 14, { duration: 1 });
    });
  }, [center, map, onRegisterFlyTo]);

  return null;
}

export const HospitalMapplMap: React.FC = () => {
  const { 
    selectedHospitalId, 
    setSelectedHospitalId, 
    reserveEmergencyBedAndCheckIn
  } = useHospitalStore();

  const [patientGps, setPatientGps] = useState<{ lat: number; lng: number }>({ lat: 28.6139, lng: 77.2090 });
  const [activeCityName, setActiveCityName] = useState('Acquiring Location...');
  const [isGpsSyncing, setIsGpsSyncing] = useState(false);

  const [realOsmHospitals, setRealOsmHospitals] = useState<HospitalNode[]>([]);
  const [isFetchingOsm, setIsFetchingOsm] = useState(true);

  // 100% Real Road Coordinates Only (No synthetic bezier curves)
  const [roadRouteCoords, setRoadRouteCoords] = useState<[number, number][]>([]);
  const flyToGpsRef = useRef<(() => void) | null>(null);

  // Manual Coordinates Panel State
  const [manualLat, setManualLat] = useState('28.6139');
  const [manualLng, setManualLng] = useState('77.2090');
  const [showCoordsPanel, setShowCoordsPanel] = useState(false);

  // Reservation Form & Pass Modal State
  const [patientName, setPatientName] = useState('Alex Rivera');
  const [patientPhone, setPatientPhone] = useState('+91 98765 43210');
  const [accidentDetails, setAccidentDetails] = useState('Vehicle collision at intersection. Acute lacerations and leg trauma.');
  const [isReserving, setIsReserving] = useState(false);
  const [filterBedsOnly, setFilterBedsOnly] = useState(false);
  const [reservedTicket, setReservedTicket] = useState<QueueItem | null>(null);

  const loadRealHospitals = async (lat: number, lng: number) => {
    setIsFetchingOsm(true);
    const realNodes = await fetchRealOverpassHospitals(lat, lng);
    setRealOsmHospitals(realNodes);
    setIsFetchingOsm(false);

    if (realNodes.length > 0) {
      setSelectedHospitalId(realNodes[0].id);
    }
  };

  const syncHardwareGps = () => {
    setIsGpsSyncing(true);

    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;

          setPatientGps({ lat, lng });
          setManualLat(lat.toFixed(4));
          setManualLng(lng.toFixed(4));
          setActiveCityName('Live GPS Location');
          setIsGpsSyncing(false);

          await loadRealHospitals(lat, lng);
        },
        (err) => {
          console.warn('Hardware GPS fallback', err);
          getRealWorldLocation().then(async (loc) => {
            setPatientGps({ lat: loc.lat, lng: loc.lng });
            setManualLat(loc.lat.toFixed(4));
            setManualLng(loc.lng.toFixed(4));
            setActiveCityName(loc.city);
            setIsGpsSyncing(false);

            await loadRealHospitals(loc.lat, loc.lng);
          });
        },
        { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 }
      );
    } else {
      setIsGpsSyncing(false);
    }
  };

  useEffect(() => {
    syncHardwareGps();
  }, []);

  const liveHospitals = realOsmHospitals.map((h) => {
    const realDist = calculateHaversineDistance(patientGps.lat, patientGps.lng, h.latitude, h.longitude);
    const driveTime = getEstimatedDriveTimeMin(realDist);

    return {
      ...h,
      distanceKm: realDist,
      avgWaitTimeMin: Math.min(h.avgWaitTimeMin, driveTime + 4),
    };
  });

  const selectedHospital = liveHospitals.find((h) => h.id === selectedHospitalId) || liveHospitals[0] || null;

  // 100% Genuine OpenStreetMap Road Route Calculation Only
  useEffect(() => {
    if (selectedHospital && selectedHospital.latitude && selectedHospital.longitude) {
      fetchOsrmDrivingRoute(
        patientGps.lat,
        patientGps.lng,
        selectedHospital.latitude,
        selectedHospital.longitude
      ).then((coords) => {
        if (coords && coords.length > 0) {
          setRoadRouteCoords(coords);
        } else {
          setRoadRouteCoords([]);
        }
      });
    } else {
      setRoadRouteCoords([]);
    }
  }, [patientGps, selectedHospital]);

  const handleApplyCoordinates = async (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(manualLat);
    const lng = parseFloat(manualLng);

    if (!isNaN(lat) && !isNaN(lng)) {
      setPatientGps({ lat, lng });
      setActiveCityName(`Coords: ${lat.toFixed(3)}, ${lng.toFixed(3)}`);
      await loadRealHospitals(lat, lng);
    }
  };

  const handleRecenterCamera = () => {
    if (flyToGpsRef.current) {
      flyToGpsRef.current();
    }
  };

  const filteredHospitals = liveHospitals.filter((h) => {
    if (filterBedsOnly) return h.erBedsAvailable > 5;
    return true;
  });

  const handleReserve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHospital) return;
    setIsReserving(true);

    const ticket = reserveEmergencyBedAndCheckIn({
      firstName: patientName.split(' ')[0] || 'Emergency',
      lastName: patientName.split(' ')[1] || 'Patient',
      phone: patientPhone,
      hospitalId: selectedHospital.id,
      accidentDetails,
    });

    setReservedTicket(ticket);
    setIsReserving(false);
  };

  const getStatusBadge = (hosp: HospitalNode) => {
    if (hosp.erBedsAvailable <= 2) {
      return {
        text: '🔴 NEAR CAPACITY',
        bg: 'bg-red-500/20 text-red-400 border-red-500/50',
      };
    }
    if (hosp.erBedsAvailable <= 7) {
      return {
        text: '🟡 MODERATE LOAD',
        bg: 'bg-amber-500/20 text-amber-400 border-amber-500/50',
      };
    }
    return {
      text: '🟢 HIGH BED AVAILABILITY',
      bg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
    };
  };

  // STEADY PATIENT LOCATION MARKER
  const patientIcon = L.divIcon({
    className: 'custom-patient-icon',
    html: `
      <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px;">
        <div style="width: 20px; height: 20px; border-radius: 50%; background-color: #ef4444; border: 2.5px solid white; box-shadow: 0 0 10px rgba(239, 68, 68, 0.8); display: flex; align-items: center; justify-content: center;">
          <div style="width: 6px; height: 6px; border-radius: 50%; background-color: white;"></div>
        </div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

  const createHospitalIcon = (hosp: HospitalNode, isSelected: boolean) => {
    const color = isSelected ? '#38bdf8' : hosp.erBedsAvailable > 5 ? '#10b981' : '#f59e0b';
    return L.divIcon({
      className: 'custom-hosp-icon',
      html: `
        <div style="display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%);">
          <div style="padding: 2px 6px; border-radius: 6px; background: rgba(15, 23, 42, 0.95); color: ${color}; border: 1px solid ${color}; font-size: 10px; font-weight: bold; font-family: monospace; white-space: nowrap; box-shadow: 0 4px 12px rgba(0,0,0,0.6);">
            ${hosp.name.slice(0, 18)}: ${hosp.erBedsAvailable} Beds Free
          </div>
          <div style="width: 26px; height: 26px; border-radius: 50%; background-color: ${color}; border: 2px solid white; display: flex; align-items: center; justify-content: center; margin-top: 2px; box-shadow: 0 0 12px ${color};">
            <span style="color: #090d16; font-weight: bold; font-size: 11px;">H</span>
          </div>
        </div>
      `,
      iconSize: [120, 48],
      iconAnchor: [60, 48],
    });
  };

  // Real Scannable QR Code URL for Reserved Ticket
  const modalQrPayload = reservedTicket
    ? JSON.stringify({
        ticket: reservedTicket.ticketNumber,
        mrn: reservedTicket.patient.mrn,
        name: `${reservedTicket.patient.firstName} ${reservedTicket.patient.lastName}`,
        hospital: reservedTicket.hospitalName,
        phone: reservedTicket.patient.phone,
        status: 'EMERGENCY_BED_RESERVED',
      })
    : '';

  const modalQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(modalQrPayload)}&color=090d16`;

  return (
    <div className="space-y-6 relative">
      
      {/* REAL SCANNABLE QR CODE RESERVATION SUCCESS MODAL */}
      {reservedTicket && (
        <div className="fixed inset-0 z-[5000] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel p-6 rounded-3xl border border-cyan-500/40 max-w-md w-full space-y-5 shadow-2xl relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setReservedTicket(null)}
              className="absolute top-4 right-4 p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-full transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> ER BED RESERVED & DISPATCHED
              </span>
              <h3 className="text-xl font-extrabold text-white pt-2">Emergency Admission Pass</h3>
              <p className="text-xs text-slate-400">Present this scannable QR code upon ambulance or vehicle arrival.</p>
            </div>

            {/* REAL SCANNABLE QR CODE IMAGE */}
            <div className="w-52 h-52 mx-auto bg-white p-3 rounded-2xl shadow-2xl border border-cyan-500/30 flex items-center justify-center">
              <img 
                src={modalQrUrl} 
                alt={`QR Code Pass for ${reservedTicket.ticketNumber}`}
                className="w-full h-full object-contain rounded-lg"
              />
            </div>

            <div className="bg-slate-900/90 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Ticket Number:</span>
                <span className="font-bold text-cyan-400 text-sm">{reservedTicket.ticketNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Patient Name:</span>
                <span className="font-semibold text-slate-200">{reservedTicket.patient.firstName} {reservedTicket.patient.lastName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Target Hospital:</span>
                <span className="font-semibold text-emerald-400 truncate max-w-[180px]">{reservedTicket.hospitalName}</span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-2 text-[11px]">
                <span className="text-slate-400">Medical Record No:</span>
                <span className="text-slate-300">{reservedTicket.patient.mrn}</span>
              </div>
            </div>

            <button
              onClick={() => setReservedTicket(null)}
              className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition"
            >
              Done & Return to Map
            </button>
          </div>
        </div>
      )}

      {/* Clean Minimalist Header Controls */}
      <div className="glass-panel p-4 rounded-2xl border border-cyan-500/30">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          
          <div className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-tr from-cyan-500 to-blue-600 rounded-xl text-white shadow-md">
              <Navigation className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-white">EMERGENCY NETWORK MAP</h3>
              <p className="text-[11px] text-slate-400">Live Bed Availability • Real Street Navigation</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={syncHardwareGps}
              disabled={isGpsSyncing}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 shadow-md transition flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGpsSyncing ? 'animate-spin' : ''}`} />
              <span>{isGpsSyncing ? 'Syncing GPS...' : '🎯 SYNC LIVE GPS'}</span>
            </button>

            <button
              onClick={() => setShowCoordsPanel(!showCoordsPanel)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 text-slate-300 border border-slate-700 hover:border-slate-600 transition flex items-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>Coords</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterBedsOnly(!filterBedsOnly)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                filterBedsOnly
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                  : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
            >
              {filterBedsOnly ? '✓ >5 Beds Only' : 'Filter >5 Beds'}
            </button>
          </div>

        </div>

        {/* Manual Coordinates Override Panel */}
        {showCoordsPanel && (
          <form onSubmit={handleApplyCoordinates} className="mt-3 p-3 bg-slate-950 rounded-xl border border-slate-800 flex flex-wrap items-center gap-3 text-xs animate-in slide-in-from-top-2 duration-200">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-mono">Latitude:</span>
              <input
                type="text"
                value={manualLat}
                onChange={(e) => setManualLat(e.target.value)}
                placeholder="28.6139"
                className="w-28 glass-input px-2.5 py-1 rounded-lg font-mono text-xs"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-mono">Longitude:</span>
              <input
                type="text"
                value={manualLng}
                onChange={(e) => setManualLng(e.target.value)}
                placeholder="77.2090"
                className="w-28 glass-input px-2.5 py-1 rounded-lg font-mono text-xs"
              />
            </div>

            <button
              type="submit"
              className="px-3 py-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg transition"
            >
              Set GPS Pin Exactly
            </button>
          </form>
        )}

      </div>

      {/* Main Grid: Leaflet Map Container + Hospital Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: Map Container */}
        <div className="lg:col-span-2 glass-panel rounded-2xl border border-slate-800 p-6 space-y-6 flex flex-col justify-between">
          
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-cyan-400" />
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>Hospitals Near:</span>
                <span className="text-cyan-400 font-mono underline">{activeCityName}</span>
              </h3>
            </div>

            <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-lg border border-cyan-500/30 flex items-center gap-1.5">
              {isFetchingOsm ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                  <span>Fetching Real Hospitals...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{realOsmHospitals.length} Real Facilities</span>
                </>
              )}
            </span>
          </div>

          {/* REAL LEAFLET MAP CONTAINER WITH FLOATING RECENTER BUTTON */}
          <div className="w-full h-96 rounded-2xl border border-slate-800 overflow-hidden relative shadow-2xl bg-slate-950">
            <MapContainer
              center={[patientGps.lat, patientGps.lng]}
              zoom={13}
              scrollWheelZoom={true}
              style={{ width: '100%', height: '100%', backgroundColor: '#090d16' }}
            >
              <MapController 
                center={[patientGps.lat, patientGps.lng]} 
                onRegisterFlyTo={(fn) => { flyToGpsRef.current = fn; }} 
              />
              
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              />

              {/* Steady Patient Live Location Pin */}
              <Marker position={[patientGps.lat, patientGps.lng]} icon={patientIcon}>
                <Popup className="custom-popup">
                  <div className="p-1 text-xs font-mono text-slate-900">
                    <strong className="text-red-600 block">🚨 YOUR LIVE GPS LOCATION</strong>
                    <span>{activeCityName}</span>
                    <br />
                    <span>Lat: {patientGps.lat.toFixed(4)}, Lng: {patientGps.lng.toFixed(4)}</span>
                  </div>
                </Popup>
              </Marker>

              {/* Emergency Hospital Pins */}
              {filteredHospitals.map((hosp) => {
                const isSelected = selectedHospital && hosp.id === selectedHospital.id;
                return (
                  <Marker
                    key={hosp.id}
                    position={[hosp.latitude, hosp.longitude]}
                    icon={createHospitalIcon(hosp, isSelected)}
                    eventHandlers={{
                      click: () => setSelectedHospitalId(hosp.id),
                    }}
                  >
                    <Popup>
                      <div className="p-1 text-xs text-slate-900 font-sans space-y-1">
                        <strong className="block text-cyan-700 font-bold">{hosp.name}</strong>
                        <p className="text-[11px] text-slate-700">{hosp.address}</p>
                        <div className="flex justify-between text-[11px] font-mono font-bold text-emerald-700 border-t pt-1">
                          <span>Free ER Beds: {hosp.erBedsAvailable}</span>
                          <span>{hosp.distanceKm} km away</span>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}

              {/* 100% REAL OPENSTREETMAP STREET DRIVING POLYLINE ONLY */}
              {roadRouteCoords.length > 0 && (
                <Polyline
                  positions={roadRouteCoords}
                  pathOptions={{ color: '#38bdf8', weight: 5, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }}
                />
              )}

            </MapContainer>

            {/* FLOATING 1-CLICK "RECENTER MAP TO MY GPS" OVERLAY BUTTON */}
            <div className="absolute top-3 right-3 z-[1000]">
              <button
                type="button"
                onClick={handleRecenterCamera}
                className="px-3 py-1.5 rounded-xl bg-slate-900/90 backdrop-blur-md border border-cyan-500/50 text-cyan-300 hover:bg-slate-800 font-bold text-xs shadow-2xl transition flex items-center gap-1.5 active:scale-95"
              >
                <LocateFixed className="w-3.5 h-3.5 text-cyan-400" />
                <span>📍 Recenter Map</span>
              </button>
            </div>

          </div>

          {/* Clean Real Hospital Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredHospitals.map((hosp) => {
              const isSelected = selectedHospital && hosp.id === selectedHospital.id;
              const badge = getStatusBadge(hosp);

              return (
                <div
                  key={hosp.id}
                  onClick={() => setSelectedHospitalId(hosp.id)}
                  className={`p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between space-y-3 ${
                    isSelected
                      ? 'glass-panel-glow border-cyan-500/60 ring-2 ring-cyan-500/20'
                      : 'glass-panel border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badge.bg}`}>
                        {badge.text}
                      </span>
                      <h4 className="font-bold text-sm text-white mt-1.5 leading-snug">{hosp.name}</h4>
                      <p className="text-[11px] text-slate-400 truncate">{hosp.address} • <strong className="text-cyan-400">{hosp.distanceKm} km away</strong></p>
                    </div>

                    <span className="px-2 py-0.5 bg-slate-800 text-slate-300 font-mono text-[10px] rounded border border-slate-700 flex-shrink-0">
                      {hosp.traumaLevel}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono">
                    <div>
                      <span className="text-slate-500 block text-[10px]">ER Beds Available</span>
                      <span className="font-bold text-emerald-400 text-sm">
                        {hosp.erBedsAvailable} <span className="text-slate-500 text-xs">/ {hosp.erBedsTotal}</span>
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[10px]">ICU Beds Available</span>
                      <span className="font-bold text-amber-400 text-sm">
                        {hosp.icuBedsAvailable} <span className="text-slate-500 text-xs">/ {hosp.icuBedsTotal}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-400" /> ER Response: <strong className="text-slate-200">{hosp.avgWaitTimeMin} mins</strong>
                    </span>
                    <span className="text-cyan-400 font-semibold flex items-center gap-0.5">
                      Select Hospital <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

        </div>

        {/* Right Column: Emergency Bed Pre-Reservation Form */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-5 flex flex-col justify-between">
          
          <div className="space-y-4">
            <div className="pb-3 border-b border-slate-800">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/40 flex items-center gap-1.5 w-fit mb-2">
                <ShieldAlert className="w-3.5 h-3.5" /> Emergency Bed Pre-Reservation
              </span>
              <h3 className="text-lg font-bold text-white">Direct ER Admission Ticket</h3>
              <p className="text-xs text-slate-400">
                Reserves 1 ER bed at <strong className="text-white underline">{selectedHospital ? selectedHospital.name : 'Selected Hospital'}</strong> and notifies emergency triage staff.
              </p>
            </div>

            {selectedHospital && (
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Target Hospital:</span>
                  <span className="font-bold text-cyan-400 font-mono truncate max-w-[140px]">{selectedHospital.name}</span>
                </div>
                <p className="font-semibold text-slate-200 text-xs">{selectedHospital.name}</p>
                <div className="flex justify-between text-[11px] text-slate-400 border-t border-slate-800 pt-2 font-mono">
                  <span>Available ER Beds: <strong className="text-emerald-400">{selectedHospital.erBedsAvailable}</strong></span>
                  <span>Distance: <strong className="text-amber-400">{selectedHospital.distanceKm} km</strong></span>
                </div>
              </div>
            )}

            <form onSubmit={handleReserve} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Patient Full Name *</label>
                <input 
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Contact Phone (for Dispatch SMS) *</label>
                <input 
                  type="text"
                  required
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Accident / Incident Details *</label>
                <textarea 
                  rows={3}
                  required
                  value={accidentDetails}
                  onChange={(e) => setAccidentDetails(e.target.value)}
                  placeholder="Describe collision, bleeding, trauma symptoms..."
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={isReserving || !selectedHospital || selectedHospital.erBedsAvailable === 0}
                className={`w-full py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-xl transition transform active:scale-95 ${
                  !selectedHospital || selectedHospital.erBedsAvailable === 0
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                    : 'bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white shadow-red-500/25 font-bold'
                }`}
              >
                <QrCode className="w-4 h-4 text-cyan-300" />
                {isReserving ? 'Reserving ER Bed...' : 'RESERVE ER BED & GENERATE REAL QR TICKET'}
              </button>
            </form>
          </div>

          <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <PhoneCall className="w-3 h-3 text-emerald-400" /> Ambulance Dispatch: <strong>102 / 911</strong>
            </span>
            <span className="text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Direct Triage Sync
            </span>
          </div>

        </div>

      </div>

    </div>
  );
};
