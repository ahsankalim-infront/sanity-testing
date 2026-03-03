const axios = require('axios')

function createClient(token) {
  return axios.create({
    // baseURL: process.env.BASE_URL,   * --- Since the URL is full, we don’t need baseURL ---*
    timeout: 10000,
    headers: {
      Authorization: token || process.env.DEFAULT_AUTH_TOKEN,
      'Content-Type': 'application/json'
    }
  })
}

module.exports = { createClient }
