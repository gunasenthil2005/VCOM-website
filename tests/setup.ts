// Deterministic, non-secret values for the test environment only.
(process.env as Record<string, string>).NODE_ENV = "test";
process.env.APP_URL ??= "http://localhost:3000";
process.env.MONGODB_URI ??= "mongodb://127.0.0.1:27017";
process.env.MONGODB_DB_NAME ??= "vcom_test";
process.env.AUTH_SECRET ??= "test-auth-secret-test-auth-secret-0001";
process.env.OTP_HMAC_SECRET ??= "test-otp-secret-test-otp-secret-00002";
process.env.NEXT_PUBLIC_CAPTCHA_SITE_KEY ??= "1x00000000000000000000AA";
process.env.CAPTCHA_SECRET_KEY ??= "1x0000000000000000000000000000000AA";
