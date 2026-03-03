const express = require("express");
const multer = require("multer");
const axios = require("axios");
const fs = require("fs");

const app = express();
const upload = multer({ dest: "uploads/" });

app.use(express.json());
app.use(express.static("public"));

let environment = {};
let apis = [];

/* -------------------- helpers -------------------- */

function resolveVars(text) {
  if (!text) return text;
  return text.replace(/{{(.*?)}}/g, (_, key) => environment[key] || "");
}

function extractApis(items) {
  items.forEach(item => {
    if (item.request) {
      apis.push({
        name: item.name,
        method: item.request.method,
        url: item.request.url?.raw || "",
        headers: item.request.header || [],
        body: item.request.body?.raw || null
      });
    }
    if (item.item) extractApis(item.item);
  });
}


async function getAccessToken() {
  console.log("Getting access token...");
  const tokenApi = {
    method: "POST",
    url: "https://moli-staging.auth.ap-southeast-1.amazoncognito.com/token",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    data: new URLSearchParams({
      client_id: '18v758to6nt44mkq53fcinur4o',
      client_secret: 'dbvnstfjmdhubv9n2ujpsctcj5rif37i26m067j3bq6omcdie3h',
      grant_type: 'client_credentials'
    }).toString()
  };
  console.log("Token API Request:", tokenApi);
  const response = await axios(tokenApi);
   console.log("Token API Response:", response.data);
  return response.data.access_token;
}

/* -------------------- routes -------------------- */

// Upload Postman + Env
app.post(
  "/upload",
  upload.fields([{ name: "collection" }, { name: "environment" }]),
  (req, res) => {
    apis = [];

    const collection = JSON.parse(
      fs.readFileSync(req.files.collection[0].path)
    );

    const envFile = JSON.parse(
      fs.readFileSync(req.files.environment[0].path)
    );

    envFile.values.forEach(v => {
      if (v.enabled) environment[v.key] = v.value;
    });
    console.log("Loaded environment variables:", environment);
    extractApis(collection.item);

    res.json({ success: true, apis });
  }
);


function resolveVariables(text, env = environment) {
  console.log("Resolving for text:", text);
    console.log("Resolving variables for env:", env);
  return text.replace(/{{(.*?)}}/g, (_, key) => {
    if (!env[key]) {
      throw new Error(`Environment variable not found: ${key}`);
    }
    return env[key];
  });
}



// Execute API
app.post("/execute", async (req, res) => {
  const api = req.body;
  console.log("Executing API:", api);

  // Prepare request details
  const token = await getAccessToken();
  console.log("Obtained Token:", token);

  const finalUrl = resolveVariables(api.url);
  console.log("finalUrl:", finalUrl);

  const headers = {
    Authorization: `Bearer ${token}`
  };
  api.headers.forEach(h => {
    headers[h.key] = resolveVariables(h.value);
  });

  const request = {
    method: api.method,
    url: finalUrl,
    headers: headers,
    body: api.body ? resolveVariables(api.body) : null
  };

  try {
    // 4️⃣ Call main API
    const response = await axios({
      method: api.method,
      url: finalUrl,
      headers,
      data: api.body ? resolveVariables(api.body) : null
    });

    res.json({
      resolvedUrl: finalUrl,
      status: response.status,
      data: response.data,
      responseHeaders: response.headers,
      request: request
    });

  } catch (err) {
    res.status(400).json({
      error: err.message,
      details: err.response?.data,
      responseHeaders: err.response?.headers,
      request: request
    });
  }
});

app.listen(3000, () =>
  console.log("🚀 Server running on http://localhost:3000")
);
