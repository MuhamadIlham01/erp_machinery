import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const data = {
  companyName: "PT. INTEGRA MESIN GLOBAL",
  email: "integramesinglobal@gmail.com",
  phone: "+62 878 – 5218 – 3175",
  address:
    "Ruko Niaga Kalimas, Blok B No. 18 Jl. Inspeksi Saluran Kalimalang Kel. Jatimulya, Kec. Tambun Selatan Kab. Bekasi, Jawa Barat 17510",
  legalAddress:
    "Ruko Niaga Kalimas Blok B No.18 Jl. Inspeksi Kalimalang Rt.005 RW. 001 Kelurahan Jatimulya Kecamatan Tambun Selatan Kabupaten Bekasi.",
  signerName: "Muhamad Ilham Arafat",
  signerTitle: "Direktur",
};

prisma.companySettings
  .upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } })
  .then(() => console.log("Data perusahaan diperbarui."))
  .finally(() => prisma.$disconnect());