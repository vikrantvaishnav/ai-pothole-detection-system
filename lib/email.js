import nodemailer from "nodemailer";

// 🔧 reusable transporter
function createTransporter() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

// ✅ Complaint Confirmation Email
export async function sendComplaintConfirmation(toEmail, complaintId, severity) {
  const transporter = createTransporter();

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: toEmail,
    subject: `✅ Complaint ${complaintId} Filed Successfully`,
    html: `
      <div style="font-family: sans-serif; max-width: 500px; margin: auto;">
        <h2 style="color: #e85d04;">🕳️ PotholeWatch</h2>
        <p>Your complaint has been successfully filed!</p>
        <table style="width:100%; border-collapse: collapse;">
          <tr><td><b>Complaint ID</b></td><td>${complaintId}</td></tr>
          <tr><td><b>Severity</b></td><td>${severity}</td></tr>
          <tr><td><b>Status</b></td><td>Submitted</td></tr>
        </table>
        <p>We will notify you once fixed. Thank you!</p>
      </div>
    `,
  });
}

// ✅ Fixed Notification Email
export async function sendFixedNotification(toEmail, complaintId) {
  const transporter = createTransporter();

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: toEmail,
    subject: `🎉 Pothole Fixed — Complaint ${complaintId}`,
    html: `
      <div style="font-family: sans-serif; max-width: 500px; margin: auto;">
        <h2 style="color: #2d6a4f;">🎉 PotholeWatch</h2>
        <p>Good news! The pothole has been fixed.</p>
        <table style="width:100%; border-collapse: collapse;">
          <tr><td><b>Complaint ID</b></td><td>${complaintId}</td></tr>
          <tr><td><b>Status</b></td><td>✅ Fixed</td></tr>
        </table>
      </div>
    `,
  });
}