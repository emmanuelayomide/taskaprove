import jwt from "jsonwebtoken";

export default function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    res.status(401).json({ message: "Please log in" });
  }
}