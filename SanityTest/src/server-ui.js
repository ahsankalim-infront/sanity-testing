require("dotenv").config();
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const XLSX = require("xlsx");
const { runSanity } = require("./sanityRunner");

const app = express();
const upload = multer({ dest: "uploads/" });

// Helper function to escape HTML for JSON display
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
      : r.Error || "",
    ResponseHeaders: r.ResponseHeaders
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

// Upload API
app.post("/upload", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).send("No file uploaded");

  const filePath = req.file.path;
  const format = req.query.format; // ?format=json for Postman

  try {
    const results = await runSanity(filePath);

    // Ensure uploads folder exists
    const uploadsDir = path.join(__dirname, "../uploads");
    if (!fs.existsSync(uploadsDir))
      fs.mkdirSync(uploadsDir, { recursive: true });

    // Save JSON file
    const jsonPath = path.join(uploadsDir, `sanity-result-${Date.now()}.json`);
    fs.writeFileSync(jsonPath, JSON.stringify(results, null, 2));

    // Save Excel file
    const excelPath = exportResultsToExcel(results);

    if (format === "json") {
      // Return JSON for Postman
      res.json({
        Summary: results.Summary,
        Details: results.Details,
        downloadLinks: {
          excel: `/download/excel?file=${path.basename(excelPath)}`,
          json: `/download/json?file=${path.basename(jsonPath)}`,
        },
      });
      return;
    }

    // Generate HTML
    let html = `
<html>
<head>
<title>Sanity Test Report</title>
<style>
body { font-family: Arial, sans-serif; background: linear-gradient(135deg,#f5f7fa,#c3cfe2); color: #333; margin: 20px; }
h1, h2 { text-align:center; }
.summary { display:flex; justify-content:center; gap:20px; margin-bottom:20px; }
.card { padding:20px; border-radius:10px; width:150px; text-align:center; box-shadow:0 4px 8px rgba(0,0,0,0.2);}
.pass { background-color:#d4edda; color:#155724;}
.fail { background-color:#f8d7da; color:#721c24;}
.total { background-color:#f4f403; color:#000;}
table { border-collapse: collapse; width:100%; background:#fff; border-radius:10px; overflow:hidden; box-shadow:0 2px 6px rgba(0,0,0,0.1); }
th, td { border:1px solid #ccc; padding:10px; word-break:break-word; white-space: pre-wrap; }
td.curl-cell, td.headers-cell { font-family: monospace; max-width: 300px; }
th { background-color:#007bff; color:#fff; position:sticky; top:0; }
tr:nth-child(even){background-color:#f9f9f9;}
tr:hover{background-color:#e0e0e0;}
.json { white-space: pre-wrap; font-family: monospace; max-height:100px; max-width:500px; overflow-y:auto; background:#f4f4f4; padding:8px; border-radius:4px; color:#333; }
.toggle { cursor:pointer; color:#007bff; text-decoration:underline; }
input#searchInput { padding:8px; width:300px; border-radius:5px; border:1px solid #ccc; margin-bottom:10px; }
</style>
<script>
function toggleJson(id){const el=document.getElementById(id); el.style.display=el.style.display==='none'?'block':'none';}
function filterTable(){const input=document.getElementById("searchInput").value.toUpperCase(); const table=document.getElementById("resultsTable"); const tr=table.getElementsByTagName("tr"); for(let i=1;i<tr.length;i++){ const td=tr[i].getElementsByTagName("td")[0]; tr[i].style.display=td.innerText.toUpperCase().includes(input)?'':'none';}}
</script>
</head>
<body>
<h1>Sanity Test Report</h1>

<div class="summary">
<div class="card pass"><h2>${results.Summary.noOfPASS}</h2><p>Passed</p></div>
<div class="card fail"><h2>${results.Summary.noOfFAIL}</h2><p>Failed</p></div>
<div class="card total"><h2>${
      results.Summary.totalAPIs
    }</h2><p>Total APIs</p></div>
</div>

<div style="text-align:center;">
<input type="text" id="searchInput" onkeyup="filterTable()" placeholder="Search API / Test Name..."/>
</div>

<div style="text-align:center; margin:10px 0;">
<a href="http://localhost:3000/download/excel?file=${path.basename(
      excelPath
    )}" target="_blank">Download Excel Result</a> |
<a href="http://localhost:3000/download/json?file=${path.basename(
      jsonPath
    )}" target="_blank">Download JSON Result</a>
</div>

<table id="resultsTable">
<tr>
<th>API / Test Name</th>
<th>Curl</th>
<th>Status</th>
<th>Response / Error</th>
<th>Response Headers</th>
</tr>`;

    results.Details.forEach((r, index) => {
      const statusText = r.TestCaseResults?.Status || r.Status;
      const statusClass = statusText === "PASS" ? "pass" : "fail";
      const responseContent = escapeHtml(
        statusText === "PASS"
          ? JSON.stringify(r.moliResponse, null, 2)
          : JSON.stringify(r, null, 2)
      );
      const headersContent = escapeHtml(
        r.ResponseHeaders ? JSON.stringify(r.ResponseHeaders, null, 2) : ""
      );
      html += `<tr>
<td>${r.TestCaseResults?.TestName || r.TestName}</td>
<td class="curl-cell">${r.TestCaseResults?.Curl || r.Curl || ""}</td>
<td class="${statusClass}">${statusText}</td>
<td><span class="toggle" onclick="toggleJson('json${index}')">Show/Hide</span>
<div class="json" id="json${index}" style="display:none;">${responseContent}</div></td>
<td class="headers-cell"><span class="toggle" onclick="toggleJson('header${index}')">Show/Hide</span>
<div class="json" id="header${index}" style="display:none;">${headersContent}</div></td>
</tr>`;
    });

    html += `</table></body></html>`;

    const reportPath = path.join(
      uploadsDir,
      `sanity-report-${Date.now()}.html`
    );
    fs.writeFileSync(reportPath, html);

    // res.sendFile(reportPath);
    const htmlContent = fs.readFileSync(reportPath, "utf-8");
    res.setHeader("Content-Type", "text/html");
    res.send(htmlContent);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "Sanity execution failed", error: error.message });
  }
});

// Excel download
app.get("/download/excel", (req, res) => {
  const file = req.query.file;
  const filePath = path.join(__dirname, "../uploads", file);
  res.download(filePath, file, (err) => {
    if (err) console.error(err);
  });
});

// JSON download
app.get("/download/json", (req, res) => {
  const file = req.query.file;
  const filePath = path.join(__dirname, "../uploads", file);
  res.download(filePath, file, (err) => {
    if (err) console.error(err);
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Sanity Portal running on port ${PORT}`));
