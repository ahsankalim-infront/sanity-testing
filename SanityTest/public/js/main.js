const form = document.getElementById("uploadForm");
const tbody = document.querySelector("#resultsTable tbody");
const searchInput = document.getElementById("searchInput");
const loader = document.getElementById("loaderOverlay");

let chart;

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Show loader
  loader.style.display = "flex";

  const formData = new FormData(form);
  const res = await fetch("/upload", { method: "POST", body: formData });
  const data = await res.json();

  // Summary
  passCount.innerText = data.summary.noOfPASS;
  failCount.innerText = data.summary.noOfFAIL;
  totalCount.innerText = data.summary.totalAPIs;

  // Chart
  if (chart) chart.destroy();
  chart = new Chart(resultChart, {
    type: "doughnut",
    data: {
      labels: ["PASS", "FAIL"],
      datasets: [
        {
          data: [data.summary.noOfPASS, data.summary.noOfFAIL],
          backgroundColor: ["#28a745", "#dc3545"],
        },
      ],
    },
  });

  // Download links (reuse backend)
  downloadExcel.href = `${data.excelDownload}`;
  downloadJson.href = `${data.jsonDownload}`;

  // Table
  tbody.innerHTML = "";
  data.details.forEach((r, index) => {
    const Endpoint = r.TestCaseResults?.Endpoint || r.Endpoint
       const domain = Endpoint
      ? new URL(Endpoint).origin
      : "";
    tbody.innerHTML += `
      <tr>
        <td>${r.TestCaseResults?.TestName || r.TestName}</td>
        <td>${domain}</td>
        <td class="curl-cell">${r?.TestCaseResults?.Curl || r?.Curl || ""}</td>
        <td> <span class="${r?.TestCaseResults?.Status || r?.TestCaseResults === 'PASS' ? 'badge badge-pill badge-success bg-success' : 'badge badge-pill badge-danger bg-danger'}">${r?.TestCaseResults?.Status || r?.Status || ""}</span></td>
        <td class="response-cell">${JSON.stringify(
          r.moliResponse || r.config,
          null,
          2
        )}</td>        <td>
        
            ${JSON.stringify(r.ResponseHeaders || {}, null, 2)}
        </td>
      </tr>`;
  });

  // Hide loader after response
  loader.style.display = "none";
});

// Search filter
searchInput.addEventListener("keyup", () => {
  const value = searchInput.value.toUpperCase();
  document.querySelectorAll("#resultsTable tbody tr").forEach((row) => {
    row.style.display = row.innerText.toUpperCase().includes(value)
      ? ""
      : "none";
  });
});
