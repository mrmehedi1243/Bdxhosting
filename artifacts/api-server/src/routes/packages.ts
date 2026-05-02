import { Router } from "express";

const router = Router();

const PACKAGES = [
  {
    id: 1,
    name: "Free",
    price: "0",
    storage: "512 MB",
    bandwidth: "5 GB",
    ram: "256 MB",
    features: ["1 server", "Python/HTML support", "ZIP upload", "Community support"],
  },
  {
    id: 2,
    name: "Pro",
    price: "5",
    storage: "5 GB",
    bandwidth: "50 GB",
    ram: "512 MB",
    features: ["5 servers", "Python/HTML support", "ZIP upload", "Custom domain", "Priority support via Telegram @proxaura"],
  },
  {
    id: 3,
    name: "Business",
    price: "15",
    storage: "20 GB",
    bandwidth: "Unlimited",
    ram: "2 GB",
    features: ["Unlimited servers", "Python/HTML support", "ZIP upload", "Custom domain", "Dedicated support via Telegram @proxaura", "SLA guarantee"],
  },
];

router.get("/", (_req, res) => {
  res.json(PACKAGES);
});

export default router;
