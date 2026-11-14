
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  FaHome,
  FaUserMd,
  FaCalendarAlt,
  FaEnvelope,
  FaBars,
  FaPlus,
  FaEdit,
  FaTrash,
  FaSync,
  FaCog,
  FaSignOutAlt,
  FaReply,
  FaEye,
  FaCheck,
  FaTimes,
  FaSpinner,
} from "react-icons/fa";

import {
  getDoctors,
  getDoctorImageUrl,
  getAppointments,
  getMessages,
  addDoctor,
  updateDoctor,
  deleteDoctor,
  deleteAppointment,
  deleteMessage,
  markMessageRead,
  updateMessage,
  updateAppointmentStatus,
} from "../services/api";

export default function AdminDashboard() {
  const navigate = useNavigate();

  // DASHBOARD STATE
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [messages, setMessages] = useState([]);

  const [search, setSearch] = useState("");
  const [appointmentFilter, setAppointmentFilter] = useState("all");
  const [messageFilter, setMessageFilter] = useState("all");

  // ADMIN
  const [admin, setAdmin] = useState({});

  useEffect(() => {
    try {
      setAdmin(JSON.parse(localStorage.getItem("user") || "{}"));
    } catch {
      setAdmin({});
    }
  }, []);

  // NOTIFICATIONS
  const [toast, setToast] = useState("");

  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 3000);
  };

  // DOCTOR FORM
  const emptyDoctor = {
    name: "",
    specialty: "",
    email: "",
    experience: "",
    qualifications: "",
    education: "",
    availability: "",
    languages: "",
    location: "",
    rating: "",
    reviews: "",
    about: "",
    skills: "",
    symptoms: "",
    available: true,
    consultation: "Online & In-person",
    profileType: "unverified",
    verificationSource: "",
  };

  const [doctorModal, setDoctorModal] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [doctorForm, setDoctorForm] = useState(emptyDoctor);
  const [savingDoctor, setSavingDoctor] = useState(false);
  const [viewingDoctor, setViewingDoctor] = useState(null);
  const [doctorPhoto, setDoctorPhoto] = useState(null);
  const [doctorPhotoPreview, setDoctorPhotoPreview] = useState("");
  const [doctorPhotoError, setDoctorPhotoError] = useState("");
  const [removeDoctorPhoto, setRemoveDoctorPhoto] = useState(false);

  useEffect(() => {
    if (!doctorPhoto) return undefined;

    const previewUrl = URL.createObjectURL(doctorPhoto);
    setDoctorPhotoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [doctorPhoto]);

  // MESSAGE REPLY
  const [replyModal, setReplyModal] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);

  // FETCH DASHBOARD DATA
  const fetchDashboard = useCallback(async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const results = await Promise.allSettled([
        getDoctors(),
        getAppointments(),
        getMessages(),
      ]);

      const collections = [
        ["doctors", "doctors", setDoctors],
        ["appointments", "appointments", setAppointments],
        ["messages", "messages", setMessages],
      ];
      const failures = [];

      collections.forEach(([label, key, setCollection], index) => {
        const result = results[index];

        if (result.status === "rejected") {
          failures.push(
            `${label}: ${
              result.reason?.response?.data?.message ||
              result.reason?.message ||
              "request failed"
            }`
          );
          return;
        }

        const collection = result.value?.data?.[key];
        if (!Array.isArray(collection)) {
          failures.push(`${label}: the API returned an unexpected response.`);
          return;
        }

        setCollection(collection);
      });

      if (failures.length) {
        setError(`Unable to load dashboard data — ${failures.join("; ")}`);
      }
    } catch (err) {
      console.error(err);

      setError(
        err?.response?.data?.message ||
        "Unable to load dashboard data."
      );

      if (err?.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("userRole");
        localStorage.removeItem("user");
        navigate("/");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigate]);

  // AUTHENTICATION
  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("userRole");

    if (!token) {
      navigate("/");
      return;
    }

    if (role !== "admin") {
      navigate("/home");
      return;
    }

    fetchDashboard();
  }, [fetchDashboard, navigate]);

  // STATISTICS
  const stats = {
    doctors: doctors.length,
    appointments: appointments.length,
    messages: messages.length,
    pending: appointments.filter((a) => a.status === "pending").length,
    confirmed: appointments.filter((a) => a.status === "confirmed").length,
    completed: appointments.filter((a) => a.status === "completed").length,
    unread: messages.filter((m) => m.status === "unread").length,
  };

  // SEARCH DOCTORS
  const filteredDoctors = useMemo(() => {
    return doctors.filter((doctor) =>
      `${doctor.name || ""} ${doctor.specialty || ""} ${doctor.location || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [doctors, search]);

  // SEARCH APPOINTMENTS
  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const matchesStatus =
        appointmentFilter === "all" ||
        appointment.status === appointmentFilter;

      const patient =
        appointment.patientName || appointment.name || "";

      const doctor =
        appointment.doctorId?.name ||
        appointment.doctor?.name ||
        "";

      const matchesSearch =
        `${patient} ${doctor} ${appointment.status || ""}`
          .toLowerCase()
          .includes(search.toLowerCase());

      return matchesStatus && matchesSearch;
    });
  }, [appointments, search, appointmentFilter]);

  // SEARCH MESSAGES
  const filteredMessages = useMemo(() => {
    return messages.filter((message) => {
      const matchesStatus =
        messageFilter === "all" ||
        message.status === messageFilter;

      const matchesSearch =
        `${message.name || ""} ${message.email || ""} ${message.subject || ""} ${message.message || ""}`
          .toLowerCase()
          .includes(search.toLowerCase());

      return matchesStatus && matchesSearch;
    });
  }, [messages, search, messageFilter]);

  // ADD DOCTOR
  const openAddDoctor = () => {
    setEditingDoctor(null);
    setDoctorForm({ ...emptyDoctor });
    setDoctorPhoto(null);
    setDoctorPhotoPreview("");
    setDoctorPhotoError("");
    setRemoveDoctorPhoto(false);
    setDoctorModal(true);
  };

  // EDIT DOCTOR
  const openEditDoctor = (doctor) => {
    setEditingDoctor(doctor);

    setDoctorForm({
      ...emptyDoctor,
      ...doctor,
      languages: Array.isArray(doctor.languages)
        ? doctor.languages.join(", ")
        : doctor.languages || "",
      skills: Array.isArray(doctor.skills)
        ? doctor.skills.join(", ")
        : doctor.skills || "",
      symptoms: Array.isArray(doctor.symptoms)
        ? doctor.symptoms.join(", ")
        : doctor.symptoms || "",
    });

    setDoctorPhoto(null);
    setDoctorPhotoPreview(getDoctorImageUrl(doctor.image));
    setDoctorPhotoError("");
    setRemoveDoctorPhoto(false);
    setDoctorModal(true);
  };

  const closeDoctorModal = () => {
    setDoctorModal(false);
    setDoctorPhoto(null);
    setDoctorPhotoPreview("");
    setDoctorPhotoError("");
    setRemoveDoctorPhoto(false);
  };

  const handleDoctorPhotoChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const extension = file.name.toLowerCase().split(".").pop();
    const expectedMime = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
    }[extension];

    if (!expectedMime || (file.type && file.type !== expectedMime)) {
      setDoctorPhotoError("Choose a JPG, JPEG, PNG, or WEBP photo.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setDoctorPhotoError("The photo must be 5 MB or smaller.");
      return;
    }

    setDoctorPhoto(file);
    setDoctorPhotoError("");
    setRemoveDoctorPhoto(false);
  };

  const removeDoctorPhotoSelection = () => {
    setDoctorPhoto(null);
    setDoctorPhotoPreview("");
    setDoctorPhotoError("");
    setRemoveDoctorPhoto(Boolean(editingDoctor?.image));
  };

  // HANDLE DOCTOR FORM
  const handleDoctorChange = (e) => {
    const { name, value, checked, type } = e.target;

    setDoctorForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // SAVE DOCTOR
  const saveDoctor = async (e) => {
    e.preventDefault();

    if (!doctorForm.name.trim() || !doctorForm.specialty.trim()) {
      notify("Doctor name and specialty are required.");
      return;
    }

    if (
      doctorForm.profileType === "verified" &&
      !doctorForm.verificationSource.trim()
    ) {
      notify("A verification source is required for verified doctor profiles.");
      return;
    }

    try {
      setSavingDoctor(true);

      const data = {
        ...doctorForm,
        experience: Number(doctorForm.experience) || 0,
        rating: Number(doctorForm.rating) || 0,
        reviews: Number(doctorForm.reviews) || 0,
        languages: doctorForm.languages
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        skills: doctorForm.skills
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        symptoms: doctorForm.symptoms
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      };
      const formData = new FormData();
      Object.entries(data).forEach(([name, value]) => {
        if (name === "image" || value === undefined || value === null) return;
        formData.append(name, Array.isArray(value) ? JSON.stringify(value) : String(value));
      });
      if (doctorPhoto) formData.append("photo", doctorPhoto);
      if (removeDoctorPhoto) formData.append("removeImage", "true");

      if (editingDoctor) {
        await updateDoctor(editingDoctor._id, formData);
        notify(
          doctorPhoto || removeDoctorPhoto
            ? "Doctor and photo updated successfully."
            : "Doctor updated successfully."
        );
      } else {
        await addDoctor(formData);
        notify(
          doctorPhoto
            ? "Doctor added and photo uploaded successfully."
            : "Doctor added successfully."
        );
      }

      closeDoctorModal();
      fetchDashboard(true);
    } catch (err) {
      const message = err?.response?.data?.message || "Failed to save doctor.";
      notify(message);
      if (err?.response?.status === 413 || err?.response?.status === 415) {
        setDoctorPhotoError(message);
      }
    } finally {
      setSavingDoctor(false);
    }
  };

  // DELETE DOCTOR
  const removeDoctor = async (doctor) => {
    if (!window.confirm(`Delete ${doctor.name}?`)) return;

    try {
      await deleteDoctor(doctor._id);
      notify("Doctor deleted successfully.");
      fetchDashboard(true);
    } catch {
      notify("Could not delete doctor.");
    }
  };

  // UPDATE APPOINTMENT STATUS
  const changeAppointmentStatus = async (id, status) => {
    try {
      await updateAppointmentStatus(id, status);
      notify("Appointment updated.");
      fetchDashboard(true);
    } catch {
      notify("Could not update appointment.");
    }
  };

  // DELETE APPOINTMENT
  const removeAppointment = async (appointment) => {
    if (!window.confirm("Delete this appointment?")) return;

    try {
      await deleteAppointment(appointment._id);
      notify("Appointment deleted.");
      fetchDashboard(true);
    } catch {
      notify("Could not delete appointment.");
    }
  };

  // MARK MESSAGE AS READ
  const markRead = async (message) => {
    try {
      await markMessageRead(message._id);
      fetchDashboard(true);
    } catch {
      notify("Could not update message.");
    }
  };

  // DELETE MESSAGE
  const removeMessage = async (message) => {
    if (!window.confirm("Delete this message?")) return;

    try {
      await deleteMessage(message._id);
      notify("Message deleted.");
      fetchDashboard(true);
    } catch {
      notify("Could not delete message.");
    }
  };

  // SAVE MESSAGE REPLY
  const sendReply = async (e) => {
    e.preventDefault();

    if (!replyText.trim()) {
      notify("Write a reply first.");
      return;
    }

    try {
      setReplyLoading(true);

      await updateMessage(
        selectedMessage._id,
        {
          status: "replied",
          reply: replyText.trim(),
          repliedAt: new Date().toISOString(),
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      setReplyModal(false);
      setReplyText("");
      notify("Reply saved.");
      fetchDashboard(true);
    } catch (err) {
      notify(
        err?.response?.data?.message ||
        "Could not save reply."
      );
    } finally {
      setReplyLoading(false);
    }
  };

  // LOGOUT
  const logout = () => {
    if (!window.confirm("Are you sure you want to logout?")) return;

    localStorage.removeItem("token");
    localStorage.removeItem("userRole");
    localStorage.removeItem("user");

    navigate("/");
  };

  // STYLES
  const card =
    "bg-white border border-slate-200 rounded-2xl p-5 shadow-sm";

  const input =
    "w-full p-3 rounded-xl border border-slate-300 bg-white text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500";

  const tabs = [
    ["overview", "Overview", FaHome],
    ["doctors", "Doctors", FaUserMd],
    ["appointments", "Appointments", FaCalendarAlt],
    ["messages", "Messages", FaEnvelope],
    ["settings", "Settings", FaCog],
  ];

  // LOADING SCREEN
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-700">
        <FaSpinner className="animate-spin text-3xl text-emerald-600 mr-3" />
        Loading HealthMeet...
      </div>
    );
  }

  // MAIN DASHBOARD
  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-800">

      {/* SIDEBAR */}
      <aside
        className={`${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0 fixed z-40 inset-y-0 left-0 w-64 bg-white border-r border-slate-200 p-5 transition-transform`}
      >
        <h1 className="text-2xl font-bold text-emerald-600 mb-10">
          HealthMeet
        </h1>

        <p className="text-xs uppercase text-slate-400 font-semibold mb-4">
          Main Menu
        </p>

        {tabs.map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => {
              setActiveTab(id);
              setSearch("");
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 p-3 rounded-xl mb-2 transition ${
              activeTab === id
                ? "bg-emerald-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Icon />
            {label}
          </button>
        ))}

        <button
          onClick={logout}
          className="w-full flex items-center gap-3 p-3 mt-10 text-rose-500 hover:bg-rose-50 rounded-xl"
        >
          <FaSignOutAlt />
          Logout
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 lg:ml-64 p-5 md:p-8 min-w-0">

        {/* HEADER */}
        <header className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden text-slate-700"
            >
              <FaBars size={22} />
            </button>

            <div>
              <h2 className="text-2xl font-bold capitalize">
                {activeTab}
              </h2>
              <p className="text-sm text-slate-500">
                HealthMeet Administration
              </p>
            </div>
          </div>

          <button
            onClick={() => fetchDashboard(true)}
            className={`${card} flex items-center gap-2`}
            disabled={refreshing}
          >
            <FaSync className={refreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </header>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-600 rounded-xl p-4 mb-5">
            {error}
          </div>
        )}

        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-7">
              {[
                ["Total Doctors", stats.doctors, FaUserMd],
                ["Total Appointments", stats.appointments, FaCalendarAlt],
                ["Pending Appointments", stats.pending, FaCalendarAlt],
                ["Total Messages", stats.messages, FaEnvelope],
              ].map(([label, value, Icon]) => (
                <div key={label} className={card}>
                  <Icon className="text-emerald-600 text-2xl mb-4" />
                  <p className="text-slate-500">{label}</p>
                  <h3 className="text-3xl font-bold mt-2">{value}</h3>
                </div>
              ))}
            </div>

            <div className={card}>
              <h3 className="font-bold text-lg mb-5">
                Appointment Summary
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  ["Confirmed Appointments", stats.confirmed],
                  ["Completed Appointments", stats.completed],
                  ["Unread Messages", stats.unread],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="p-4 rounded-xl bg-slate-100"
                  >
                    <p className="text-sm text-slate-500">{label}</p>
                    <h3 className="text-2xl font-bold">{value}</h3>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* DOCTORS */}
        {activeTab === "doctors" && (
          <section className={card}>
            <div className="flex flex-wrap justify-between gap-3 mb-5">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search doctors..."
                className={`${input} max-w-sm`}
              />

              <button
                onClick={openAddDoctor}
                className="bg-emerald-600 text-white px-5 py-3 rounded-xl flex gap-2 items-center"
              >
                <FaPlus />
                Add Doctor
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="p-3">Name</th>
                    <th className="p-3">Specialty</th>
                    <th className="p-3">Location</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredDoctors.map((doctor) => (
                    <tr
                      key={doctor._id}
                      className="border-b border-slate-100"
                    >
                      <td className="p-3">{doctor.name}</td>
                      <td className="p-3">{doctor.specialty}</td>
                      <td className="p-3">{doctor.location || "—"}</td>
                      <td className="p-3">
                        <div className="flex gap-4">
                          <button
                            onClick={() => setViewingDoctor(doctor)}
                            className="text-emerald-600"
                            aria-label={`View ${doctor.name} profile`}
                          >
                            <FaEye />
                          </button>

                          <button
                            onClick={() => openEditDoctor(doctor)}
                            className="text-blue-500"
                          >
                            <FaEdit />
                          </button>

                          <button
                            onClick={() => removeDoctor(doctor)}
                            className="text-rose-500"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!filteredDoctors.length && (
                <p className="text-center p-5 text-slate-500">
                  No doctors found.
                </p>
              )}
            </div>
          </section>
        )}

        {/* APPOINTMENTS */}
        {activeTab === "appointments" && (
          <section className={card}>
            <div className="flex flex-wrap gap-3 mb-5">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search appointments..."
                className={`${input} max-w-sm`}
              />

              <select
                value={appointmentFilter}
                onChange={(e) => setAppointmentFilter(e.target.value)}
                className={`${input} max-w-xs`}
              >
                {[
                  "all",
                  "pending",
                  "confirmed",
                  "completed",
                  "cancelled",
                ].map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {filteredAppointments.map((appointment) => (
              <div
                key={appointment._id}
                className="py-4 border-b border-slate-100 flex flex-wrap justify-between gap-3"
              >
                <div>
                  <h3 className="font-bold">
                    {appointment.patientName ||
                      appointment.name ||
                      "Patient"}
                  </h3>

                  <p className="text-sm text-slate-500">
                    {appointment.doctorId?.name ||
                      appointment.doctor?.name ||
                      "Doctor"}
                  </p>

                  <p className="text-sm text-slate-600">
                    {appointment.email || "No email provided"} ·{" "}
                    {appointment.phone || "No phone provided"}
                  </p>

                  <p className="text-sm">
                    {appointment.appointmentDate
                      ? new Date(appointment.appointmentDate).toLocaleDateString()
                      : "Date not provided"}{" "}
                    {appointment.appointmentTime || ""}
                    {appointment.consultationType
                      ? ` · ${appointment.consultationType}`
                      : ""}
                  </p>

                  <span className="text-xs capitalize text-slate-500">
                    {appointment.status || "pending"}
                  </span>
                </div>

                <div className="flex gap-2 items-center">
                  <select
                    value={appointment.status || "pending"}
                    onChange={(e) =>
                      changeAppointmentStatus(
                        appointment._id,
                        e.target.value
                      )
                    }
                    className="p-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {[
                      "pending",
                      "confirmed",
                      "completed",
                      "cancelled",
                    ].map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => removeAppointment(appointment)}
                    className="text-rose-500"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
            ))}

            {!filteredAppointments.length && (
              <p className="text-center p-5 text-slate-500">
                No appointments found.
              </p>
            )}
          </section>
        )}

        {/* MESSAGES */}
        {activeTab === "messages" && (
          <section className={card}>
            <div className="flex flex-wrap gap-3 mb-5">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search messages..."
                className={`${input} max-w-sm`}
              />

              <select
                value={messageFilter}
                onChange={(e) => setMessageFilter(e.target.value)}
                className={`${input} max-w-xs`}
              >
                {["all", "unread", "read", "replied"].map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {filteredMessages.map((message) => (
              <div
                key={message._id}
                className="py-4 border-b border-slate-100"
              >
                <div className="flex justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{message.name}</h3>
                    <p className="text-sm text-slate-500">
                      {message.email}
                    </p>

                    <p className="font-medium mt-2">
                      {message.subject}
                    </p>

                    <p className="my-2">{message.message}</p>

                    <span className="text-xs capitalize text-slate-500">
                      {message.status || "unread"}
                    </span>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setSelectedMessage(message);
                        setReplyText("");
                        setReplyModal(true);

                        if (message.status === "unread") {
                          markRead(message);
                        }
                      }}
                      className="text-emerald-600"
                    >
                      <FaReply />
                    </button>

                    <button
                      onClick={() => markRead(message)}
                      className="text-blue-500"
                    >
                      <FaCheck />
                    </button>

                    <button
                      onClick={() => removeMessage(message)}
                      className="text-rose-500"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {!filteredMessages.length && (
              <p className="text-center p-5 text-slate-500">
                No messages found.
              </p>
            )}
          </section>
        )}

        {/* SETTINGS */}
        {activeTab === "settings" && (
          <section className="space-y-5">
            <div className={card}>
              <h3 className="font-bold text-xl mb-4">
                Administrator Information
              </h3>

              <p className="text-slate-600">
                Email: {admin.email || "Not available"}
              </p>

              <p className="text-slate-600 mt-2">
                Role: Administrator
              </p>
            </div>

            <div className={card}>
              <h3 className="font-bold text-xl mb-4">
                System Controls
              </h3>

              <button
                onClick={() => fetchDashboard(true)}
                className="flex gap-3 items-center text-emerald-600"
              >
                <FaSync />
                Refresh Dashboard
              </button>

              <button
                onClick={logout}
                className="flex gap-3 items-center text-rose-500 mt-5"
              >
                <FaSignOutAlt />
                Logout
              </button>
            </div>
          </section>
        )}
      </main>

      {viewingDoctor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Doctor profile"
        >
          <section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 text-slate-800">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">{viewingDoctor.name}</h2>
                <p className="text-emerald-700">{viewingDoctor.specialty}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {viewingDoctor.profileType === "demo"
                    ? "DEMO PROFILE — not a real clinician"
                    : viewingDoctor.profileType === "verified" && viewingDoctor.verificationSource
                      ? `Verification source: ${viewingDoctor.verificationSource}`
                      : "Professional credentials not verified"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingDoctor(null)}
                aria-label="Close doctor profile"
              >
                <FaTimes />
              </button>
            </div>
            {viewingDoctor.image && (
              <img
                src={getDoctorImageUrl(viewingDoctor.image)}
                alt={viewingDoctor.profileType === "demo"
                  ? "Stock image for a demo profile, not a doctor portrait"
                  : viewingDoctor.name}
                className="mb-5 h-56 w-full rounded-xl object-cover"
              />
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <p><strong>Location:</strong> {viewingDoctor.location || "Not provided"}</p>
              <p><strong>Consultation:</strong> {viewingDoctor.consultation || "Not provided"}</p>
              <p><strong>Availability:</strong> {viewingDoctor.available ? "Available" : "Unavailable"}</p>
              <p><strong>Schedule:</strong> {viewingDoctor.availability || "Not provided"}</p>
              <p><strong>Experience:</strong> {viewingDoctor.experience || "Not provided"}</p>
              <p><strong>Qualifications:</strong> {viewingDoctor.qualifications || "Not provided"}</p>
              <p><strong>Education:</strong> {viewingDoctor.education || "Not provided"}</p>
              <p><strong>Email:</strong> {viewingDoctor.email || "Not provided"}</p>
              <p><strong>Languages:</strong> {viewingDoctor.languages?.join(", ") || "Not provided"}</p>
              <p><strong>Rating:</strong> {viewingDoctor.profileType === "verified" && viewingDoctor.verificationSource && viewingDoctor.rating > 0
                ? `${viewingDoctor.rating} (${viewingDoctor.reviews || 0} reviews)`
                : "No verified rating or review data"}</p>
              <p><strong>Skills:</strong> {viewingDoctor.skills?.join(", ") || "Not provided"}</p>
              <p className="sm:col-span-2"><strong>Symptoms:</strong> {viewingDoctor.symptoms?.join(", ") || "Not provided"}</p>
              <p className="sm:col-span-2">{viewingDoctor.about || "No biography provided."}</p>
            </div>
          </section>
        </div>
      )}

      {/* DOCTOR MODAL */}
      {doctorModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={saveDoctor}
            className="bg-white text-slate-800 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between mb-5">
              <h2 className="text-xl font-bold">
                {editingDoctor ? "Edit Doctor" : "Add Doctor"}
              </h2>

              <button
                type="button"
                onClick={closeDoctorModal}
                disabled={savingDoctor}
              >
                <FaTimes />
              </button>
            </div>

            {[
              ["name", "Doctor Name"],
              ["specialty", "Specialty"],
              ["email", "Email"],
              ["experience", "Experience"],
              ["qualifications", "Qualifications"],
              ["education", "Education"],
              ["availability", "Availability Schedule"],
              ["languages", "Languages"],
              ["location", "Location"],
              ["rating", "Rating"],
              ["reviews", "Reviews"],
              ["skills", "Skills"],
              ["symptoms", "Symptoms"],
              ["verificationSource", "Verification Source URL or Description"],
            ].map(([name, label]) => (
              <label key={name} className="block mb-3">
                <span className="text-sm font-medium">{label}</span>

                <input
                  name={name}
                  value={doctorForm[name] ?? ""}
                  onChange={handleDoctorChange}
                  disabled={savingDoctor}
                  className={input}
                />
              </label>
            ))}

            <div className="mb-5">
              <span className="mb-2 block text-sm font-medium">Doctor Photo</span>
              {doctorPhotoPreview && (
                <img
                  src={doctorPhotoPreview}
                  alt={`Preview of ${doctorForm.name || "doctor photo"}`}
                  className="mb-3 h-48 w-full rounded-xl object-cover"
                />
              )}
              <label
                htmlFor="doctor-photo"
                className={`inline-flex cursor-pointer items-center rounded-lg border border-emerald-700 px-4 py-2 font-semibold text-emerald-800 transition hover:bg-emerald-50 ${
                  savingDoctor ? "pointer-events-none opacity-50" : ""
                }`}
              >
                {doctorPhotoPreview ? "Change Photo" : "Choose Photo"}
              </label>
              <input
                id="doctor-photo"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleDoctorPhotoChange}
                disabled={savingDoctor}
                aria-describedby="doctor-photo-help doctor-photo-error"
                className="sr-only"
              />
              <p id="doctor-photo-help" className="mt-2 text-xs text-slate-500">
                JPG, JPEG, PNG, or WEBP. Maximum file size: 5 MB.
              </p>
              {doctorPhotoPreview && (
                <button
                  type="button"
                  onClick={removeDoctorPhotoSelection}
                  disabled={savingDoctor}
                  className="mt-2 block text-sm font-semibold text-red-700 hover:text-red-800 disabled:opacity-50"
                >
                  Remove photo
                </button>
              )}
              {doctorPhotoError && (
                <p id="doctor-photo-error" role="alert" className="mt-2 text-sm text-red-700">
                  {doctorPhotoError}
                </p>
              )}
            </div>

            <label className="block mb-3">
              <span className="text-sm font-medium">Profile Verification</span>
              <select
                name="profileType"
                value={doctorForm.profileType || "unverified"}
                onChange={handleDoctorChange}
                disabled={savingDoctor}
                className={input}
              >
                <option value="unverified">Not verified</option>
                <option value="verified">Verified (provide source)</option>
                <option value="demo">Demo profile</option>
              </select>
            </label>

            <label className="block mb-3">
              <span className="text-sm font-medium">Consultation Type</span>
              <select
                name="consultation"
                value={doctorForm.consultation}
                onChange={handleDoctorChange}
                disabled={savingDoctor}
                className={input}
              >
                <option value="Online & In-person">Online &amp; In-person</option>
                <option value="Online">Online</option>
                <option value="In-person">In-person</option>
              </select>
            </label>

            <label className="block mb-3">
              <span className="text-sm font-medium">About</span>

              <textarea
                name="about"
                value={doctorForm.about}
                onChange={handleDoctorChange}
                disabled={savingDoctor}
                className={input}
                rows="4"
              />
            </label>

            <label className="flex gap-2 mb-5 items-center">
              <input
                type="checkbox"
                name="available"
                checked={doctorForm.available}
                onChange={handleDoctorChange}
                disabled={savingDoctor}
              />
              Available
            </label>

            <button
              disabled={savingDoctor}
              aria-busy={savingDoctor}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white p-3 rounded-xl disabled:opacity-50"
            >
              {savingDoctor ? (
                <span className="inline-flex items-center justify-center gap-2" role="status">
                  <FaSpinner className="animate-spin" />
                  {doctorPhoto ? "Uploading photo and saving..." : "Saving doctor..."}
                </span>
              ) : (
                "Save Doctor"
              )}
            </button>
          </form>
        </div>
      )}

      {/* MESSAGE REPLY MODAL */}
      {replyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={sendReply}
            className="bg-white text-slate-800 rounded-2xl p-6 w-full max-w-lg"
          >
            <div className="flex justify-between mb-4">
              <h2 className="font-bold text-xl">
                Reply to Message
              </h2>

              <button
                type="button"
                onClick={() => setReplyModal(false)}
              >
                <FaTimes />
              </button>
            </div>

            <p className="text-sm text-slate-500 mb-3">
              {selectedMessage?.email}
            </p>

            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              rows="5"
              placeholder="Write your reply..."
              className={input}
            />

            <button
              disabled={replyLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white p-3 rounded-xl mt-4 disabled:opacity-50"
            >
              {replyLoading ? "Saving..." : "Save Reply"}
            </button>
          </form>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
  