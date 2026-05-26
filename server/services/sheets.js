import axios from "axios";

export function isSheetsConfigured() {
  return Boolean(process.env.SHEETS_WEBHOOK_URL);
}

export async function logToSheets(data) {
  if (!isSheetsConfigured()) {
    console.warn("[Sheets] SHEETS_WEBHOOK_URL non configure, journalisation ignoree");
    return false;
  }

  await axios.post(process.env.SHEETS_WEBHOOK_URL, data, {
    timeout: 10000,
  });

  console.log("[Sheets] Ligne ajoutee dans Google Sheets");
  return true;
}
