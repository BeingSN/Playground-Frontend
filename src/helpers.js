export const generateUUID = () => {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

/**
 * Extracts just the filename from a full path
 * @param {string} name - The filename or path
 * @returns {string} - Just the filename without path
 */
const extractFilename = (name) => {
  if (!name) return "";
  return String(name).split("/").pop().split("\\").pop();
};

/**
 * Removes file extension from a filename
 * @param {string} name - The filename
 * @returns {string} - Filename without extension
 */
const removeExtension = (name) => {
  if (!name) return "";
  return name.replace(/\.[^/.]+$/, "");
};

/**
 * Normalizes a filename for fuzzy comparison by removing special chars and backend suffixes
 * @param {string} name - The filename to normalize
 * @returns {string} - The normalized filename
 */
const normalizeForFuzzyMatch = (name) => {
  if (!name) return "";

  let normalized = name.toLowerCase().trim();

  // Remove common backend-added suffixes (timestamps, UUIDs, etc.)
  normalized = normalized.replace(/_[a-f0-9]{8,}$/i, ""); // Remove hex suffixes
  normalized = normalized.replace(/_\d{10,}$/i, ""); // Remove timestamp suffixes
  normalized = normalized.replace(/_[a-z0-9]{6,}$/i, ""); // Remove short hash suffixes

  // Remove special characters and extra spaces
  normalized = normalized.replace(/[^a-z0-9]/g, "");

  return normalized;
};

/**
 * Checks if two filenames match using multiple strategies with priority order
 * @param {string} fileName1 - First filename to compare (from frontend)
 * @param {string} fileName2 - Second filename to compare (from API response)
 * @returns {boolean} - True if the files match, false otherwise
 */
export const filesMatch = (fileName1, fileName2) => {
  if (!fileName1 || !fileName2) {
    console.log(`   ⚠️ Null/empty input: "${fileName1}" vs "${fileName2}"`);
    return false;
  }

  // Extract just filenames (remove paths)
  const file1 = extractFilename(fileName1);
  const file2 = extractFilename(fileName2);

  console.log(`   🔍 Comparing: "${file1}" vs "${file2}"`);

  // Strategy 1: EXACT match (case-sensitive) - HIGHEST PRIORITY
  if (file1 === file2) {
    console.log(`   ✅ Strategy 1: EXACT match (case-sensitive)`);
    return true;
  }

  // Strategy 2: Exact match (case-insensitive)
  if (file1.toLowerCase() === file2.toLowerCase()) {
    console.log(`   ✅ Strategy 2: Exact match (case-insensitive)`);
    return true;
  }

  // Strategy 3: Match without extension (case-insensitive) - EXACT only
  const file1NoExt = removeExtension(file1).toLowerCase();
  const file2NoExt = removeExtension(file2).toLowerCase();

  if (file1NoExt === file2NoExt) {
    console.log(`   ✅ Strategy 3: Exact match without extension`);
    return true;
  }

  // STOP HERE for most cases - No fuzzy matching for files with numbers/versions
  // Only continue if filenames are sufficiently different to warrant backend suffix matching

  // Check if files have version numbers or "copy X" patterns - if so, require exact match
  const hasVersionPattern = /(?:copy|version|v)[\s_-]?\d+/i;
  if (
    hasVersionPattern.test(file1NoExt) ||
    hasVersionPattern.test(file2NoExt)
  ) {
    console.log(`   ❌ Version/copy numbers detected - REQUIRES EXACT MATCH`);
    console.log(`   ❌ "${file1NoExt}" ≠ "${file2NoExt}"`);
    return false;
  }

  // Only use fuzzy matching for backend-added suffixes (long hex/timestamps)
  // NOT for user-generated variations like "copy 2" vs "copy 3"

  const norm1 = normalizeForFuzzyMatch(file1NoExt);
  const norm2 = normalizeForFuzzyMatch(file2NoExt);

  if (!norm1 || !norm2) {
    console.log(`   ❌ Cannot normalize`);
    return false;
  }

  // Check if normalization significantly changed the strings
  // If it did, that means there were backend suffixes removed
  const norm1Changed = norm1.length < file1NoExt.length * 0.8;
  const norm2Changed = norm2.length < file2NoExt.length * 0.8;

  if (!norm1Changed && !norm2Changed) {
    // No significant backend suffixes detected, require exact match
    console.log(`   ❌ No backend suffixes detected - REQUIRES EXACT MATCH`);
    console.log(`   ❌ "${file1NoExt}" ≠ "${file2NoExt}"`);
    return false;
  }

  // Only now try fuzzy matching (for backend-added suffixes only)
  if (norm1 === norm2) {
    console.log(
      `   ✅ Strategy 4: Backend suffix match (normalized: "${norm1}")`
    );
    return true;
  }

  console.log(`   ❌ NO MATCH: "${file1}" ≠ "${file2}"`);
  return false;
};

/**
 * Strict exact filename matching - only returns true if filenames match exactly
 * @param {string} fileName1 - First filename to compare (from trace ID response)
 * @param {string} fileName2 - Second filename to compare (from selected file)
 * @returns {boolean} - True only if the filenames match exactly (case-sensitive)
 */
export const strictFileMatch = (fileName1, fileName2) => {
  if (!fileName1 || !fileName2) {
    console.log(
      `   ⚠️ [STRICT] Null/empty input: "${fileName1}" vs "${fileName2}"`
    );
    return false;
  }

  // Extract just filenames (remove paths if any)
  const file1 = extractFilename(fileName1).trim();
  const file2 = extractFilename(fileName2).trim();

  // Strict exact match (case-sensitive)
  const matches = file1 === file2;

  if (matches) {
    console.log(`   ✅ [STRICT] EXACT MATCH: "${file1}" === "${file2}"`);
  } else {
    console.log(`   ❌ [STRICT] NO MATCH: "${file1}" !== "${file2}"`);
  }

  return matches;
};
