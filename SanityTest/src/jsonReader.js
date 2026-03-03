const fs = require("fs");

function readJsonTestCases(filePath) {
  const raw = fs.readFileSync(filePath, "utf-8");
  const data = JSON.parse(raw);

  if (!Array.isArray(data)) {
    throw new Error("JSON file must contain an array of test cases");
  }

  return data;
}

module.exports = { readJsonTestCases };
