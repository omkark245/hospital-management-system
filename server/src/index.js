import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { createDatabaseIfMissing, getPool, initSchema } from "./db.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 5000);
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

let pool;

app.use(cors({ origin: clientOrigin }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, message: "Hospital API running" });
});

app.get("/api/dashboard", async (_req, res) => {
  try {
    const [[doctorCount]] = await pool.query("SELECT COUNT(*) AS total FROM doctors");
    const [[patientCount]] = await pool.query("SELECT COUNT(*) AS total FROM patients");
    const [[todayCases]] = await pool.query("SELECT COUNT(*) AS total FROM patients WHERE visit_date = CURDATE()");

    res.json({
      data: {
        doctors: doctorCount.total,
        patients: patientCount.total,
        todayCases: todayCases.total
      }
    });
  } catch {
    res.status(500).json({ error: "Failed to load dashboard" });
  }
});

app.get("/api/doctors", async (_req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM doctors ORDER BY created_at DESC");
    res.json({ data: rows });
  } catch {
    res.status(500).json({ error: "Failed to fetch doctors" });
  }
});

app.post("/api/doctors", async (req, res) => {
  const {
    full_name,
    specialty,
    qualification,
    experience_years,
    phone,
    email,
    room_number,
    availability,
    bio
  } = req.body || {};

  if (!full_name || !specialty || !qualification || !phone || !email || !room_number || !availability || !bio) {
    return res.status(400).json({ error: "All doctor fields are required" });
  }

  try {
    const sql = `
      INSERT INTO doctors
      (full_name, specialty, qualification, experience_years, phone, email, room_number, availability, bio)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.execute(sql, [
      String(full_name).trim(),
      String(specialty).trim(),
      String(qualification).trim(),
      Number(experience_years || 0),
      String(phone).trim(),
      String(email).trim(),
      String(room_number).trim(),
      String(availability).trim(),
      String(bio).trim()
    ]);

    res.status(201).json({ id: result.insertId });
  } catch {
    res.status(500).json({ error: "Failed to add doctor" });
  }
});

app.get("/api/patients", async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, d.full_name AS doctor_name, d.specialty
      FROM patients p
      JOIN doctors d ON d.id = p.doctor_id
      ORDER BY p.created_at DESC
    `);

    const mapped = rows.map((row) => ({
      ...row,
      visit_date: row.visit_date ? new Date(row.visit_date).toISOString().slice(0, 10) : ""
    }));

    res.json({ data: mapped });
  } catch {
    res.status(500).json({ error: "Failed to fetch patients" });
  }
});

app.post("/api/patients", async (req, res) => {
  const {
    full_name,
    age,
    gender,
    phone,
    address,
    symptoms,
    diagnosis,
    visit_date,
    doctor_id
  } = req.body || {};

  if (!full_name || !age || !gender || !phone || !address || !symptoms || !diagnosis || !visit_date || !doctor_id) {
    return res.status(400).json({ error: "All patient fields are required" });
  }

  try {
    const sql = `
      INSERT INTO patients
      (full_name, age, gender, phone, address, symptoms, diagnosis, visit_date, doctor_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.execute(sql, [
      String(full_name).trim(),
      Number(age),
      String(gender).trim(),
      String(phone).trim(),
      String(address).trim(),
      String(symptoms).trim(),
      String(diagnosis).trim(),
      String(visit_date).trim(),
      Number(doctor_id)
    ]);

    res.status(201).json({ id: result.insertId });
  } catch (error) {
    if (error?.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ error: "Selected doctor does not exist" });
    }

    res.status(500).json({ error: "Failed to add patient" });
  }
});

app.get("/api/patients/:id/case-paper", async (req, res) => {
  const patientId = Number(req.params.id);

  if (!patientId) {
    return res.status(400).json({ error: "Invalid patient id" });
  }

  try {
    const [rows] = await pool.query(
      `
      SELECT
        p.id,
        p.full_name AS patient_name,
        p.age,
        p.gender,
        p.phone,
        p.address,
        p.symptoms,
        p.diagnosis,
        DATE_FORMAT(p.visit_date, '%Y-%m-%d') AS visit_date,
        d.full_name AS doctor_name,
        d.specialty,
        d.qualification,
        d.experience_years,
        d.room_number,
        d.availability,
        d.phone AS doctor_phone,
        d.email AS doctor_email,
        d.bio AS doctor_bio
      FROM patients p
      JOIN doctors d ON d.id = p.doctor_id
      WHERE p.id = ?
      LIMIT 1
      `,
      [patientId]
    );

    if (!rows.length) {
      return res.status(404).json({ error: "Patient not found" });
    }

    res.json({ data: rows[0] });
  } catch {
    res.status(500).json({ error: "Failed to load case paper" });
  }
});

async function start() {
  await createDatabaseIfMissing();
  pool = await getPool();
  await initSchema(pool);

  app.listen(port, () => {
    console.log(`Hospital API running on http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error("Server start failed:", error.message);
  process.exit(1);
});
