// require('dotenv').config()
// const express = require('express')
// const multer = require('multer')
// const path = require('path')
// const { runSanity } = require('./sanityRunner')

// const app = express()
// const upload = multer({ dest: 'uploads/' })

// app.post('/upload', upload.single('file'), async (req, res) => {
//   if (!req.file) return res.status(400).send('No file uploaded')

//   try {
//     const result = await runSanity(req.file.path)
//     res.json(result)
//   } catch (err) {
//     console.error(err)
//     res.status(500).send('Sanity test failed')
//   }
// })

// app.listen(process.env.PORT || 3000, () =>
//   console.log(`Sanity Portal running on port ${process.env.PORT || 3000}`)
// )
require("dotenv").config();
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const XLSX = require("xlsx");
const { runSanity } = require("./sanityRunner");
const { readJsonTestCases } = require("./jsonReader");
const { readTestCases } = require("./excelReader");

const app = express();
const upload = multer({ dest: "uploads/" });

app.use(express.static(path.join(__dirname, "../public")));

// Helper to escape HTML for JSON display
function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Export results to Excel
function exportResultsToExcel(results) {
  const data = results.Details.map((r) => ({
    TestName: r.TestCaseResults?.TestName || r.TestName,
    Status: r.TestCaseResults?.Status || r.Status,
    Endpoint: r.TestCaseResults?.Endpoint || r.Endpoint,
    Curl: r.TestCaseResults?.Curl || r.Curl || "",
    Response: r.moliResponse
      ? JSON.stringify(r.moliResponse, null, 2)
      : r.config || "",
    Headers: r.ResponseHeaders
      ? JSON.stringify(r.ResponseHeaders, null, 2)
      : "",
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sanity Results");
  const filePath = path.join(
    __dirname,
    "../uploads",
    `sanity-result-${Date.now()}.xlsx`
  );
  XLSX.writeFile(wb, filePath);
  return filePath;
}

// Upload endpoint
app.post("/upload", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).send("No file uploaded");

  try {
    const filePath = req.file.path;
    const extension = path.extname(req.file.originalname).toLowerCase();
     if (extension === ".json") {
      testCases = readJsonTestCases(filePath);
    } else if (extension === ".xlsx" || extension === ".xls") {
      testCases = readTestCases(filePath);
    } else {
      return res.status(400).json({
        message: "Unsupported file type. Upload Excel or JSON only."
      });
    }
    const results = await runSanity(testCases, extension);

    // Save JSON
    const jsonPath = path.join(
      __dirname,
      "../uploads",
      `sanity-result-${Date.now()}.json`
    );
    fs.writeFileSync(jsonPath, JSON.stringify(results, null, 2));

    // Save Excel
    const excelPath = exportResultsToExcel(results);

    // Send JSON response with links (frontend will handle rendering)
    res.json({
      message: "Sanity test completed",
      summary: results.Summary,
      details: results.Details,
      excelDownload: `/download/excel?file=${path.basename(excelPath)}`,
      jsonDownload: `/download/json?file=${path.basename(jsonPath)}`,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Sanity execution failed", error: error.message });
  }
});

// Download Excel
app.get("/download/excel", (req, res) => {
  const file = req.query.file;
  const filePath = path.join(__dirname, "../uploads", file);
  res.download(filePath, file, (err) => {
    if (err) console.error(err);
  });
});

// Download JSON
app.get("/download/json", (req, res) => {
  const file = req.query.file;
  const filePath = path.join(__dirname, "../uploads", file);
  res.download(filePath, file, (err) => {
    if (err) console.error(err);
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Sanity Portal running on port ${PORT}`));
