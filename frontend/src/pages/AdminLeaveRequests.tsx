import { useEffect, useState } from "react";
import { LeaveRequestAdmin, listLeaveRequestsAdmin, reviewLeaveRequest } from "../api/endpoints";

/** TT 3.1: "Ruxsat so'rovlarini (kasallik, ta'til, sababli javob) tasdiqlash yoki rad etish" */
export default function AdminLeaveRequests() {
  const [requests, setRequests] = useState<LeaveRequestAdmin[]>([]);

  async function load() {
    setRequests(await listLeaveRequestsAdmin("PENDING"));
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function decide(id: string, decision: "APPROVED" | "REJECTED") {
    await reviewLeaveRequest(id, decision);
    await load();
  }

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <h1 className="text-xl font-bold text-gray-800 mt-2">Ruxsat so'rovlari</h1>

      {requests.length === 0 && (
        <p className="text-gray-500 text-sm">Hozircha kutilayotgan so'rovlar yo'q.</p>
      )}

      <div className="space-y-3">
        {requests.map((r) => (
          <div key={r.id} className="bg-white rounded-xl p-4 border border-gray-100">
            <p className="font-semibold">{r.employee}</p>
            <p className="text-sm text-gray-500">
              {r.requestType} · {r.startDate.slice(0, 10)} — {r.endDate.slice(0, 10)}
            </p>
            {r.reason && <p className="text-sm mt-1 text-gray-700">"{r.reason}"</p>}
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => decide(r.id, "APPROVED")}
                className="flex-1 py-2 rounded-lg bg-ontime text-white text-sm font-medium"
              >
                Tasdiqlash
              </button>
              <button
                onClick={() => decide(r.id, "REJECTED")}
                className="flex-1 py-2 rounded-lg bg-absent text-white text-sm font-medium"
              >
                Rad etish
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
