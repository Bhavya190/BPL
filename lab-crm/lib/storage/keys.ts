export function getReportStorageKey(orderNumber: string, version: number): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `reports/${year}/${month}/${orderNumber}/report-v${version}.pdf`;
}
