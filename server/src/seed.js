import prisma from "./config/prisma.js";

const tasks = [
  { title: "Drink a glass of water" },
  { title: "Stretch for 5 minutes" },
  { title: "Read 3 pages of a book" },
  { title: "Tidy your desk" },
  { title: "Write down one goal for today" },
];

const count = await prisma.task.count();

if (count === 0) {
  await prisma.task.createMany({ data: tasks });
  console.log("Tasks added");
} else {
  console.log("Tasks already exist");
}

await prisma.$disconnect();