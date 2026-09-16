import ExcelJS from "exceljs";
import { prisma } from "../config/prisma";

/**
 * TT 3.1: "Oylik va haftalik tabel hisobotlarini ko'rish va Excel (.xlsx)
 * formatida yuklab olish." va 6-bo'lim: GET /api/v1/admin/reports/export-excel
 */
export async function generateMonthlyExcelReport(
  month: number,
  year: number
): Promise<ExcelJS.Buffer> {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));

  const users = await prisma.user.findMany({
    where: { isActive: true },
    include: {
      branch: true,
      attendances: {
        where: { attendanceDate: { gte: start, lt: end } },
        orderBy: { attendanceDate: "asc" },
      },
    },
    orderBy: { fullName: "asc" },
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Attendance Platform";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(`Tabel ${month}-${year}`);

  sheet.columns = [
    { header: "Xodim", key: "fullName", width: 25 },
    { header: "Filial", key: "branch", width: 20 },
    { header: "Sana", key: "date", width: 14 },
    { header: "Kelgan vaqti", key: "checkIn", width: 18 },
    { header: "Ketgan vaqti", key: "checkOut", width: 18 },
    { header: "Status", key: "status", width: 14 },
    { header: "Kechikish (daq)", key: "lateMinutes", width: 16 },
    { header: "Jami ish vaqti (daq)", key: "workedMinutes", width: 18 },
    { header: "Ofisda bo'lgan (daq)", key: "inOfficeMinutes", width: 18 },
    { header: "Tashqarida bo'lgan (daq)", key: "awayMinutes", width: 20 },
  ];
  sheet.getRow(1).font = { bold: true };

  for (const user of users) {
    if (user.attendances.length === 0) continue;
    for (const a of user.attendances) {
      sheet.addRow({
        fullName: user.fullName,
        branch: user.branch?.name ?? "-",
        date: a.attendanceDate.toISOString().slice(0, 10),
        checkIn: a.checkInTime ? a.checkInTime.toISOString().slice(11, 19) : "-",
        checkOut: a.checkOutTime ? a.checkOutTime.toISOString().slice(11, 19) : "-",
        status: a.status,
        lateMinutes: a.lateMinutes,
        workedMinutes: a.workedMinutes,
        inOfficeMinutes: a.inOfficeMinutes,
        awayMinutes: a.awayMinutes,
      });
    }
  }

  // Umumiy jamlanma varag'i
  const summarySheet = workbook.addWorksheet("Jamlanma");
  summarySheet.columns = [
    { header: "Xodim", key: "fullName", width: 25 },
    { header: "Filial", key: "branch", width: 20 },
    { header: "Jami kechikish (daq)", key: "totalLate", width: 20 },
    { header: "Jami ish vaqti (soat)", key: "totalHours", width: 20 },
    { header: "Ofisda bo'lgan (soat)", key: "inOfficeHours", width: 20 },
    { header: "Tashqarida bo'lgan (soat)", key: "awayHours", width: 22 },
    { header: "Kelmagan kunlar", key: "absentDays", width: 18 },
  ];
  summarySheet.getRow(1).font = { bold: true };

  for (const user of users) {
    const totalLate = user.attendances.reduce((s, a) => s + a.lateMinutes, 0);
    const totalMinutes = user.attendances.reduce((s, a) => s + a.workedMinutes, 0);
    const totalInOffice = user.attendances.reduce((s, a) => s + a.inOfficeMinutes, 0);
    const totalAway = user.attendances.reduce((s, a) => s + a.awayMinutes, 0);
    const absentDays = user.attendances.filter((a) => a.status === "ABSENT").length;
    summarySheet.addRow({
      fullName: user.fullName,
      branch: user.branch?.name ?? "-",
      totalLate,
      totalHours: Math.round((totalMinutes / 60) * 10) / 10,
      inOfficeHours: Math.round((totalInOffice / 60) * 10) / 10,
      awayHours: Math.round((totalAway / 60) * 10) / 10,
      absentDays,
    });
  }

  return workbook.xlsx.writeBuffer();
}
