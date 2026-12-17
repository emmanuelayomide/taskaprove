import { Router } from "express";
import { randomInt, createHmac } from "node:crypto";
import prisma from "../config/prisma.js";
import jwt from "jsonwebtoken";
import sendOtpEmail from "../config/mail.js";
import {rateLimit} from "express-rate-limit";

const router = Router();

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: { message: "Too many requests. Try again in 15 minutes." },
});


async function sendOtp(user) {
  const code = String(randomInt(100000, 1000000));
  const codeHash = createHmac("sha256", process.env.OTP_SECRET)
    .update(code)
    .digest("hex");
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.otp.upsert({
    where: { userId: user.id },
    update: { codeHash, expiresAt, attempts: 0 },
    create: { userId: user.id, codeHash, expiresAt },
  });

await sendOtpEmail(user.email, code);}

router.post("/register", otpLimiter, async (req, res) => {
  const { name, phone } = req.body ?? {};
  const email = req.body?.email?.trim().toLowerCase();

  if (!name || !email || !phone) {
    return res.status(400).json({ message: "Name, email and phone are required" });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing?.isVerified) {
    return res.status(409).json({ message: "This email is already registered" });
  }

  const user = await prisma.user.upsert({
    where: { email },
    update: { name, phone },
    create: { name, email, phone },
  });

  await sendOtp(user);
  res.status(201).json({ message: "OTP sent. Please verify your email." });
});




router.post("/login", otpLimiter, async (req, res) => {
  const email = req.body?.email?.trim().toLowerCase();

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user?.isVerified) {
    return res.status(404).json({ message: "No verified account with this email" });
  }

  await sendOtp(user);
  res.json({ message: "OTP sent" });
});

router.post("/verify-otp", async (req, res) => {
  const email = req.body?.email?.trim().toLowerCase();
  const code = String(req.body?.code ?? "");

  if (!email || !code) {
    return res.status(400).json({ message: "Email and code are required" });
  }

  const user = await prisma.user.findUnique({
    where: { email },
    include: { otp: true },
  });
  const otp = user?.otp;

  if (!otp || otp.expiresAt < new Date() || otp.attempts >= 5) {
    return res.status(400).json({ message: "Code invalid or expired. Request a new one." });
  }

  const codeHash = createHmac("sha256", process.env.OTP_SECRET)
    .update(code)
    .digest("hex");

  if (codeHash !== otp.codeHash) {
    await prisma.otp.update({
      where: { id: otp.id },
      data: { attempts: { increment: 1 } },
    });
    return res.status(400).json({ message: "Wrong code" });
  }

  await prisma.user.update({ where: { id: user.id }, data: { isVerified: true } });
  await prisma.otp.delete({ where: { id: otp.id } });

  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });

  res.json({ message: "Email verified", token });
});

export default router;