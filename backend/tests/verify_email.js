import 'dotenv/config';
import { sendOTPEmail } from '../src/services/emailService.js';

async function test() {
  console.log('Testing OTP email sending using credentials in .env:');
  console.log(`EMAIL_USER: ${process.env.EMAIL_USER}`);
  console.log(`EMAIL_PASS: ${process.env.EMAIL_PASS ? '********' : 'Not set'}`);
  
  try {
    await sendOTPEmail('nischalnischal448@gmail.com', '123456');
    console.log('Test completed. Check console output above for any errors.');
  } catch (error) {
    console.error('Test execution failed:', error);
  }
}

test();
