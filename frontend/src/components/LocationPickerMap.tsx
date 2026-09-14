import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { IconSearch, IconMapPin, IconClose, IconCheck, IconLink, IconInfo } from "./Icons";
import { useLanguage } from "../i18n/LanguageContext";

interface LocationPickerMapProps {
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number;
  onChange: (lat: number, lng: number) => void;
}

// Chiroyli SVG Marker (hech qanday tashqi rasm fayliga bog'liq emas)
const createPinIcon = () =>
  L.divIcon({
    className: "custom-map-pin",
    html: `
      <div style="position: relative; width: 36px; height: 36px; transform: translate(-18px, -36px);">
        <svg viewBox="0 0 24 24" width="36" height="36" fill="#2563EB" stroke="#FFFFFF" stroke-width="1.5" style="filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
          <circle cx="12" cy="9" r="2.8" fill="#FFFFFF"/>
        </svg>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
  });

export default function LocationPickerMap({
  latitude,
  longitude,
  radiusMeters,
  onChange,
}: LocationPickerMapProps) {
  const { t } = useLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  // Qidiruv holati
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<
    Array<{ display_name: string; lat: string; lon: string }>
  >([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  // Havola yoki matn orqali tezkor aniqlash holati
  const [smartPasteInput, setSmartPasteInput] = useState("");
  const [pasteSuccess, setPasteSuccess] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  // Xarita boshlang'ich markazi (O'zbekiston / Toshkent)
  const defaultLat = latitude ?? 41.311081;
  const defaultLng = longitude ?? 69.240562;

  // Xaritani initsializatsiya qilish
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [defaultLat, defaultLng],
      zoom: latitude && longitude ? 16 : 12,
      zoomControl: true,
    });

    // OpenStreetMap plitalari (to'liq bepul, O'zbekiston binolari va ko'chalari bilan)
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap",
    }).addTo(map);

    const pinIcon = createPinIcon();

    // Marker
    const marker = L.marker([defaultLat, defaultLng], {
      icon: pinIcon,
      draggable: true,
    }).addTo(map);

    // Radius doirasi (filial ruxsat doirasi)
    const circle = L.circle([defaultLat, defaultLng], {
      radius: radiusMeters,
      color: "#2563EB",
      fillColor: "#3B82F6",
      fillOpacity: 0.15,
      weight: 2,
    }).addTo(map);

    // Xaritani bosganda markerni ko'chirish
    map.on("click", (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);
      circle.setLatLng([lat, lng]);
      onChange(parseFloat(lat.toFixed(6)), parseFloat(lng.toFixed(6)));
    });

    // Markerni sudrab qo'yganda
    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      circle.setLatLng(pos);
      onChange(parseFloat(pos.lat.toFixed(6)), parseFloat(pos.lng.toFixed(6)));
    });

    mapInstanceRef.current = map;
    markerRef.current = marker;
    circleRef.current = circle;

    // Mini App yoki modal ichida xarita o'lchami to'g'ri moslashishi uchun
    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Tashqi tomondan latitude / longitude yoki radius o'zgarganda xaritani yangilash
  useEffect(() => {
    if (!mapInstanceRef.current || !markerRef.current || !circleRef.current) return;
    if (latitude !== null && longitude !== null) {
      const currentPos = markerRef.current.getLatLng();
      if (
        Math.abs(currentPos.lat - latitude) > 0.00001 ||
        Math.abs(currentPos.lng - longitude) > 0.00001
      ) {
        markerRef.current.setLatLng([latitude, longitude]);
        circleRef.current.setLatLng([latitude, longitude]);
        mapInstanceRef.current.panTo([latitude, longitude]);
      }
    }
    circleRef.current.setRadius(radiusMeters);
  }, [latitude, longitude, radiusMeters]);

  // Manzil bo'yicha qidiruv (Nominatim API)
  async function handleSearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    setShowResults(true);
    try {
      // O'zbekiston bo'yicha qidiruvni ustun qo'yish
      const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=uz&limit=5&q=${encodeURIComponent(
        searchQuery.trim()
      )}`;
      const res = await fetch(url, {
        headers: { "Accept-Language": "uz,ru,en" },
      });
      const data = await res.json();
      setSearchResults(data);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }

  // Qidiruv natijasini tanlaganda
  function selectSearchResult(res: { lat: string; lon: string; display_name: string }) {
    const lat = parseFloat(parseFloat(res.lat).toFixed(6));
    const lng = parseFloat(parseFloat(res.lon).toFixed(6));
    onChange(lat, lng);
    setShowResults(false);
    setSearchQuery(res.display_name.split(",")[0]);

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lat, lng], 17, { duration: 1.2 });
    }
  }

  // Yandex Maps, Google Maps yoki koordinatalarni matndan ajratib olish
  function parseAndApplySmartPaste(text: string) {
    setSmartPasteInput(text);
    const trimmed = text.trim();
    if (!trimmed) return;

    let foundLat: number | null = null;
    let foundLng: number | null = null;

    // 1. Koordinata raqamlari (masalan: 41.311081, 69.240562 yoki 41.311081 69.240562)
    const rawCoordsMatch = trimmed.match(/(-?\d{1,2}\.\d{4,9})[,\s]+(-?\d{1,3}\.\d{4,9})/);
    if (rawCoordsMatch) {
      const p1 = parseFloat(rawCoordsMatch[1]);
      const p2 = parseFloat(rawCoordsMatch[2]);
      // O'zbekistonda Lat ~37-45 oralig'ida, Lng ~56-74 oralig'ida
      if (p1 >= 35 && p1 <= 46 && p2 >= 55 && p2 <= 75) {
        foundLat = p1;
        foundLng = p2;
      } else if (p2 >= 35 && p2 <= 46 && p1 >= 55 && p1 <= 75) {
        foundLat = p2;
        foundLng = p1;
      }
    }

    // 2. Yandex Maps havolasi (masalan: ?ll=69.240562,41.311081 yoki coords=41.311081,69.240562)
    if (!foundLat) {
      const yandexLl = trimmed.match(/[?&]ll=(-?\d+\.\d+)[,%2C]+(-?\d+\.\d+)/);
      if (yandexLl) {
        // Yandex ll parametri: [longitude, latitude] tartibida beriladi
        foundLng = parseFloat(yandexLl[1]);
        foundLat = parseFloat(yandexLl[2]);
      }
    }

    // 3. Google Maps havolasi (masalan: /@41.311081,69.240562 yoki ?q=41.311081,69.240562)
    if (!foundLat) {
      const googleMatch = trimmed.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ||
        trimmed.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
      if (googleMatch) {
        foundLat = parseFloat(googleMatch[1]);
        foundLng = parseFloat(googleMatch[2]);
      }
    }

    if (foundLat !== null && foundLng !== null) {
      const finalLat = parseFloat(foundLat.toFixed(6));
      const finalLng = parseFloat(foundLng.toFixed(6));
      onChange(finalLat, finalLng);
      setPasteSuccess(`${t("selected_point_label")} ${finalLat}, ${finalLng}`);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo([finalLat, finalLng], 17, { duration: 1.2 });
      }
      setTimeout(() => setPasteSuccess(null), 3500);
    }
  }

  // Joriy GPS joylashuvni olish
  function useCurrentGps() {
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = parseFloat(pos.coords.latitude.toFixed(6));
        const lng = parseFloat(pos.coords.longitude.toFixed(6));
        onChange(lat, lng);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([lat, lng], 17, { duration: 1.2 });
        }
        setGpsLoading(false);
      },
      () => {
        alert(t("gps_error"));
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <div className="space-y-2.5">
      {/* 1. Manzil qidiruv qatori */}
      <div className="relative">
        <form onSubmit={handleSearch} className="relative flex items-center">
          <IconSearch className="w-4 h-4 text-gray-400 absolute left-3" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => {
              if (searchResults.length > 0) setShowResults(true);
            }}
            placeholder={t("map_search_placeholder")}
            className="w-full pl-9 pr-20 py-2.5 text-xs border border-gray-200 rounded-xl outline-none focus:border-blue-500 bg-white shadow-xs"
          />
          <button
            type="submit"
            disabled={searching}
            className="absolute right-1.5 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-semibold transition-colors disabled:opacity-60"
          >
            {searching ? "..." : t("map_search_btn")}
          </button>
        </form>

        {/* Qidiruv natijalari dropdowni */}
        {showResults && searchResults.length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-100 rounded-xl shadow-xl z-[1000] overflow-hidden max-h-48 overflow-y-auto divide-y divide-gray-50">
            <div className="flex justify-between items-center px-3 py-1.5 bg-gray-50 text-[10px] font-bold text-gray-500">
              <span>{t("found_addresses")}</span>
              <button
                type="button"
                onClick={() => setShowResults(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <IconClose className="w-3.5 h-3.5" />
              </button>
            </div>
            {searchResults.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => selectSearchResult(item)}
                className="w-full text-left px-3 py-2 hover:bg-blue-50/70 text-xs text-gray-700 transition-colors flex items-start gap-1.5"
              >
                <IconMapPin className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                <span className="truncate">{item.display_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2. Xarita konteyneri */}
      <div className="relative rounded-2xl overflow-hidden border border-gray-200 shadow-inner bg-gray-50">
        <div
          ref={mapContainerRef}
          style={{ height: "260px", width: "100%", zIndex: 1 }}
        />

        {/* Xarita ustidagi ko'rsatma banneri */}
        <div className="absolute top-2 left-2 right-2 bg-white/90 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-gray-200/70 text-[11px] text-gray-600 flex items-center justify-between pointer-events-none shadow-xs z-[400]">
          <span className="truncate flex items-center gap-1.5 font-medium">
            <IconInfo className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <b>{t("map_hint")}</b>
          </span>
          <span className="text-blue-600 font-bold shrink-0 ml-1">
            {radiusMeters}{t("meter_short")} {t("radius_text")}
          </span>
        </div>

        {/* Joriy GPS tugmasi (xarita ustida) */}
        <button
          type="button"
          onClick={useCurrentGps}
          disabled={gpsLoading}
          className="absolute bottom-3 right-3 bg-white hover:bg-gray-50 text-blue-600 border border-gray-200 p-2.5 rounded-xl shadow-md active:scale-95 transition-all flex items-center gap-1.5 text-xs font-semibold z-[400] disabled:opacity-60"
        >
          <IconMapPin className={`w-4 h-4 text-blue-600 ${gpsLoading ? "animate-bounce" : ""}`} />
          <span>{gpsLoading ? t("calculating") : t("current_gps_btn")}</span>
        </button>
      </div>

      {/* 3. Yandex / Google Maps havolasini yoki koordinatani tezkor tashlash (Smart Paste) */}
      <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-2.5 space-y-1.5">
        <label className="text-[11px] font-semibold text-blue-900 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <IconLink className="w-3.5 h-3.5 text-blue-600" />
            <span>{t("smart_paste_label")}</span>
          </span>
          {pasteSuccess && (
            <span className="text-green-600 font-bold flex items-center gap-0.5">
              <IconCheck className="w-3 h-3" /> {t("smart_paste_detected")}
            </span>
          )}
        </label>
        <input
          value={smartPasteInput}
          onChange={(e) => parseAndApplySmartPaste(e.target.value)}
          placeholder={t("smart_paste_placeholder")}
          className="w-full border border-blue-200 bg-white rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
        />
        {latitude !== null && longitude !== null && (
          <p className="text-[10px] text-blue-700 font-medium flex items-center gap-1.5">
            <IconMapPin className="w-3 h-3 text-blue-600 shrink-0" />
            <span>{t("selected_point_label")}</span>
            <b>{latitude.toFixed(6)}, {longitude.toFixed(6)}</b>
          </p>
        )}
      </div>
    </div>
  );
}
