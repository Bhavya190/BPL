import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { ReportDataPayload } from "./report-data";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 9, fontFamily: "Helvetica", color: "#333" },
  header: { borderBottom: 2, borderColor: "#0f766e", paddingBottom: 8, marginBottom: 15, flexDirection: "row", justifyContent: "space-between" },
  labTitleBox: { flex: 1 },
  labName: { fontSize: 16, fontWeight: "bold", color: "#0f766e" },
  labInfo: { fontSize: 8, color: "#4b5563", marginTop: 2 },
  patientSection: { flexDirection: "row", backgroundColor: "#f8fafc", border: 1, borderColor: "#e2e8f0", padding: 8, borderRadius: 4, marginBottom: 15 },
  patientCol: { flex: 1 },
  patientRow: { flexDirection: "row", marginBottom: 3 },
  patientLabel: { width: 80, fontWeight: "bold", color: "#475569" },
  patientValue: { flex: 1, color: "#1e293b" },
  title: { fontSize: 12, fontWeight: "bold", textAlign: "center", marginBottom: 10, textTransform: "uppercase", color: "#0f766e" },
  tableHeader: { flexDirection: "row", borderBottom: 1, borderTop: 1, borderColor: "#cbd5e1", paddingVertical: 4, backgroundColor: "#f1f5f9", fontWeight: "bold", color: "#334155" },
  tableRow: { flexDirection: "row", paddingVertical: 4, borderBottom: 1, borderColor: "#f1f5f9", alignItems: "center" },
  subTableRow: { flexDirection: "row", paddingVertical: 3, borderBottom: 1, borderColor: "#f8fafc", paddingLeft: 15, color: "#475569", alignItems: "center" },
  testName: { flex: 2 },
  resultValue: { flex: 1.5, fontWeight: "bold" },
  unit: { flex: 1 },
  refRange: { flex: 2 },
  flag: { flex: 0.5, color: "#dc2626", fontWeight: "bold", textAlign: "center" },
  signatureSection: { marginTop: 50, flexDirection: "row", justifyContent: "space-between" },
  signatureBox: { alignItems: "center", width: 150 },
  signatureLine: { width: "100%", borderTop: 1, borderColor: "#cbd5e1", marginBottom: 3 },
  disclaimer: { marginTop: 40, fontSize: 7, color: "#94a3b8", textAlign: "center", borderTop: 1, borderColor: "#f1f5f9", paddingTop: 8 }
});

export const ReportTemplate = ({ data, labProfile }: { data: Exclude<ReportDataPayload, null>; labProfile?: any }) => {
  const patient = data.patient;
  const referralDoctor = data.referralDoctor;
  const clinic = data.clinic;
  
  const labName = labProfile?.name || "ANTIGRAVITY PATHOLOGY LABS";
  const labAddress = labProfile?.address || "123 Diagnostic Block, Medical Hub";
  const labPhone = labProfile?.phone || "+91-98765-43210";
  const labEmail = labProfile?.email || "reports@antigravitylab.com";

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Lab Header */}
        <View style={styles.header}>
          <View style={styles.labTitleBox}>
            <Text style={styles.labName}>{labName}</Text>
            <Text style={styles.labInfo}>{labAddress}</Text>
            <Text style={styles.labInfo}>Phone: {labPhone} | Email: {labEmail}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontSize: 12, fontWeight: "bold", color: "#0f766e" }}>DIAGNOSTIC REPORT</Text>
            <Text style={{ fontSize: 8, color: "#64748b", marginTop: 2 }}>Order No: {data.orderNumber}</Text>
          </View>
        </View>

        {/* Patient Info */}
        <View style={styles.patientSection}>
          <View style={styles.patientCol}>
            <View style={styles.patientRow}>
              <Text style={styles.patientLabel}>Patient Name:</Text>
              <Text style={styles.patientValue}>{patient.firstName} {patient.lastName}</Text>
            </View>
            <View style={styles.patientRow}>
              <Text style={styles.patientLabel}>MRN / Patient ID:</Text>
              <Text style={styles.patientValue}>{patient.mrn}</Text>
            </View>
            <View style={styles.patientRow}>
              <Text style={styles.patientLabel}>Age / Gender:</Text>
              <Text style={styles.patientValue}>
                {patient.birthDate ? `${Math.floor((Date.now() - new Date(patient.birthDate).getTime()) / 31557600000)} Yrs` : "N/A"} / {patient.gender}
              </Text>
            </View>
          </View>
          <View style={styles.patientCol}>
            <View style={styles.patientRow}>
              <Text style={styles.patientLabel}>Referred By:</Text>
              <Text style={styles.patientValue}>{referralDoctor?.name || "Self / Walk-in"}</Text>
            </View>
            <View style={styles.patientRow}>
              <Text style={styles.patientLabel}>Clinic / Center:</Text>
              <Text style={styles.patientValue}>{clinic?.name || "Direct Walk-in"}</Text>
            </View>
            <View style={styles.patientRow}>
              <Text style={styles.patientLabel}>Registered On:</Text>
              <Text style={styles.patientValue}>{new Date(data.createdAt).toLocaleString()}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.title}>Test Results</Text>

        {/* Results Table Header */}
        <View style={styles.tableHeader}>
          <Text style={[styles.testName, { paddingLeft: 4 }]}>Investigation</Text>
          <Text style={styles.resultValue}>Observed Value</Text>
          <Text style={styles.unit}>Unit</Text>
          <Text style={styles.refRange}>Reference Interval</Text>
          <Text style={styles.flag}>Flag</Text>
        </View>

        {/* Results Table Rows */}
        {data.items.map((item) => {
          const test = item.test;
          const result = item.result;

          if (!result) {
            return (
              <View key={item.id} style={styles.tableRow}>
                <Text style={[styles.testName, { paddingLeft: 4 }]}>{test.name}</Text>
                <Text style={[styles.resultValue, { color: "#94a3b8", fontStyle: "italic" }]}>Pending / Not Entered</Text>
                <Text style={styles.unit}>{test.unit || "-"}</Text>
                <Text style={styles.refRange}>{test.referenceRangeText || "-"}</Text>
                <Text style={styles.flag}>-</Text>
              </View>
            );
          }

          if (result.formatType === "MULTI_FIELD") {
            const schema = test.resultSchema as any;
            const values = (result.jsonValue || {}) as Record<string, any>;
            
            return (
              <View key={item.id} style={{ borderBottom: 1, borderColor: "#e2e8f0" }}>
                {/* Main test group row */}
                <View style={[styles.tableRow, { backgroundColor: "#fafafa", borderBottom: 0 }]}>
                  <Text style={[styles.testName, { fontWeight: "bold", paddingLeft: 4 }]}>{test.name}</Text>
                  <Text style={styles.resultValue}></Text>
                  <Text style={styles.unit}></Text>
                  <Text style={styles.refRange}></Text>
                  <Text style={styles.flag}></Text>
                </View>
                
                {/* Sub-rows for each field */}
                {schema?.fields?.map((field: any) => {
                  const val = values[field.name];
                  const isAbnormal = field.refLow !== undefined && field.refHigh !== undefined && val !== undefined && 
                    (Number(val) < Number(field.refLow) || Number(val) > Number(field.refHigh));

                  return (
                    <View key={field.name} style={styles.subTableRow}>
                      <Text style={styles.testName}>• {field.displayName || field.name}</Text>
                      <Text style={[styles.resultValue, isAbnormal ? { color: "#dc2626" } : {}]}>
                        {val !== undefined ? val : "N/A"}
                      </Text>
                      <Text style={styles.unit}>{field.unit || "-"}</Text>
                      <Text style={styles.refRange}>
                        {field.refLow !== undefined && field.refHigh !== undefined 
                          ? `${Number(field.refLow).toFixed(1)} - ${Number(field.refHigh).toFixed(1)}` 
                          : "-"}
                      </Text>
                      <Text style={styles.flag}>{isAbnormal ? "H/L" : ""}</Text>
                    </View>
                  );
                })}
              </View>
            );
          }

          // Single value formats
          let displayVal = "";
          if (result.formatType === "NUMERIC") {
            displayVal = result.numericValue ? Number(result.numericValue).toFixed(2) : "N/A";
          } else if (result.formatType === "BOOLEAN") {
            displayVal = result.booleanValue === true ? "Positive / Reactive" : result.booleanValue === false ? "Negative / Non-Reactive" : "N/A";
          } else {
            displayVal = result.textValue || "N/A";
          }

          return (
            <View key={item.id} style={styles.tableRow}>
              <Text style={[styles.testName, { paddingLeft: 4 }]}>{test.name}</Text>
              <Text style={[styles.resultValue, result.abnormalFlag ? { color: "#dc2626" } : {}]}>
                {displayVal}
              </Text>
              <Text style={styles.unit}>{result.unit || test.unit || "-"}</Text>
              <Text style={styles.refRange}>{result.referenceRangeSnapshot || test.referenceRangeText || "-"}</Text>
              <Text style={styles.flag}>{result.abnormalFlag ? "*" : ""}</Text>
            </View>
          );
        })}

        {/* Signature Line */}
        <View style={styles.signatureSection}>
          <View style={styles.signatureBox}>
            <Text style={{ color: "#64748b", fontSize: 8 }}>Prepared By</Text>
            <Text style={{ marginTop: 20, fontWeight: "bold" }}>Lab Technician</Text>
          </View>
          <View style={styles.signatureBox}>
            <View style={styles.signatureLine} />
            <Text style={{ color: "#64748b", fontSize: 8 }}>Authorized Signature</Text>
            <Text style={{ fontWeight: "bold", color: "#0f766e" }}>Dr. Rajesh Varma, MD</Text>
            <Text style={{ fontSize: 7, color: "#64748b" }}>Consulting Pathologist</Text>
          </View>
        </View>

        {/* Disclaimer */}
        <View style={styles.disclaimer}>
          <Text>This is a computer-generated diagnostic report. It is intended for the use of clinical practitioners for diagnosis and correlation.</Text>
          <Text style={{ marginTop: 2 }}>Report generated on {new Date().toLocaleString()}</Text>
        </View>
      </Page>
    </Document>
  );
};
