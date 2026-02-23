import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

const baseConfig = {
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || ""
};

export const dbName = process.env.DB_NAME || "hospital_management";

export async function createDatabaseIfMissing() {
  const connection = await mysql.createConnection(baseConfig);
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await connection.end();
}

export async function getPool() {
  const pool = mysql.createPool({
    ...baseConfig,
    database: dbName,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  await pool.query("SELECT 1");
  return pool;
}

export async function initSchema(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS doctors (
      id INT AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(120) NOT NULL,
      specialty VARCHAR(120) NOT NULL,
      qualification VARCHAR(160) NOT NULL,
      experience_years INT NOT NULL,
      phone VARCHAR(40) NOT NULL,
      email VARCHAR(190) NOT NULL,
      room_number VARCHAR(30) NOT NULL,
      availability VARCHAR(160) NOT NULL,
      bio TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS patients (
      id INT AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(120) NOT NULL,
      age INT NOT NULL,
      gender VARCHAR(20) NOT NULL,
      phone VARCHAR(40) NOT NULL,
      address VARCHAR(255) NOT NULL,
      symptoms TEXT NOT NULL,
      diagnosis TEXT NOT NULL,
      visit_date DATE NOT NULL,
      doctor_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_patients_doctor FOREIGN KEY (doctor_id)
        REFERENCES doctors(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}
