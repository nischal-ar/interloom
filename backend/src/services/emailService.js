import nodemailer from 'nodemailer';

// ─── Build transporter ───────────────────────────────────────────────────────
// Priority:
//   1. Gmail SMTP  – if EMAIL_USER + EMAIL_PASS are set in .env
//   2. Ethereal    – auto-created test account (emails viewable in browser)
// ─────────────────────────────────────────────────────────────────────────────

let _transporter = null;
let _etherealUser = null;

async function getTransporter() {
  if (_transporter) return _transporter;

  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    // Real Gmail SMTP (requires an App Password when 2FA is ON)
    _transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
    console.log('[Email Service] Using Gmail SMTP');
  } else {
    // Ethereal: free fake SMTP – emails appear in browser, never sent for real
    const testAccount = await nodemailer.createTestAccount();
    _etherealUser = testAccount.user;
    _transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('[Email Service] Using Ethereal (test mode). Preview emails at https://ethereal.email');
    console.log(`[Email Service] Ethereal credentials — user: ${testAccount.user} | pass: ${testAccount.pass}`);
  }

  return _transporter;
}

/**
 * Sends a 6-digit verification OTP to the given email address.
 * Always logs the preview URL when using Ethereal so you can view the email in the browser.
 * Falls back to console-only logging if both transport methods fail.
 */
export async function sendOTPEmail(email, otp) {
  const mailOptions = {
    from: `"InternLoom" <${process.env.EMAIL_USER || 'no-reply@internloom.dev'}>`,
    to: email,
    subject: 'Your InternLoom Verification OTP',
    text: `Your 6-digit OTP verification code is: ${otp}. This code expires in 10 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 5px; max-width: 500px; margin: 0 auto; line-height: 1.6;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h2 style="color: #4f46e5; margin: 0; font-size: 24px;">InternLoom Verification</h2>
        </div>
        <p>Hello,</p>
        <p>Thank you for registering with InternLoom. Please use the following 6-digit One-Time Password (OTP) to verify your email address:</p>
        <div style="text-align: center; margin: 30px 0; padding: 15px; background-color: #f3f4f6; border-radius: 8px;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1f2937;">${otp}</span>
        </div>
        <p>This code will expire in <strong>10 minutes</strong>. If you did not request this verification code, you can safely ignore this email.</p>
        <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
        <p style="font-size: 12px; color: #9ca3af; text-align: center; margin: 0;">InternLoom Talent Matching System</p>
      </div>
    `,
  };

  try {
    const transporter = await getTransporter();
    const info = await transporter.sendMail(mailOptions);

    // Ethereal gives a preview URL — print it so developer can click it
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`\n📧 ================================================`);
      console.log(`[OTP Email Preview] Open this URL in your browser to view the OTP email:`);
      console.log(`👉  ${previewUrl}`);
      console.log(`OTP Code: ${otp}`);
      console.log(`================================================\n`);
    } else {
      console.log(`[OTP Service] OTP email successfully sent to ${email} (Message ID: ${info.messageId})`);
    }
  } catch (error) {
    // Last-resort fallback: print OTP to server console
    console.error(`[OTP Service Error] Failed to send email to ${email}:`, error.message);
    console.log(`\n==================================================`);
    console.log(`[OTP Console Fallback]`);
    console.log(`Email : ${email}`);
    console.log(`OTP   : ${otp}`);
    console.log(`==================================================\n`);
  }
}
