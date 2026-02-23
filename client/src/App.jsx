import { useEffect, useMemo, useState } from "react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const initialDoctor = {
  full_name: "",
  specialty: "",
  qualification: "",
  experience_years: "",
  phone: "",
  email: "",
  room_number: "",
  availability: "",
  bio: ""
};

const initialPatient = {
  full_name: "",
  age: "",
  gender: "Male",
  phone: "",
  address: "",
  symptoms: "",
  diagnosis: "",
  visit_date: "",
  doctor_id: ""
};

function printDocument(title, contentHtml) {
  const popup = window.open("", "_blank", "width=900,height=700");
  if (!popup) return;

  popup.document.write(`
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 24px; color: #111; }
          h1 { margin: 0 0 8px; }
          h2 { margin: 18px 0 8px; border-bottom: 1px solid #ccc; padding-bottom: 6px; }
          p { margin: 6px 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
          .small { color: #444; font-size: 12px; }
        </style>
      </head>
      <body>
        ${contentHtml}
      </body>
    </html>
  `);
  popup.document.close();
  popup.focus();
  popup.print();
}

export default function App() {
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [stats, setStats] = useState({ doctors: 0, patients: 0, todayCases: 0 });

  const [doctorForm, setDoctorForm] = useState(initialDoctor);
  const [patientForm, setPatientForm] = useState(initialPatient);

  const [activeTab, setActiveTab] = useState("dashboard");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(false);

  const todayDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  async function api(path, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options
    });

    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Request failed");
    return payload;
  }

  async function loadAll() {
    setLoading(true);
    try {
      const [doctorData, patientData, dashboard] = await Promise.all([
        api("/api/doctors"),
        api("/api/patients"),
        api("/api/dashboard")
      ]);

      setDoctors(doctorData.data);
      setPatients(patientData.data);
      setStats(dashboard.data);
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleDoctorSubmit(event) {
    event.preventDefault();
    try {
      await api("/api/doctors", { method: "POST", body: JSON.stringify(doctorForm) });
      setDoctorForm(initialDoctor);
      setMessage({ type: "success", text: "Doctor added successfully." });
      await loadAll();
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  }

  async function handlePatientSubmit(event) {
    event.preventDefault();
    try {
      await api("/api/patients", { method: "POST", body: JSON.stringify(patientForm) });
      setPatientForm(initialPatient);
      setMessage({ type: "success", text: "Patient registered successfully." });
      await loadAll();
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  }

  async function handlePrintCasePaper(patientId) {
    try {
      const payload = await api(`/api/patients/${patientId}/case-paper`);
      const p = payload.data;

      printDocument(
        `Case Paper - ${p.patient_name}`,
        `
          <h1>Hospital Case Paper</h1>
          <p class="small">Generated: ${new Date().toLocaleString()}</p>

          <h2>Patient Details</h2>
          <p><strong>Name:</strong> ${p.patient_name}</p>
          <p><strong>Age / Gender:</strong> ${p.age} / ${p.gender}</p>
          <p><strong>Phone:</strong> ${p.phone}</p>
          <p><strong>Address:</strong> ${p.address}</p>
          <p><strong>Symptoms:</strong> ${p.symptoms}</p>
          <p><strong>Diagnosis:</strong> ${p.diagnosis}</p>
          <p><strong>Visit Date:</strong> ${p.visit_date}</p>

          <h2>Attending Doctor</h2>
          <p><strong>Name:</strong> Dr. ${p.doctor_name}</p>
          <p><strong>Specialty:</strong> ${p.specialty}</p>
          <p><strong>Qualification:</strong> ${p.qualification}</p>
          <p><strong>Experience:</strong> ${p.experience_years} years</p>
          <p><strong>Room:</strong> ${p.room_number}</p>
          <p><strong>Availability:</strong> ${p.availability}</p>
          <p><strong>Doctor Contact:</strong> ${p.doctor_phone} | ${p.doctor_email}</p>
          <p><strong>Doctor Description:</strong> ${p.doctor_bio}</p>
        `
      );
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    }
  }

  function handlePrintAllPatients() {
    const rows = patients
      .map(
        (p) => `
          <tr>
            <td>${p.id}</td>
            <td>${p.full_name}</td>
            <td>${p.age}</td>
            <td>${p.gender}</td>
            <td>${p.phone}</td>
            <td>${p.symptoms}</td>
            <td>${p.diagnosis}</td>
            <td>Dr. ${p.doctor_name || "-"}</td>
            <td>${p.visit_date}</td>
          </tr>
        `
      )
      .join("");

    printDocument(
      "All Patient Records",
      `
        <h1>All Patient Records</h1>
        <p class="small">Generated: ${new Date().toLocaleString()}</p>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Age</th>
              <th>Gender</th>
              <th>Phone</th>
              <th>Symptoms</th>
              <th>Diagnosis</th>
              <th>Doctor</th>
              <th>Visit Date</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      `
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h1>CareFlow HMS</h1>
        <p>Hospital Management System</p>
        <button className={activeTab === "dashboard" ? "nav active" : "nav"} onClick={() => setActiveTab("dashboard")}>Dashboard</button>
        <button className={activeTab === "doctors" ? "nav active" : "nav"} onClick={() => setActiveTab("doctors")}>Doctors</button>
        <button className={activeTab === "patients" ? "nav active" : "nav"} onClick={() => setActiveTab("patients")}>Patients</button>
        <button className="nav print" onClick={handlePrintAllPatients}>Print All Patients</button>
      </aside>

      <main className="content">
        <header className="topbar">
          <h2>{activeTab === "dashboard" ? "Hospital Overview" : activeTab === "doctors" ? "Doctor Management" : "Patient Management"}</h2>
          <p>{loading ? "Loading..." : `Today: ${todayDate}`}</p>
        </header>

        {message.text && <div className={`notice ${message.type}`}>{message.text}</div>}

        {activeTab === "dashboard" && (
          <section className="grid cards">
            <article className="card metric"><h3>Total Doctors</h3><strong>{stats.doctors}</strong></article>
            <article className="card metric"><h3>Total Patients</h3><strong>{stats.patients}</strong></article>
            <article className="card metric"><h3>Today Cases</h3><strong>{stats.todayCases}</strong></article>
          </section>
        )}

        {activeTab === "doctors" && (
          <section className="panel-wrap">
            <form className="panel form" onSubmit={handleDoctorSubmit}>
              <h3>Add Doctor</h3>
              <div className="grid two">
                <input placeholder="Full Name" value={doctorForm.full_name} onChange={(e) => setDoctorForm((s) => ({ ...s, full_name: e.target.value }))} required />
                <input placeholder="Specialty" value={doctorForm.specialty} onChange={(e) => setDoctorForm((s) => ({ ...s, specialty: e.target.value }))} required />
                <input placeholder="Qualification" value={doctorForm.qualification} onChange={(e) => setDoctorForm((s) => ({ ...s, qualification: e.target.value }))} required />
                <input type="number" min="0" placeholder="Experience (years)" value={doctorForm.experience_years} onChange={(e) => setDoctorForm((s) => ({ ...s, experience_years: e.target.value }))} required />
                <input placeholder="Phone" value={doctorForm.phone} onChange={(e) => setDoctorForm((s) => ({ ...s, phone: e.target.value }))} required />
                <input type="email" placeholder="Email" value={doctorForm.email} onChange={(e) => setDoctorForm((s) => ({ ...s, email: e.target.value }))} required />
                <input placeholder="Room Number" value={doctorForm.room_number} onChange={(e) => setDoctorForm((s) => ({ ...s, room_number: e.target.value }))} required />
                <input placeholder="Availability" value={doctorForm.availability} onChange={(e) => setDoctorForm((s) => ({ ...s, availability: e.target.value }))} required />
              </div>
              <textarea rows="3" placeholder="Doctor description" value={doctorForm.bio} onChange={(e) => setDoctorForm((s) => ({ ...s, bio: e.target.value }))} required />
              <button type="submit">Add Doctor</button>
            </form>

            <div className="panel">
              <h3>Doctor List</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Name</th><th>Specialty</th><th>Contact</th><th>Room</th><th>Availability</th></tr>
                  </thead>
                  <tbody>
                    {doctors.map((d) => (
                      <tr key={d.id}>
                        <td>
                          <strong>Dr. {d.full_name}</strong>
                          <div className="muted">{d.qualification} | {d.experience_years} yrs</div>
                          <div className="muted">{d.bio}</div>
                        </td>
                        <td>{d.specialty}</td>
                        <td>{d.phone}<br />{d.email}</td>
                        <td>{d.room_number}</td>
                        <td>{d.availability}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {activeTab === "patients" && (
          <section className="panel-wrap">
            <form className="panel form" onSubmit={handlePatientSubmit}>
              <h3>Add Patient</h3>
              <div className="grid two">
                <input placeholder="Patient Name" value={patientForm.full_name} onChange={(e) => setPatientForm((s) => ({ ...s, full_name: e.target.value }))} required />
                <input type="number" min="0" placeholder="Age" value={patientForm.age} onChange={(e) => setPatientForm((s) => ({ ...s, age: e.target.value }))} required />
                <select value={patientForm.gender} onChange={(e) => setPatientForm((s) => ({ ...s, gender: e.target.value }))}>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
                <input placeholder="Phone" value={patientForm.phone} onChange={(e) => setPatientForm((s) => ({ ...s, phone: e.target.value }))} required />
                <input placeholder="Address" value={patientForm.address} onChange={(e) => setPatientForm((s) => ({ ...s, address: e.target.value }))} required />
                <input type="date" value={patientForm.visit_date} onChange={(e) => setPatientForm((s) => ({ ...s, visit_date: e.target.value }))} required />
                <select value={patientForm.doctor_id} onChange={(e) => setPatientForm((s) => ({ ...s, doctor_id: e.target.value }))} required>
                  <option value="">Select Attending Doctor</option>
                  {doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>Dr. {doctor.full_name} ({doctor.specialty})</option>)}
                </select>
              </div>
              <textarea rows="2" placeholder="Symptoms" value={patientForm.symptoms} onChange={(e) => setPatientForm((s) => ({ ...s, symptoms: e.target.value }))} required />
              <textarea rows="2" placeholder="Diagnosis / Case Notes" value={patientForm.diagnosis} onChange={(e) => setPatientForm((s) => ({ ...s, diagnosis: e.target.value }))} required />
              <button type="submit">Add Patient</button>
            </form>

            <div className="panel">
              <h3>Patient Records</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Patient</th><th>Contact</th><th>Case</th><th>Doctor</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {patients.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.full_name}</strong>
                          <div className="muted">Age {p.age}, {p.gender}</div>
                          <div className="muted">Visit: {p.visit_date}</div>
                        </td>
                        <td>{p.phone}<br />{p.address}</td>
                        <td>
                          <div><strong>Symptoms:</strong> {p.symptoms}</div>
                          <div><strong>Diagnosis:</strong> {p.diagnosis}</div>
                        </td>
                        <td>Dr. {p.doctor_name}<div className="muted">{p.specialty}</div></td>
                        <td><button onClick={() => handlePrintCasePaper(p.id)}>Print Case Paper</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
