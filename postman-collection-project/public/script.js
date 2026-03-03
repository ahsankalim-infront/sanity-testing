const form = document.getElementById("uploadForm");
const table = document.getElementById("apiTable");
const results = document.getElementById("results");

let apis = [];

form.addEventListener("submit", async e => {
  e.preventDefault();

  const formData = new FormData(form);

  const res = await fetch("/upload", {
    method: "POST",
    body: formData
  });

  const data = await res.json();
  apis = data.apis;

  table.innerHTML = "";

  apis.forEach((api, index) => {
    table.innerHTML += `
      <tr>
        <td>${api.name}</td>
        <td>${api.method}</td>
        <td class="endpoint">${api.url}</td>
        <td><button class="run-btn" onclick="runApi(${index})">▶ Run</button></td>
      </tr>
    `;
  });
});
//      // <td>${api.body || ''}</td>

async function runApi(index) {
  const resultDiv = document.createElement('div');
  resultDiv.className = 'result-item';
  resultDiv.innerHTML = `<h3>${apis[index].name} - Executing...</h3>`;
  results.appendChild(resultDiv);

  const res = await fetch("/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(apis[index])
  });

  const data = await res.json();

  if (data.error) {
    let curl = '';
    if (data.request) {
      curl = `curl -X ${data.request.method} "${data.request.url}"`;
      for (const [key, value] of Object.entries(data.request.headers)) {
        curl += ` -H "${key}: ${value}"`;
      }
      if (data.request.body) {
        curl += ` -d '${JSON.stringify(data.request.body)}'`;
      }
    }

    let respHeaders = '';
    if (data.responseHeaders) {
      for (const [key, value] of Object.entries(data.responseHeaders)) {
        respHeaders += `${key}: ${value}\n`;
      }
    }

    resultDiv.innerHTML = `
      <h3>${apis[index].name}</h3>
      ${curl ? `<div><strong>Curl:</strong><pre id="curl-${index}">${curl}</pre><button class="copy-btn" onclick="copyToClipboard('curl-${index}')">Copy Curl</button></div>` : ''}
      ${respHeaders ? `<div><strong>Response Headers:</strong><pre id="headers-${index}">${respHeaders}</pre><button class="copy-btn" onclick="copyToClipboard('headers-${index}')">Copy Headers</button></div>` : ''}
      <div class="error"><strong>Error:</strong><pre>${data.error}\n${JSON.stringify(data.details, null, 2)}</pre></div>
    `;
  } else {
    // Build curl command
    let curl = `curl -X ${data.request.method} "${data.request.url}"`;
    for (const [key, value] of Object.entries(data.request.headers)) {
      curl += ` -H "${key}: ${value}"`;
    }
    if (data.request.body) {
      curl += ` -d '${JSON.stringify(data.request.body)}'`;
    }

    // Response headers as string
    let respHeaders = '';
    for (const [key, value] of Object.entries(data.responseHeaders)) {
      respHeaders += `${key}: ${value}\n`;
    }

    resultDiv.innerHTML = `
      <h3>${apis[index].name}</h3>
      <div>
        <strong>Curl:</strong>
        <pre id="curl-${index}">${curl}</pre>
        <button class="copy-btn" onclick="copyToClipboard('curl-${index}')">Copy Curl</button>
      </div>
      <div>
        <strong>Response Headers:</strong>
        <pre id="headers-${index}">${respHeaders}</pre>
        <button class="copy-btn" onclick="copyToClipboard('headers-${index}')">Copy Headers</button>
      </div>
      <div>
        <strong>Response Body:</strong>
        <pre>${JSON.stringify(data.data, null, 2)}</pre>
      </div>
    `;
  }
}

function copyToClipboard(elementId) {
  const text = document.getElementById(elementId).textContent;
  navigator.clipboard.writeText(text).then(() => {
    alert('Copied to clipboard!');
  }).catch(err => {
    console.error('Failed to copy: ', err);
  });
}

function clearResults() {
  results.innerHTML = '';
}
