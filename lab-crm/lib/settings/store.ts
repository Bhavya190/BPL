import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";

const SETTINGS_DIR = join(process.cwd(), "data");
const SETTINGS_FILE = join(SETTINGS_DIR, "settings.json");

const defaultSettings = {
  labProfile: {
    name: "ANTIGRAVITY PATHOLOGY LABS",
    address: "123 Diagnostic Block, Medical Hub, New Delhi",
    phone: "+91-98765-43210",
    email: "reports@antigravitylab.com"
  },
  template: {
    headerText: "CONFIDENTIAL CLINICAL PATHOLOGY REPORT",
    footerText: "This report is generated for interpretation by qualified medical professionals only.",
    signatureText: "Dr. Rajesh Varma, MD"
  }
};

export function getSettings() {
  if (!existsSync(SETTINGS_DIR)) {
    mkdirSync(SETTINGS_DIR, { recursive: true });
  }
  if (!existsSync(SETTINGS_FILE)) {
    writeFileSync(SETTINGS_FILE, JSON.stringify(defaultSettings, null, 2));
    return defaultSettings;
  }
  try {
    const raw = readFileSync(SETTINGS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: any) {
  if (!existsSync(SETTINGS_DIR)) {
    mkdirSync(SETTINGS_DIR, { recursive: true });
  }
  writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));
}
