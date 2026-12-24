module.exports = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
  // Try top-level for this version if experimental didn't work
  allowedDevOrigins: ['http://10.2.2.50:3000', 'http://localhost:3000'],
  // Enable standalone output for Docker
  output: 'standalone',
}
