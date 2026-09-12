import { useEffect, useState } from "react";
import StatusCard from "../components/StatusCard";
import MonthCalendar from "../components/MonthCalendar";
import CameraCapture from "../components/CameraCapture";
import { checkIn, checkOut, getMySummary, AttendanceDay } from "../api/endpoints";
import { hapticError, hapticSuccess } from "../telegram";

const now = new Date();

export default function EmployeeHome() {
  const [showCamera, setShowCamera] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState<AttendanceDay[]>([]);
  const [today, setToday] = useState<AttendanceDay | null>(null);

  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  async function loadSummary() {
    const data = await getMySummary(month, year);
    setDays(data.days);
    const todayIso = now.toISOString().slice(0, 10);
    const todayRecord = data.days.find((d) => d.attendanceDate.slice(0, 10) === todayIso);
    setToday(todayRecord || null);
  }

  useEffect(() => {
    loadSummary().catch(() => setError("Ma'lumotlarni yuklab bo'lmadi"));
  }, []);

  function requestCheckIn() {
    setError(null);
    setShowCamera(true);
  }

  async function handleSelfieCaptured(blob: Blob) {
    setShowCamera(false);
    setLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await checkIn({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            selfie: blob,
          });
          hapticSuccess();
          await loadSummary();
        } catch (err: any) {
          hapticError();
          setError(err?.response?.data?.message || "Check-in xatoligi yuz berdi");
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setError("Joylashuvni aniqlab bo'lmadi. GPS ruxsatini yoqing.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleCheckOut() {
    setLoading(true);
    setError(null);
    try {
      await checkOut();
      hapticSuccess();
      await loadSummary();
    } catch (err: any) {
      hapticError();
      setError(err?.response?.data?.message || "Check-out xatoligi yuz berdi");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto p-4 space-y-4">
      <h1 className="text-xl font-bold text-gray-800 mt-2">Mening davomatim</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
          {error}
        </div>
      )}

      <StatusCard
        isCheckedIn={!!today?.checkInTime}
        isCheckedOut={!!today?.checkOutTime}
        status={today?.status}
        onCheckIn={requestCheckIn}
        onCheckOut={handleCheckOut}
        loading={loading}
      />

      <div>
        <h2 className="text-sm font-semibold text-gray-500 mb-2">Shu oy</h2>
        <MonthCalendar days={days} month={month} year={year} />
      </div>

      {showCamera && (
        <CameraCapture
          onCapture={handleSelfieCaptured}
          onCancel={() => setShowCamera(false)}
        />
      )}
    </div>
  );
}
