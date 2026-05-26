import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

function isMailerConfigured() {
  return Boolean(
    process.env.GMAIL_USER &&
    process.env.GMAIL_APP_PASSWORD
  );
}

function createTransporter() {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
}

async function sendEmail({ to, subject, html }) {
  if (!isMailerConfigured()) {
    throw new Error("Configuration email manquante");
  }

  const transporter = createTransporter();
  const info = await transporter.sendMail({
    from: `"Fake News Detector" <${process.env.GMAIL_USER}>`,
    to,
    subject,
    html,
  });

  console.log("[Mailer] Email envoye:", info.messageId);
  return info;
}

export default {
  sendEmail,
  isMailerConfigured,
};
