const { readTestCases } = require("./excelReader");
const { createClient } = require("./httpClient");
const { exec } = require("child_process");

function runCurl(curlCommand) {
  return new Promise((resolve, reject) => {
    exec(curlCommand, (error, stdout, stderr) => {
      if (error) return reject(error);
      if (stderr) return reject(stderr);
      try {
        const data = JSON.parse(stdout);
        resolve(data);
      } catch (err) {
        reject(err);
      }
    });
  });
}

async function runSanity(testCases, extension = "") {
  // const testCases = readTestCases(filePath);
  const results = [];
  let passCount = 0;
  let failCount = 0;
  let curlCommand = null;
  let token = null;

  for (const tc of testCases) {
    try {
      // 1️⃣ Call Token API if required
      if (tc.TokenRequired === "Y" && tc.TokenCurl) {
        const tokenData = await runCurl(tc.TokenCurl);
        // Adjust this according to your token API response
        token = tokenData.access_token;
      }

      // 2️⃣ Create client with token
      const client = createClient(token);

      // 3️⃣ Call main API
      const isJson = extension === ".json";

      const query = parseValue(tc.QueryParams, isJson);
      const payload = parseValue(tc.Payload, isJson);
      const headers = parseValue(tc.Headers, isJson);

      console.log(`Running test Payload: ${tc.Payload}`);
      const response = await client({
        method: tc.Method,
        url: tc.Endpoint, // full URL from Excel
        data: payload,
        params: query,
        headers: headers
      });

      // 4️⃣ Validate response
      if (response.status !== tc.ExpectedStatus) {
        throw new Error(
          `Expected ${tc.ExpectedStatus}, got ${response.status}`
        );
      }
      curlCommand = buildCurl(tc, token, extension);

      // ✅ Passed
      passCount++;
      results.push({
        TestCaseResults: {
          TestName: tc.TestName,
          Status: "PASS",
          Endpoint: tc.Endpoint,
          Curl: curlCommand,
        },
        ResponseHeaders: response?.headers || {},
        moliResponse: { ...response.data },
      });
    } catch (err) {
      // ❌ Failed
      console.log("Error in test case:", err);
      failCount++;
      curlCommand = buildCurl(tc, token, extension);
      results.push({
        TestName: tc.TestName,
        Endpoint: tc.Endpoint,
        Status: "FAIL",
        Error: err?.message,
        code: err?.code,
        Curl: curlCommand,
        MoliStatus: err?.status,
        config: {
          headers: err?.config?.headers,
          url: err?.config?.url,
          method: err?.config?.method,
          data: err?.config?.data,
          params: err?.config?.params,
          data: err?.data,
        },
        ResponseHeaders: err?.response?.headers || {},
      });
    }
  }

  // Final result object with summary at top
  return {
    Summary: {
      noOfPASS: passCount,
      noOfFAIL: failCount,
      totalAPIs: testCases.length,
    },
    Details: results,
  };
}

function buildCurl(tc, token, extension = ".json") {
  const method = tc.Method.toUpperCase();
  const isJson = extension === ".json";

  let url = tc.Endpoint;

  /* 1️⃣ Parse query params safely */
  let query;
  try {
    query = isJson
      ? tc.QueryParams
      : tc.QueryParams
        ? JSON.parse(tc.QueryParams)
        : undefined;

    if (query && Object.keys(query).length) {
      const queryString = new URLSearchParams(query).toString();
      url += url.includes("?") ? `&${queryString}` : `?${queryString}`;
    }
  } catch {
    // ignore invalid query params
  }

  let curl = `curl -X ${method} "${url}"`;

  /* 2️⃣ Authorization header */
  if (tc.TokenRequired === "Y" && token) {
    curl += ` \\\n  -H "Authorization: Bearer ${token}"`;
  }

  /* 3️⃣ Headers */
  let headers;
  try {
    headers = isJson
      ? tc.Headers
      : tc.Headers
        ? JSON.parse(tc.Headers)
        : undefined;

    if (headers && Object.keys(headers).length) {
      for (const [key, value] of Object.entries(headers)) {
        curl += ` \\\n  -H "${key}: ${value}"`;
      }
    }
  } catch {
    // ignore invalid headers
  }

  /* 4️⃣ Payload (only if meaningful & not GET) */
  if (method !== "GET") {
    let payload;
    try {
      payload = isJson
        ? tc.Payload
        : tc.Payload
          ? JSON.parse(tc.Payload)
          : undefined;

      if (payload && Object.keys(payload).length) {
        curl += ` \\\n  -d '${JSON.stringify(payload)}'`;
      }
    } catch {
      // ignore invalid payload
    }
  }

  /* 5️⃣ Silent mode */
  curl += ` -s`;

  return curl;
}


const parseValue = (value, isJson) => {
  if (!value) return undefined;

  if (isJson) {
    return Object.keys(value).length ? value : undefined;
  }

  const parsed = JSON.parse(value);
  return Object.keys(parsed).length ? parsed : undefined;
};


module.exports = { runSanity };
