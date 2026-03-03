const xlsx = require('xlsx')

function readTestCases(filePath) {
  const workbook = xlsx.readFile(filePath)
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  const data = xlsx.utils.sheet_to_json(sheet)
  return data.filter(tc => tc.Enabled === 'Y')
}

module.exports = { readTestCases }
