// import "express-async-errors";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { requireAuth } from "./middleware/auth";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { authRoutes } from "./modules/auth/auth.routes";
import { customerRoutes } from "./modules/customers/customer.routes";
import { supplierRoutes } from "./modules/suppliers/supplier.routes";
import { projectRoutes } from "./modules/projects/project.routes";
import { attachmentRoutes, mouRoutes } from "./modules/mou/mou.routes";
import { quotationRoutes } from "./modules/quotations/quotation.routes";
import {
  fakturRoutes,
  invoiceRoutes,
  paymentRoutes,
} from "./modules/invoices/invoice.routes";
import { requireRole } from "./middleware/auth"; // gabungkan dengan import requireAuth yang sudah ada
import { expensePaymentRoutes, expenseRoutes } from "./modules/expenses/expense.routes";
import { financeRoutes } from "./modules/finance/finance.routes";
import { dashboardRoutes } from "./modules/dashboard/dashboard.routes";
import { settingsRoutes } from "./modules/settings/settings.routes";
import { userRoutes } from "./modules/users/user.routes";
import fs from "fs";
import path from "path";



export const app = express();

app.use(
  helmet({
    // Tanpa HTTPS, "upgrade-insecure-requests" membuat browser memaksa https dan halaman gagal termuat.
    contentSecurityPolicy: {
      useDefaults: true,
      directives: { "upgrade-insecure-requests": null, "img-src": ["'self'", "data:", "blob:"] },
    },
    hsts: env.COOKIE_SECURE,
  }),
);
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

const api = express.Router();
api.get("/health", (_req, res) =>
  res.json({ success: true, data: { status: "ok" } }),
);
api.use("/auth", authRoutes);
api.use("/customers", requireAuth, customerRoutes);
api.use("/suppliers", requireAuth, supplierRoutes);
api.use("/projects", requireAuth, projectRoutes);
api.use("/quotations", requireAuth, quotationRoutes);
api.use("/mous", requireAuth, mouRoutes);
api.use("/attachments", requireAuth, attachmentRoutes);
api.use("/invoices", requireAuth, invoiceRoutes);
api.use("/payments", requireAuth, paymentRoutes);
api.use("/fakturs", requireAuth, fakturRoutes);
api.use("/finance", requireAuth, financeRoutes);
api.use("/expenses", requireAuth, requireRole("ADMIN"), expenseRoutes);
api.use("/expense-payments", requireAuth, requireRole("ADMIN"), expensePaymentRoutes);
// Fase 3+: finance, Fase 4: dashboard, settings, users
api.use("/dashboard", requireAuth, dashboardRoutes);
api.use("/settings", requireAuth, settingsRoutes);
api.use("/users", requireAuth, requireRole("ADMIN"), userRoutes);

app.use("/api/v1", api);
// Mode produksi: sajikan hasil build klien dari server yang sama.
if (env.NODE_ENV === "production") {
  const dist = path.resolve(__dirname, "../../client/dist");
  if (fs.existsSync(path.join(dist, "index.html"))) {
    app.use(express.static(dist, { index: false, maxAge: "1h" }));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.setHeader("Cache-Control", "no-cache");
      res.sendFile(path.join(dist, "index.html"));
    });
  } else {
    console.warn("[server] client/dist tidak ditemukan. Jalankan: npm run build");
  }
}
app.use(notFound);
app.use(errorHandler);
