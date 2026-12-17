import { Router } from "express";
import prisma from "../config/prisma.js";
import requireAuth from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/me", async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: { name: true, email: true, phone: true },
  });

  res.json({ ...user, isAdmin: user.email === process.env.ADMIN_EMAIL });
});



router.get("/task", async (req, res) => {
  let user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: { task: true },
  });

  const hour = (date) => Math.floor(date.getTime() / 3600000);
  const isOld = !user.taskAssignedAt || hour(user.taskAssignedAt) !== hour(new Date());

  if (isOld) {
    const tasks = await prisma.task.findMany();
    const task = tasks[Math.floor(Math.random() * tasks.length)];

    user = await prisma.user.update({
      where: { id: user.id },
      data: { taskId: task.id, taskAssignedAt: new Date() },
      include: { task: true },
    });
  }

  res.json({ task: user.task.title });
});


router.post("/tasks", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });

  if (user?.email !== process.env.ADMIN_EMAIL) {
    return res.status(403).json({ message: "Only the admin can add tasks" });
  }

  const title = req.body?.title?.trim();

  if (!title) {
    return res.status(400).json({ message: "Task title is required" });
  }

  const task = await prisma.task.create({ data: { title } });
  res.status(201).json({ message: "Task added", task });
});

export default router;