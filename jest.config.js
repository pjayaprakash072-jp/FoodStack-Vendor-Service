module.exports = {
  testEnvironment: "node",
  testMatch: [
    "**/__tests__/**/*.test.js"
  ],
  clearMocks:true,
  collectCoverageFrom:[
    "src/controllers/**/*.js"
  ]
}