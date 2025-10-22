export const generateUUID = () => {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

/**
 * Normalizes a filename for comparison by removing extensions, paths, and common suffixes
 * @param {string} name - The filename to normalize
 * @returns {string} - The normalized filename
 */
export const normalizeFileName = (name) => {
  if (!name) return "";

  // Extract just the filename from path (handle both forward and backslashes)
  const justName = String(name).split("/").pop().split("\\").pop();

  // Convert to lowercase and trim
  let normalized = justName.toLowerCase().trim();

  // Remove file extension
  normalized = normalized.replace(/\.[^/.]+$/, "");

  // Remove common backend-added suffixes (timestamps, UUIDs, etc.)
  normalized = normalized.replace(/_[a-f0-9]{8,}$/i, ""); // Remove hex suffixes
  normalized = normalized.replace(/_\d{10,}$/i, ""); // Remove timestamp suffixes
  normalized = normalized.replace(/_[a-z0-9]{6,}$/i, ""); // Remove short hash suffixes

  // Remove special characters for better matching
  normalized = normalized.replace(/[^a-z0-9]/g, "");

  return normalized;
};

/**
 * Checks if two filenames match using multiple strategies (exact, prefix, fuzzy)
 * @param {string} fileName1 - First filename to compare
 * @param {string} fileName2 - Second filename to compare
 * @returns {boolean} - True if the files match, false otherwise
 */
export const filesMatch = (fileName1, fileName2) => {
  const norm1 = normalizeFileName(fileName1);
  const norm2 = normalizeFileName(fileName2);

  if (!norm1 || !norm2) return false;

  // Exact match
  if (norm1 === norm2) return true;

  // Prefix match (one is a prefix of the other)
  if (norm1.startsWith(norm2) || norm2.startsWith(norm1)) return true;

  // Fuzzy match: check if 80% of characters match
  const minLength = Math.min(norm1.length, norm2.length);
  const maxLength = Math.max(norm1.length, norm2.length);

  if (minLength === 0) return false;

  let matches = 0;
  for (let i = 0; i < minLength; i++) {
    if (norm1[i] === norm2[i]) matches++;
  }

  const similarity = matches / maxLength;
  return similarity >= 0.8;
};
