/**
 * ============================================================================
 * TDY — SCRIPT DE BORRADO AUTOMÁTICO DE VIDEOS DE CONFIRMACIÓN (GOOGLE DRIVE)
 * Cumplimiento Ley 29733 (Perú — Minimización de Datos Biométricos/Video)
 * Costo: S/ 0 (Google Apps Script nativo en tu cuenta Google Pro)
 * ============================================================================
 *
 * INSTRUCCIONES DE INSTALACIÓN (1 minuto):
 * 1. Abre https://script.google.com con tu cuenta Google Pro.
 * 2. Crea un proyecto nuevo "TDY_Purga_Videos_Ley29733" y pega este código.
 * 3. Crea en tu Google Drive la carpeta "TDY_Videos_Confirmacion" y dentro
 *    la subcarpeta "Pagados" (donde mueves o guardas videos de créditos cerrados
 *    con nombre: LOANID__YYYY-MM-DD__DNI.mp4, ej. ln-101__2026-11-15__45821904.mp4).
 * 4. En el menú lateral "Activadores" (reloj), agrega un activador diario para
 *    la función `purgarVideosPrestamosPagados`.
 */

const TDY_RETENTION_DAYS = 60; // Configurable: 30, 60 o 90 días tras cancelación total
const PAID_VIDEOS_FOLDER_NAME = "Pagados";
const ROOT_VIDEOS_FOLDER_NAME = "TDY_Videos_Confirmacion";

function purgarVideosPrestamosPagados() {
  const rootFolders = DriveApp.getFoldersByName(ROOT_VIDEOS_FOLDER_NAME);
  if (!rootFolders.hasNext()) {
    Logger.log("Crea primero la carpeta '" + ROOT_VIDEOS_FOLDER_NAME + "' en Google Drive.");
    return;
  }
  const rootFolder = rootFolders.next();
  const paidFolders = rootFolder.getFoldersByName(PAID_VIDEOS_FOLDER_NAME);
  if (!paidFolders.hasNext()) {
    Logger.log("No existe subcarpeta '" + PAID_VIDEOS_FOLDER_NAME + "'.");
    return;
  }

  const paidFolder = paidFolders.next();
  const files = paidFolder.getFiles();
  const now = new Date();
  let purgedCount = 0;

  while (files.hasNext()) {
    const file = files.next();
    const name = file.getName();

    // Extrae fecha de pago YYYY-MM-DD del nombre del archivo o usa última modificación
    const dateMatch = name.match(/(\d{4}-\d{2}-\d{2})/);
    const referenceDate = dateMatch
      ? new Date(dateMatch[1] + "T00:00:00Z")
      : file.getLastUpdated();

    const diffDays = Math.floor((now.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays >= TDY_RETENTION_DAYS) {
      file.setTrashed(true); // Mueve a papelera (Google Drive la purga en 30d o usar Drive.Files.remove)
      purgedCount++;
      Logger.log(
        "[LEY 29733 PURGA] Eliminado: " +
          name +
          " (" +
          diffDays +
          " días desde cancelación >= " +
          TDY_RETENTION_DAYS +
          "d)"
      );
    }
  }

  Logger.log("Purga diaria TDY finalizada. Videos eliminados: " + purgedCount);
}
