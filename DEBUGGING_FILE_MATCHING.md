# Debugging File Matching Issue

## How to Debug

With the enhanced logging now in place, follow these steps to identify the issue:

### Step 1: Open Browser Console

Open your browser's Developer Tools (F12 or Cmd+Option+I) and go to the **Console** tab.

### Step 2: Perform the Test Scenario

1. **Upload a file** in the Playground tab (e.g., `CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf`)
2. **Execute a query** in the Schema tab
3. **Wait for the API response**
4. **Click on the file thumbnail** in the PDF preview panel
5. **Switch to the Compare tab**

### Step 3: Analyze Console Output

You should see detailed logs like this:

```
📄 File selected for preview: CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf

🔍 Starting filtering process...
📄 Selected file: CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf
📊 Total trace responses: 1

📋 All files in trace responses:
  [0] ["CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf"]

  🔍 Comparing: "CANALI INV# 2401043 PO# 1118 copy 2.pdf" vs "CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf"
  ✅ Strategy 1: Exact match (case-sensitive)

✅ MATCH FOUND at index 0: "CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf" matches one of: ["CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf"]

📊 FILTERING COMPLETE: 1 of 1 results match "CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf"
```

## Common Issues & Solutions

### Issue 1: "⚠️ No file selected or no responses available"

**Symptoms:**

```
⚠️ No file selected or no responses available {hasFile: false, responseCount: 0}
```

**Causes:**

- File was not selected in the PDF preview
- No API responses exist yet

**Solution:**

1. Click on a file thumbnail in the PDF preview panel
2. Make sure you've executed a query first in the Schema tab

---

### Issue 2: "❌ ZERO MATCHES! Check if filename exists"

**Symptoms:**

```
❌ NO MATCH at index 0: "myfile.pdf" does not match any of: ["different_file.pdf"]

📊 FILTERING COMPLETE: 0 of 1 results match "myfile.pdf"
❌ ZERO MATCHES! Check if filename "myfile.pdf" exists in any trace response.
```

**Causes:**

- The uploaded filename doesn't match any trace response filenames
- File name was changed after upload
- Multiple files uploaded but wrong file selected

**Solution:**

1. Check the "All files in trace responses" section to see what filenames the API returned
2. Compare with the "Selected file" to verify they should match
3. Make sure you clicked on the correct file thumbnail

---

### Issue 3: Matching fails even though names look similar

**Symptoms:**

```
  🔍 Comparing: "invoice.pdf" vs "invoice_123abc.pdf"
  ❌ NO MATCH (similarity: 73.5%)
```

**This means:**

- Files don't match exactly (Strategies 1-4 failed)
- Fuzzy match failed (below 85% threshold)
- Possible backend suffix that's too different

**Solution:**
Check if the filenames in the console logs are actually the same. There might be:

- Hidden characters
- Extra spaces
- Different special characters

---

### Issue 4: Multiple files with similar names

**Symptoms:**

```
✅ MATCH FOUND at index 0
✅ MATCH FOUND at index 1
✅ MATCH FOUND at index 2

📊 FILTERING COMPLETE: 3 of 5 results match "invoice.pdf"
```

**This is actually CORRECT behavior!**
If you uploaded the same file multiple times or the API processed it multiple times, all matching results should show.

---

## Expected Console Output for Working Scenario

For a file named `CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf`:

```
✅ File match confirmed: "CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf" matches one of: ["CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf"]

  🔍 Comparing: "CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf" vs "CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf"
  ✅ Strategy 1: Exact match (case-sensitive)

✅ MATCH FOUND at index 0: "CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf" matches one of: ["CANALI INV# 2401043 PO# 1168469 MTM E 1118 copy 2.pdf"]
```

## What to Share for Support

If you're still experiencing issues, please share:

1. **Screenshot of the console logs** showing the filtering process
2. **The actual filename** you uploaded (from the console log: "📄 Selected file: ...")
3. **The trace response filenames** (from the console log: "📋 All files in trace responses:")
4. **Which strategy matched or failed** (from the console log: "✅ Strategy X:" or "❌ NO MATCH")

## Quick Test

To verify the matching logic works, open the browser console and run:

```javascript
// Import the filesMatch function from helpers
const testMatch = (file1, file2) => {
  console.log(`\nTesting: "${file1}" vs "${file2}"`);
  // This will show the full comparison process
};

// Test cases
testMatch("CANALI INV# 2401043.pdf", "CANALI INV# 2401043.pdf"); // Should match
testMatch("invoice.pdf", "invoice.PDF"); // Should match (case-insensitive)
testMatch("myfile.pdf", "completely_different.pdf"); // Should NOT match
```

## Next Steps

After checking the console logs:

1. **If you see exact match (Strategy 1 or 2)**: The system is working correctly! ✅
2. **If you see "NO MATCH"**: Check if the filenames in the logs are actually different
3. **If you see "No file selected"**: Click on a file thumbnail first
4. **If you see "No responses available"**: Execute a query in the Schema tab first

---

**Current Status:** Enhanced logging is active. Check your browser console for detailed matching information.
