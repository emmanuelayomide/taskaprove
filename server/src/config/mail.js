import axios from "axios";

export default async function sendOtpEmail(to, code) {
  try {
    await axios.post(
      "https://api.brevo.com/v3/smtp/email",
      {
        sender: { name: "Task Giver", email: process.env.EMAIL_FROM },
        to: [{ email: to }],
        subject: "Your Task Giver code",
        textContent: `Your code is ${code}. It expires in 10 minutes.`,
      },
      {
        headers: { "api-key": process.env.BREVO_API_KEY },
        timeout: 10000,
      }
    );
  } catch (error) {
    console.error(
      "Brevo error:",
      error.response?.status,
      error.response?.data || error.message
    );
    throw new Error("Could not send email");
  }
}