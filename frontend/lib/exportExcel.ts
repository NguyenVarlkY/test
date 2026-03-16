import type { RequestResponse } from "@/lib/api/requests";

export async function exportRequestsToExcel(
  requests: RequestResponse[],
  filename = "requests.xlsx"
) {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Requests", {
    headerFooter: { firstHeader: "Approval Requests" },
  });

  sheet.columns = [
    { header: "ID", key: "id", width: 36 },
    { header: "Title", key: "title", width: 30 },
    { header: "Description", key: "description", width: 40 },
    { header: "Status", key: "status", width: 12 },
    { header: "Type", key: "requestType", width: 12 },
    { header: "Created by", key: "createdByName", width: 20 },
    { header: "Created at", key: "createdAt", width: 20 },
    { header: "Deadline", key: "deadline", width: 20 },
  ];

  sheet.getRow(1).font = { bold: true };
  requests.forEach((r) => {
    sheet.addRow({
      id: r.id,
      title: r.title,
      description: r.description ?? "",
      status: r.status,
      requestType: r.requestType,
      createdByName: r.createdByName,
      createdAt: r.createdAt ? new Date(r.createdAt).toLocaleString() : "",
      deadline: r.deadline ? new Date(r.deadline).toLocaleString() : "",
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
