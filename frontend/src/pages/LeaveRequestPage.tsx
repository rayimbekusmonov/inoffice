import { useState } from "react";
import { submitLeaveRequest } from "../api/endpoints";

/** TT 3.2: "Ruxsat so'rovi yuborish (sababi, sanalar oralig'i, izoh)" */
export default function LeaveRequestPage() {
  const [requestType, setRequestType] = useState<"SICK" | "VACATION" | "PERSONAL">("SICK");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!startDate || !endDate) {
      setError("Sanalar oralig'ini kiriting");
      return;
    }
    try {
      await submitLeaveRequest({ requestType, startDate, endDate, reason });
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Xatolik yuz berdi");
    }
  }

  if (submitted) {
    return (
      <div className="max-w-md mx-auto p-4 text-center mt-10">
        <p className="text-2xl mb-2">✅</p>
        <p className="font-semibold text-gray-800">So'rovingiz yuborildi</p>
        <p className="text-sm text-gray-500 mt-1">
          Administrator tasdiqlashini kuting.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto p-4 space-y-4">
      <h1 className="text-xl font-bold text-gray-800 mt-2">Ruxsat so'rovi</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 bg-white rounded-2xl p-4 border border-gray-100">
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Turi</label>
          <select
            value={requestType}
            onChange={(e) => setRequestType(e.target.value as any)}
            className="w-full border border-gray-200 rounded-xl p-3"
          >
            <option value="SICK">Kasallik</option>
            <option value="VACATION">Ta'til</option>
            <option value="PERSONAL">Shaxsiy sabab</option>
          </select>
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-600 mb-1">Boshlanish</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full border border-gray-200 rounded-xl p-3"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-600 mb-1">Tugash</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full border border-gray-200 rounded-xl p-3"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Izoh / sabab</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            className="w-full border border-gray-200 rounded-xl p-3"
            placeholder="Qo'shimcha izoh yozing..."
          />
        </div>

        <button
          type="submit"
          className="w-full py-4 rounded-xl bg-brand-600 text-white font-semibold"
        >
          Yuborish
        </button>
      </form>
    </div>
  );
}
