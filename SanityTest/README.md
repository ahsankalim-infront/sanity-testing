📘 API Sanity Test Automation – User Guide 

1. Overview 

This tool automates Environment Sanity Testing for APIs using an Excel file. 

Users can upload an Excel sheet containing API definitions, and the system will: 

Fetch token dynamically (if required) 

Execute all APIs (GET / POST / PUT / DELETE) 

Generate accurate cURL commands 

Validate expected HTTP status codes 

Produce a browser-friendly HTML report with summary and details 

No coding knowledge is required to use this tool. 

 

2. Prerequisites 

Before using the tool, ensure: 

Node.js (v16 or above) is installed 

Project dependencies are installed 

npm install 
 

Application is running: 

node server.js 
 

Tool is accessible at: 

http://localhost:3000 
 

 

3. Excel File Structure 

The Excel file defines all API test cases. 

Each row represents one API test. 

📊 Mandatory Columns 

Column Name 

Description 

TestName 

Friendly name of the API 

Method 

HTTP method (GET, POST, PUT, DELETE) 

Endpoint 

Full API URL including query params 

ExpectedStatus 

Expected HTTP status (e.g. 200, 201) 

TokenRequired 

Y or N 

TokenCurl 

Token API cURL command (single line) 

Payload 

JSON body (for POST/PUT) 

QueryParams 

JSON format query params (optional) 

 

🔐 Token Handling Logic 

If TokenRequired = Y 

Token API cURL will be executed before the API 

Access token is automatically injected 

If TokenRequired = N 

API is called directly 

 

✅ Token cURL Format (Single Line) 

Example: 

curl -s --location 'https://domain/oauth2/token' --header 'Authorization: Basic XXXXX' --header 'Content-Type: application/x-www-form-urlencoded' --data-urlencode 'grant_type=client_credentials' 
 

⚠️ Important: 

cURL must be in one line 

Must return JSON with access_token 

 

4. Running the Sanity Test 

Step 1: Upload Excel File 

Open Postman or browser 

Send POST request to: 

/upload 
 

Form-data: 

Key: file 

Value: Excel (.xlsx) file 

 

Step 2: Execution Process 

The system will: 

Read Excel rows 

Execute token API if required 

Execute main API 

Validate response status 

Generate accurate cURL for each API 

Collect results 

 

5. HTML Report Output 

After execution, an HTML report opens/downloads automatically in browser. 

📌 Report Features 

🎨 Light gradient background 

📊 Summary cards: 

Total APIs 

Passed APIs 

Failed APIs 

🌐 Domain URL extracted from endpoint 

📋 Detailed table: 

Test Name 

Status (PASS / FAIL) 

Executed cURL (wrapped text) 

Response or Error (collapsible JSON) 

🔍 Search filter for test cases 

 

6. Understanding the Results 

PASS Case 

Status matches expected HTTP code 

API response displayed 

FAIL Case 

Status mismatch or runtime error 

Error message and request configuration shown 

 

7. Supported API Types 

✔ GET (with query params) 

✔ POST 

✔ PUT 

✔ DELETE 

✔ Token-based APIs 

✔ Public APIs 

 

8. Common Errors & Solutions 

Issue 

Solution 

Token API fails 

Check TokenCurl format 

Unauthorized error 

Ensure TokenRequired = Y 

JSON parse error 

Validate Payload / QueryParams JSON 

API not hit 

Ensure Excel uploaded correctly 

 

9. Benefits 

🚀 Fast environment validation 

👩‍💼 Non-technical friendly 

📄 Excel-driven 

🔄 Reusable across environments 

🧪 Reduces manual testing effort 

 

10. Future Enhancements (Optional) 

Chrome Extension version 

Authentication profiles 

CSV export 

CI/CD integration 

Slack / Email notifications 

 

 

 

High-Level Flow Chart (Conceptual) 

 
