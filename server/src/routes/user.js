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
  res.json(user);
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

export default router;