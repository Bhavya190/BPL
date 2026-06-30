import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { ReportTemplate } from "./report-template";
import { ReportDataPayload } from "./report-data";

export async function generateReportPdf(
  data: Exclude<ReportDataPayload, null>,
  labProfile?: { name: string; address: string; phone: string; email: string }
): Promise<Buffer> {
  const element = React.createElement(ReportTemplate, { data, labProfile });
  const pdfBuffer = await renderToBuffer(element as any);
  return pdfBuffer;
}
