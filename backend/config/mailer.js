
const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/**
 * Sends an email using Resend API.
 */
const sendEmail = async ({ to, subject, html, replyTo }) => {
  const { data, error } = await resend.emails.send({
    from: `DeverCrowd <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
    ...(replyTo && { replyTo }),
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Sends a new contact message to the website owner.
 */
const sendMail = async ({
  name,
  email,
  phoneNumber,
  message,
  title,
  knownBy,
  requestedServices,
}) => {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safePhone = escapeHtml(phoneNumber);
  const safeTitle = escapeHtml(title);
  const safeKnownBy = escapeHtml(knownBy);
  const safeServices = escapeHtml(requestedServices);
  const safeMessage = escapeHtml(message);

  return sendEmail({
    to: process.env.EMAIL_TO,
    replyTo: email,
    subject: `📨 New Contact: ${String(title || "").slice(0, 100)}`,
    html: `
      <div style="background-color: #1c252e; color: #ffffff; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; border-radius: 12px; max-width: 600px; margin: auto; box-shadow: 0 0 20px rgba(0, 214, 255, 0.1);">
        <header style="text-align: center; padding-bottom: 20px; border-bottom: 1px solid #1e2a38;">
          <h1 style="color: #00acaf; margin: 0;">New Contact Message</h1>
          <p style="color: #b0b0b0; margin: 5px 0 0;">From DeverCrowd Website</p>
        </header>

        <section style="margin-top: 25px;">
          <h2 style="color: #00acaf;">${safeTitle}</h2>

          <p><strong style="color: #00acaf;">Name:</strong> ${safeName}</p>
          <p><strong style="color: #00acaf;">Email:</strong> ${safeEmail}</p>
          <p><strong style="color: #00acaf;">Phone Number:</strong> ${safePhone}</p>
          <p><strong style="color: #00acaf;">Known By:</strong> ${safeKnownBy}</p>
          <p><strong style="color: #00acaf;">Requested Services:</strong> ${safeServices}</p>
        </section>

        <section style="margin-top: 30px;">
          <h3 style="color: #00acaf;">Message:</h3>
          <div style="background-color: #1e2a38; padding: 15px; border-radius: 8px; line-height: 1.6;">
            ${safeMessage}
          </div>
        </section>

        <footer style="margin-top: 40px; border-top: 1px solid #1e2a38; padding-top: 15px; text-align: center; font-size: 0.85em; color: #b0b0b0;">
          © ${new Date().getFullYear()} DeverCrowd. All rights reserved.
        </footer>
      </div>
    `,
  });
};

/**
 * Sends an automatic confirmation email to the contact.
 */
const sendAutoReply = async ({ name, email }) => {
  const safeName = escapeHtml(name);

  return sendEmail({
    to: email,
    subject: "Thanks for contacting DeverCrowd!",
    html: `
      <div style="font-family: sans-serif; padding: 20px; background-color: #1c252e; color: white; border-radius: 10px;">
        <h2 style="color: #00acaf;">Hi ${safeName} 👋</h2>
        <p>Thanks for reaching out to <strong>DeverCrowd</strong>. We’ve received your message and will get back to you as soon as possible.</p>
        <p style="margin-top: 20px;">Meanwhile, feel free to check out our <a href="https://devercrowd.com/services" target="_blank" style="color: #00d6ff;">services</a>.</p>
        <br/>
        <p style="color: #ccc;">Best regards,<br/>The DeverCrowd Team</p>
      </div>
    `,
  });
};

/**
 * Sends a password reset email.
 */
const sendPasswordResetEmail = async ({ name, email, resetUrl }) => {
  const safeName = escapeHtml(name || "there");
  const safeUrl = escapeHtml(resetUrl);

  return sendEmail({
    to: email,
    subject: "Reset your DeverCrowd password",
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 28px; background-color: #090d0c; color: #e7eee8; border-radius: 12px; max-width: 560px; margin: auto; border: 1px solid rgba(168,188,168,0.2);">
        <h2 style="color: #a8bca8; margin-top: 0;">Password Reset Request</h2>
        <p style="line-height: 1.6;">Hi ${safeName},</p>
        <p style="line-height: 1.6;">We received a request to reset the password for your DeverCrowd account. Click the button below to choose a new password:</p>

        <div style="margin: 24px 0; text-align: center;">
          <a href="${safeUrl}" style="display: inline-block; background-color: #a8bca8; color: #090d0c; text-decoration: none; font-weight: 700; padding: 12px 24px; border-radius: 8px;">Reset Password</a>
        </div>

        <p style="font-size: 13px; color: #a1b0a3; line-height: 1.6;">This link expires in 15 minutes and can only be used once. If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    `,
  });
};

module.exports = {
  sendMail,
  sendAutoReply,
  sendPasswordResetEmail,
};
