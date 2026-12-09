import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { MONGODB_URI } from "./config/env";
import { User } from "./models/User";
import { Project } from "./models/Project";
import { Task } from "./models/Task";

const testUsers = [
  { name: "Alice Test", email: "alice@example.com", password: "Password123" },
  { name: "Bob Test", email: "bob@example.com", password: "Password123" },
];

const daysFromNow = (days: number): Date => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setUTCHours(12, 0, 0, 0);
  return date;
};

const seed = async (): Promise<void> => {
  await mongoose.connect(MONGODB_URI);

  const users = [];
  for (const { name, email, password } of testUsers) {
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.findOneAndUpdate(
      { email },
      { name, email, password: hashedPassword },
      { upsert: true, returnDocument: "after" }
    );
    users.push(user);
  }
  const [alice, bob] = users;

  const oldProjects = await Project.find({ owner: { $in: [alice._id, bob._id] } }).select("_id");
  const oldIds = oldProjects.map((p) => p._id);
  await Task.deleteMany({ project: { $in: oldIds } });
  await Project.deleteMany({ _id: { $in: oldIds } });

  const website = await Project.create({
    name: "College website",
    description: "Redesign of the college website. Alice owns it, Bob is a member.",
    owner: alice._id,
    members: [bob._id],
  });

  const privateProject = await Project.create({
    name: "Alice private notes",
    description: "Only Alice can see this project.",
    owner: alice._id,
  });

  const mobileApp = await Project.create({
    name: "Mobile app",
    description: "Bob owns this project. Alice is not a member.",
    owner: bob._id,
  });

  await Task.insertMany([
    { title: "Design the home page", status: "done", priority: "high", project: website._id, assignedTo: alice._id, dueDate: daysFromNow(-3) },
    { title: "Write the about page", status: "in_progress", priority: "medium", project: website._id, assignedTo: bob._id, dueDate: daysFromNow(4) },
    { title: "Test on mobile", status: "todo", priority: "low", project: website._id, dueDate: daysFromNow(10) },
    { title: "Plan exam revision", status: "todo", priority: "medium", project: privateProject._id, assignedTo: alice._id },
    { title: "Create login screen", status: "in_progress", priority: "high", project: mobileApp._id, assignedTo: bob._id, dueDate: daysFromNow(2) },
  ]);

  console.log("Seed data created:");
  for (const { email, password } of testUsers) {
    console.log(`  ${email} / ${password}`);
  }
};

seed()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
