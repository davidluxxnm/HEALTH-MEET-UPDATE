
// ============================================================
// HEALTH MEET - SERVER.JS
// Full Backend + Automatic Super Admin
// ============================================================

require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs/promises");

// ============================================================
// MODELS
// ============================================================

const User = require("./Models/User");
const Doctor = require("./Models/Doctor");
const Appointment = require("./Models/Appointment");
const Message = require("./Models/Message");

// ============================================================
// CONFIGURATION
// ============================================================

const app = express();

const NODE_ENV = process.env.NODE_ENV || "development";
const IS_PRODUCTION = NODE_ENV === "production";
const PORT = Number(process.env.PORT) || 4500;
const DOCTOR_UPLOAD_DIRECTORY = path.resolve(
  process.env.UPLOADS_DIR || path.join(__dirname, "uploads", "doctors")
);
const DOCTOR_UPLOAD_PATH = "/uploads/doctors/";

const clientOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)
  .map((origin) => {
    try {
      return new URL(origin).origin;
    } catch {
      throw new Error("CLIENT_URL must contain comma-separated website origins.");
    }
  });

if (IS_PRODUCTION && !process.env.MONGO_URI) {
  throw new Error("MONGO_URI is required in production.");
}

if (IS_PRODUCTION && clientOrigins.length === 0) {
  throw new Error("CLIENT_URL is required in production.");
}

if (IS_PRODUCTION && clientOrigins.some((origin) => !origin.startsWith("https://"))) {
  throw new Error("Production CLIENT_URL origins must use HTTPS.");
}

const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/healthmeet";

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

const BCRYPT_SALT_ROUNDS = 10;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must contain at least 32 characters.");
}

// ============================================================
// MIDDLEWARE
// ============================================================

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || (!IS_PRODUCTION && clientOrigins.length === 0)) {
        return callback(null, true);
      }

      callback(null, clientOrigins.includes(origin));
    },
    credentials: true
  })
);

app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: true, limit: "20kb" }));
app.use(
  "/uploads/doctors",
  express.static(DOCTOR_UPLOAD_DIRECTORY, {
    dotfiles: "deny",
    index: false,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=86400");
    },
  })
);

const doctorImageMimes = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const doctorImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!doctorImageMimes[file.mimetype]) {
      const error = new Error("Choose a JPG, JPEG, PNG, or WEBP photo.");
      error.statusCode = 415;
      return callback(error);
    }

    callback(null, true);
  },
});

// ============================================================
// HELPER FUNCTIONS
// ============================================================

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const validateEmail = (email) =>
  typeof email === "string" &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

const validatePassword = (password) =>
  typeof password === "string" && password.length >= 6;

const isValidId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

const validateId = (req, res, next) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid ID format."
    });
  }

  next();
};

const pickSchemaFields = (Model, body, excludedFields = []) => {
  const result = {};

  for (const field of Object.keys(Model.schema.paths)) {
    if (
      !["_id", "__v", "createdAt", "updatedAt"].includes(field) &&
      !excludedFields.includes(field) &&
      body[field] !== undefined
    ) {
      result[field] = body[field];
    }
  }

  return result;
};

const requestError = (statusCode, message) =>
  Object.assign(new Error(message), { statusCode });

const parseDoctorFields = (body) => {
  const fields = pickSchemaFields(Doctor, body);

  ["languages", "skills", "symptoms"].forEach((field) => {
    if (typeof fields[field] !== "string") return;

    try {
      const parsed = JSON.parse(fields[field]);
      if (!Array.isArray(parsed) || parsed.some((value) => typeof value !== "string")) {
        throw new Error("Expected an array of strings.");
      }
      fields[field] = parsed;
    } catch {
      throw requestError(400, `The ${field} field must be a JSON array of strings.`);
    }
  });

  return fields;
};

const getDoctorImageType = (buffer) => {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", extension: ".jpg" };
  }

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return { mime: "image/png", extension: ".png" };
  }

  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { mime: "image/webp", extension: ".webp" };
  }

  return null;
};

const storeDoctorImage = async (file) => {
  const imageType = getDoctorImageType(file.buffer);
  if (!imageType || imageType.mime !== file.mimetype) {
    throw requestError(415, "The selected file is not a valid JPG, PNG, or WEBP image.");
  }

  await fs.mkdir(DOCTOR_UPLOAD_DIRECTORY, { recursive: true });
  const filename = `${crypto.randomBytes(16).toString("hex")}${imageType.extension}`;
  await fs.writeFile(path.join(DOCTOR_UPLOAD_DIRECTORY, filename), file.buffer, {
    flag: "wx",
    mode: 0o644,
  });

  return `${DOCTOR_UPLOAD_PATH}${filename}`;
};

const deleteDoctorImage = async (imagePath) => {
  if (typeof imagePath !== "string" || !imagePath.startsWith(DOCTOR_UPLOAD_PATH)) return;

  const filename = imagePath.slice(DOCTOR_UPLOAD_PATH.length);
  if (!/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(filename)) return;

  try {
    await fs.unlink(path.join(DOCTOR_UPLOAD_DIRECTORY, filename));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
};

const cleanupDoctorImage = async (imagePath) => {
  try {
    await deleteDoctorImage(imagePath);
  } catch (error) {
    console.error("Could not remove a doctor photo:", error.message);
  }
};

// ============================================================
// JWT GENERATION
// ============================================================

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      username: user.username,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

// ============================================================
// AUTOMATIC SUPER ADMIN CREATION
// ============================================================

const createSuperAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !validateEmail(email)) {
    throw new Error("A valid ADMIN_EMAIL is required.");
  }

  if (!password || password.length < 12) {
    throw new Error(
      "ADMIN_PASSWORD must contain at least 12 characters."
    );
  }

  let admin = await User.findOne({ email });

  const hashedPassword = await bcrypt.hash(
    password,
    BCRYPT_SALT_ROUNDS
  );

  if (admin) {
    // Keep the configured Super Admin account synchronized.
    admin.username = "David Luxx";
    admin.password = hashedPassword;
    admin.role = "admin";

    await admin.save();

    console.log("✅ Super Admin account synchronized.");
  } else {
    await User.create({
      username: "David Luxx",
      email,
      password: hashedPassword,
      role: "admin"
    });

    console.log("✅ Super Admin account created.");
  }
};

// ============================================================
// AUTHENTICATION MIDDLEWARE
// ============================================================

const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please login."
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    if (!decoded.id || !isValidId(decoded.id)) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token."
      });
    }

    req.user = decoded;
    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message:
        error.name === "TokenExpiredError"
          ? "Your session has expired. Please login again."
          : "Invalid token. Please login again."
    });
  }
};

// Verify admin using MongoDB
const verifyAdmin = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id).select("role");

  if (!user || user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin privileges required."
    });
  }

  next();
});

// ============================================================
// AUTH ROUTES
// ============================================================

// REGISTER PATIENT
// POST /api/auth/signup

app.post(
  "/api/auth/signup",
  asyncHandler(async (req, res) => {
    const { username, email, password } = req.body;

    if (
      typeof username !== "string" ||
      !username.trim() ||
      !email ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Username, email and password are required."
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address."
      });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 6 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered."
      });
    }

    const hashedPassword = await bcrypt.hash(
      password,
      BCRYPT_SALT_ROUNDS
    );

    const user = await User.create({
      username: username.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "patient"
    });

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: "Account created successfully.",
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  })
);

// LOGIN
// POST /api/auth/login

app.post(
  "/api/auth/login",
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const passwordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const token = generateToken(user);

    res.json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  })
);

// CURRENT USER
// GET /api/auth/me

app.get(
  "/api/auth/me",
  verifyToken,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    res.json({ success: true, user });
  })
);

// ============================================================
// USER MANAGEMENT - ADMIN
// ============================================================

// GET ALL USERS
// GET /api/users

app.get(
  "/api/users",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: users.length,
      users
    });
  })
);

// GET SINGLE USER
// GET /api/users/:id

app.get(
  "/api/users/:id",
  verifyToken,
  verifyAdmin,
  validateId,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    res.json({ success: true, user });
  })
);

// UPDATE USER
// PUT /api/users/:id

app.put(
  "/api/users/:id",
  verifyToken,
  verifyAdmin,
  validateId,
  asyncHandler(async (req, res) => {
    const { username, email, role } = req.body;
    const updates = {};

    if (username !== undefined) {
      if (typeof username !== "string" || !username.trim()) {
        return res.status(400).json({
          success: false,
          message: "Username cannot be empty."
        });
      }

      updates.username = username.trim();
    }

    if (email !== undefined) {
      if (!validateEmail(email)) {
        return res.status(400).json({
          success: false,
          message: "Invalid email address."
        });
      }

      updates.email = email.trim().toLowerCase();

      const duplicate = await User.findOne({
        email: updates.email,
        _id: { $ne: req.params.id }
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Email is already in use."
        });
      }
    }

    if (role !== undefined) {
      if (!["patient", "admin"].includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Invalid role."
        });
      }

      // Protect the configured Super Admin from demotion.
      if (
        updates.role === "patient" &&
        updates.email === process.env.ADMIN_EMAIL?.toLowerCase()
      ) {
        return res.status(403).json({
          success: false,
          message: "The Super Admin role cannot be removed."
        });
      }

      updates.role = role;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided."
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    res.json({
      success: true,
      message: "User updated successfully.",
      user
    });
  })
);

// DELETE USER
// DELETE /api/users/:id

app.delete(
  "/api/users/:id",
  verifyToken,
  verifyAdmin,
  validateId,
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own account."
      });
    }

    const target = await User.findById(req.params.id);

    if (!target) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    if (
      target.email === process.env.ADMIN_EMAIL?.trim().toLowerCase()
    ) {
      return res.status(403).json({
        success: false,
        message: "The Super Admin account cannot be deleted."
      });
    }

    await target.deleteOne();

    res.json({
      success: true,
      message: "User deleted successfully."
    });
  })
);

// ============================================================
// DOCTOR MANAGEMENT
// ============================================================

// GET ALL DOCTORS - PUBLIC
// GET /api/doctors

app.get(
  "/api/doctors",
  asyncHandler(async (req, res) => {
    const doctors = await Doctor.find().sort({ createdAt: -1 });

    res.json({
      success: true,
      count: doctors.length,
      doctors
    });
  })
);

// GET SINGLE DOCTOR - PUBLIC
// GET /api/doctors/:id

app.get(
  "/api/doctors/:id",
  validateId,
  asyncHandler(async (req, res) => {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found."
      });
    }

    res.json({ success: true, doctor });
  })
);

// CREATE DOCTOR - ADMIN
// POST /api/doctors

app.post(
  "/api/doctors",
  verifyToken,
  verifyAdmin,
  doctorImageUpload.single("photo"),
  asyncHandler(async (req, res) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: "A valid doctor profile is required."
      });
    }

    if (
      typeof req.body.name !== "string" ||
      !req.body.name.trim() ||
      typeof req.body.specialty !== "string" ||
      !req.body.specialty.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Doctor name and specialty are required."
      });
    }

    const doctorData = parseDoctorFields(req.body);
    if (req.body.removeImage === true || req.body.removeImage === "true") {
      doctorData.image = "";
    }

    if (doctorData.email && !validateEmail(doctorData.email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid doctor email address."
      });
    }

    if (
      doctorData.profileType === "verified" &&
      (typeof doctorData.verificationSource !== "string" ||
        !doctorData.verificationSource.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "A verification source is required for verified doctor profiles."
      });
    }

    const uploadedImagePath = req.file ? await storeDoctorImage(req.file) : "";
    if (uploadedImagePath) doctorData.image = uploadedImagePath;

    let doctor;
    try {
      doctor = await Doctor.create(doctorData);
    } catch (error) {
      if (uploadedImagePath) await cleanupDoctorImage(uploadedImagePath);
      throw error;
    }

    res.status(201).json({
      success: true,
      message: "Doctor created successfully.",
      doctor
    });
  })
);

// UPDATE DOCTOR - ADMIN
// PUT /api/doctors/:id

app.put(
  "/api/doctors/:id",
  verifyToken,
  verifyAdmin,
  validateId,
  doctorImageUpload.single("photo"),
  asyncHandler(async (req, res) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: "A valid doctor profile is required."
      });
    }

    const updates = parseDoctorFields(req.body);
    const removeImage = req.body.removeImage === true || req.body.removeImage === "true";

    if (!req.file && removeImage) updates.image = "";

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid doctor fields provided."
      });
    }

    const currentDoctor = await Doctor.findById(req.params.id);
    if (!currentDoctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found."
      });
    }

    const profileType = updates.profileType || currentDoctor.profileType;
    const verificationSource =
      updates.verificationSource ?? currentDoctor.verificationSource;

    if (updates.email && !validateEmail(updates.email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid doctor email address."
      });
    }

    if (
      profileType === "verified" &&
      (typeof verificationSource !== "string" || !verificationSource.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "A verification source is required for verified doctor profiles."
      });
    }

    const uploadedImagePath = req.file ? await storeDoctorImage(req.file) : "";
    if (uploadedImagePath) updates.image = uploadedImagePath;

    let doctor;
    try {
      doctor = await Doctor.findByIdAndUpdate(
        req.params.id,
        updates,
        { new: true, runValidators: true }
      );
    } catch (error) {
      if (uploadedImagePath) await cleanupDoctorImage(uploadedImagePath);
      throw error;
    }

    if (!doctor) {
      if (uploadedImagePath) await cleanupDoctorImage(uploadedImagePath);
      return res.status(404).json({
        success: false,
        message: "Doctor not found."
      });
    }

    if (currentDoctor.image !== doctor.image) {
      await cleanupDoctorImage(currentDoctor.image);
    }

    res.json({
      success: true,
      message: "Doctor updated successfully.",
      doctor
    });
  })
);

// DELETE DOCTOR - ADMIN
// DELETE /api/doctors/:id

app.delete(
  "/api/doctors/:id",
  verifyToken,
  verifyAdmin,
  validateId,
  asyncHandler(async (req, res) => {
    const doctor = await Doctor.findByIdAndDelete(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found."
      });
    }

    await cleanupDoctorImage(doctor.image);

    res.json({
      success: true,
      message: "Doctor deleted successfully."
    });
  })
);

// RECOMMEND DOCTORS
// POST /api/doctors/recommend

app.post(
  "/api/doctors/recommend",
  asyncHandler(async (req, res) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Please enter your symptoms."
      });
    }

    const { symptoms } = req.body;

    if (typeof symptoms !== "string" || !symptoms.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter your symptoms."
      });
    }

    const userSymptoms = symptoms
      .toLowerCase()
      .split(",")
      .map(item => item.trim())
      .filter(Boolean);

    const doctors = await Doctor.find();

    const recommendations = doctors
      .map(doctor => {
        let score = 0;
        const matchedSymptoms = [];

        const doctorSymptoms = Array.isArray(doctor.symptoms)
          ? doctor.symptoms
          : [];

        userSymptoms.forEach(userSymptom => {
          doctorSymptoms.forEach(doctorSymptom => {
            const stored = String(doctorSymptom).toLowerCase();

            if (
              stored.includes(userSymptom) ||
              userSymptom.includes(stored)
            ) {
              score++;
              matchedSymptoms.push(doctorSymptom);
            }
          });
        });

        return {
          doctor,
          score,
          matchedSymptoms: [...new Set(matchedSymptoms)]
        };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score);

    res.json({
      success: true,
      symptoms: userSymptoms,
      recommendations,
      message:
        recommendations.length === 0
          ? "No matching doctor found. Consider consulting a general physician."
          : undefined
    });
  })
);

// ============================================================
// APPOINTMENT MANAGEMENT
// ============================================================

// GET APPOINTMENTS
// ADMIN: All appointments
// PATIENT: Own appointments
// GET /api/appointments

app.get(
  "/api/appointments",
  verifyToken,
  asyncHandler(async (req, res) => {
    const currentUser = await User.findById(req.user.id).select("role");

    if (!currentUser) {
      return res.status(401).json({
        success: false,
        message: "User not found."
      });
    }

    let query = {};

    if (currentUser.role === "patient") {
      query.patientId = req.user.id;
    } else if (currentUser.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied."
      });
    }

    const appointments = await Appointment.find(query)
      .populate("doctorId")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: appointments.length,
      appointments
    });
  })
);

// GET SINGLE APPOINTMENT
// GET /api/appointments/:id

app.get(
  "/api/appointments/:id",
  verifyToken,
  validateId,
  asyncHandler(async (req, res) => {
    const appointment = await Appointment.findById(
      req.params.id
    ).populate("doctorId");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found."
      });
    }

    const currentUser = await User.findById(req.user.id).select("role");

    if (!currentUser) {
      return res.status(401).json({
        success: false,
        message: "User not found."
      });
    }

    if (
      currentUser.role === "patient" &&
      appointment.patientId?.toString() !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only view your own appointments."
      });
    }

    if (!["patient", "admin"].includes(currentUser.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied."
      });
    }

    res.json({ success: true, appointment });
  })
);

// CREATE APPOINTMENT
// POST /api/appointments

app.post(
  "/api/appointments",
  verifyToken,
  asyncHandler(async (req, res) => {
    const {
      patientName,
      email,
      phone,
      doctorId,
      appointmentDate,
      appointmentTime,
      consultationType = "Online",
      symptoms,
      reason,
      notes
    } = req.body;

    if (
      typeof patientName !== "string" ||
      !patientName.trim() ||
      !validateEmail(email) ||
      typeof phone !== "string" ||
      !/^\+?[0-9\s()-]{8,20}$/.test(phone.trim()) ||
      !doctorId ||
      !appointmentDate ||
      !appointmentTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid name, email, phone number, doctor, date and time."
      });
    }

    if (
      !isValidId(doctorId) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate) ||
      Number.isNaN(new Date(appointmentDate).getTime()) ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(appointmentTime) ||
      !["Online", "In-person"].includes(consultationType)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor, date, time or consultation type."
      });
    }

    const appointmentDay = new Date(`${appointmentDate}T00:00:00.000Z`);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (appointmentDay < today) {
      return res.status(400).json({
        success: false,
        message: "Appointment date cannot be in the past."
      });
    }

    const doctor = await Doctor.findById(doctorId);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Selected doctor does not exist."
      });
    }

    if (!doctor.available) {
      return res.status(409).json({
        success: false,
        message: "The selected doctor is not currently available."
      });
    }

    if (
      doctor.consultation !== "Online & In-person" &&
      doctor.consultation !== consultationType
    ) {
      return res.status(400).json({
        success: false,
        message: `This doctor does not offer ${consultationType.toLowerCase()} consultations.`
      });
    }

    const existingAppointment = await Appointment.findOne({
      doctorId,
      appointmentDate: appointmentDay,
      appointmentTime,
      status: { $in: ["pending", "confirmed"] }
    });

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message: "This doctor already has an appointment at that date and time."
      });
    }

    const appointment = await Appointment.create({
      patientName: patientName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      doctorId,
      appointmentDate: appointmentDay,
      appointmentTime,
      consultationType,
      symptoms,
      reason,
      notes,
      patientId: req.user.id
    });

    res.status(201).json({
      success: true,
      message: "Appointment booked successfully.",
      appointment
    });
  })
);

// UPDATE APPOINTMENT - ADMIN
// PUT /api/appointments/:id

app.put(
  "/api/appointments/:id",
  verifyToken,
  verifyAdmin,
  validateId,
  asyncHandler(async (req, res) => {
    const allowedFields = [
      "patientName",
      "email",
      "phone",
      "doctorId",
      "appointmentDate",
      "appointmentTime",
      "consultationType",
      "symptoms",
      "reason",
      "notes",
      "status"
    ];

    const updates = {};

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid appointment fields provided."
      });
    }

    if (updates.email && !validateEmail(updates.email)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address."
      });
    }

    if (updates.doctorId !== undefined) {
      if (!isValidId(updates.doctorId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid doctor ID."
        });
      }

      const doctor = await Doctor.findById(updates.doctorId);

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor not found."
        });
      }
    }

    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate("doctorId");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found."
      });
    }

    res.json({
      success: true,
      message: "Appointment updated successfully.",
      appointment
    });
  })
);

// UPDATE APPOINTMENT STATUS
// PATCH /api/appointments/:id/status

app.patch(
  "/api/appointments/:id/status",
  verifyToken,
  verifyAdmin,
  validateId,
  asyncHandler(async (req, res) => {
    const allowedStatuses = [
      "pending",
      "confirmed",
      "cancelled",
      "completed"
    ];

    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment status."
      });
    }

    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    ).populate("doctorId");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found."
      });
    }

    res.json({
      success: true,
      message: "Appointment status updated.",
      appointment
    });
  })
);

// DELETE APPOINTMENT - ADMIN
// DELETE /api/appointments/:id

app.delete(
  "/api/appointments/:id",
  verifyToken,
  verifyAdmin,
  validateId,
  asyncHandler(async (req, res) => {
    const appointment = await Appointment.findByIdAndDelete(
      req.params.id
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found."
      });
    }

    res.json({
      success: true,
      message: "Appointment deleted successfully."
    });
  })
);

// ============================================================
// MESSAGE MANAGEMENT
// ============================================================

// GET ALL MESSAGES - ADMIN
// GET /api/messages

app.get(
  "/api/messages",
  verifyToken,
  verifyAdmin,
  asyncHandler(async (req, res) => {
    const messages = await Message.find().sort({ createdAt: -1 });

    res.json({
      success: true,
      count: messages.length,
      messages
    });
  })
);

// GET SINGLE MESSAGE - ADMIN
// GET /api/messages/:id

app.get(
  "/api/messages/:id",
  verifyToken,
  verifyAdmin,
  validateId,
  asyncHandler(async (req, res) => {
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found."
      });
    }

    res.json({ success: true, message });
  })
);

// CREATE MESSAGE - PUBLIC
// POST /api/messages

app.post(
  "/api/messages",
  asyncHandler(async (req, res) => {
    const { name, email, message, subject } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      !email ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and message are required."
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address."
      });
    }

    const newMessage = await Message.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: typeof subject === "string" ? subject.trim() : "",
      message: message.trim()
    });

    res.status(201).json({
      success: true,
      message: "Message sent successfully.",
      data: newMessage
    });
  })
);

// UPDATE MESSAGE - ADMIN
// PUT /api/messages/:id

app.put(
  "/api/messages/:id",
  verifyToken,
  verifyAdmin,
  validateId,
  asyncHandler(async (req, res) => {
    const updates = {};

    ["status", "subject", "message", "reply", "repliedAt"].forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid message fields provided."
      });
    }

    const updatedMessage = await Message.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!updatedMessage) {
      return res.status(404).json({
        success: false,
        message: "Message not found."
      });
    }

    res.json({
      success: true,
      message: "Message updated successfully.",
      data: updatedMessage
    });
  })
);

// MARK MESSAGE AS READ - ADMIN
// PATCH /api/messages/:id/read

app.patch(
  "/api/messages/:id/read",
  verifyToken,
  verifyAdmin,
  validateId,
  asyncHandler(async (req, res) => {
    const message = await Message.findByIdAndUpdate(
      req.params.id,
      { status: "read" },
      { new: true, runValidators: true }
    );

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found."
      });
    }

    res.json({
      success: true,
      message: "Message marked as read.",
      data: message
    });
  })
);

// DELETE MESSAGE - ADMIN
// DELETE /api/messages/:id

app.delete(
  "/api/messages/:id",
  verifyToken,
  verifyAdmin,
  validateId,
  asyncHandler(async (req, res) => {
    const message = await Message.findByIdAndDelete(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found."
      });
    }

    res.json({
      success: true,
      message: "Message deleted successfully."
    });
  })
);

// ============================================================
// SYMPTOM ANALYSIS
// POST /api/symptoms/analyze
// Basic specialty matching, NOT medical diagnosis.
// ============================================================

app.post(
  "/api/symptoms/analyze",
  asyncHandler(async (req, res) => {
    const { symptom } = req.body;

    if (typeof symptom !== "string" || !symptom.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter your symptom."
      });
    }

    const symptomMap = {
      "chest pain": "Cardiology",
      chest: "Cardiology",
      heart: "Cardiology",
      palpitation: "Cardiology",
      hypertension: "Cardiology",

      headache: "Neurology",
      migraine: "Neurology",
      seizure: "Neurology",
      epilepsy: "Neurology",
      dizziness: "Neurology",

      pregnancy: "Obstetrics/Gynecology",
      pregnant: "Obstetrics/Gynecology",
      menstruation: "Obstetrics/Gynecology",
      period: "Obstetrics/Gynecology",
      fertility: "Obstetrics/Gynecology",

      "child fever": "Pediatrics",
      child: "Pediatrics",
      baby: "Pediatrics",
      infant: "Pediatrics",

      fracture: "Orthopedics",
      bone: "Orthopedics",
      joint: "Orthopedics",
      "back pain": "Orthopedics",
      back: "Orthopedics",

      "tooth pain": "Dentistry",
      tooth: "Dentistry",
      teeth: "Dentistry",
      dental: "Dentistry",

      anxiety: "Mental Health",
      depression: "Mental Health",
      stress: "Mental Health",
      insomnia: "Mental Health",

      skin: "Dermatology",
      rash: "Dermatology",
      acne: "Dermatology",
      itching: "Dermatology",

      stomach: "Gastroenterology",
      diarrhea: "Gastroenterology",
      constipation: "Gastroenterology",
      vomiting: "Gastroenterology",

      "eye pain": "Ophthalmology",
      eye: "Ophthalmology",
      vision: "Ophthalmology",

      ear: "ENT",
      nose: "ENT",
      throat: "ENT"
    };

    const userSymptom = symptom.trim().toLowerCase();

    const matchedKeyword = Object.keys(symptomMap)
      .sort((a, b) => b.length - a.length)
      .find(keyword => userSymptom.includes(keyword));

    const recommendedSpecialty = matchedKeyword
      ? symptomMap[matchedKeyword]
      : "General Medicine";

    const doctors = await Doctor.find({
      specialty: recommendedSpecialty
    });

    res.json({
      success: true,
      symptom: symptom.trim(),
      recommendedSpecialty,
      doctors,
      disclaimer:
        "This tool provides basic specialty suggestions only. It does not diagnose medical conditions. Seek professional medical care for medical concerns. For severe or emergency symptoms, seek urgent medical help."
    });
  })
);

// ============================================================
// USER PROFILE
// ============================================================

// GET PROFILE
// GET /api/profile

app.get(
  "/api/profile",
  verifyToken,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    res.json({ success: true, user });
  })
);

// UPDATE PROFILE
// PUT /api/profile

app.put(
  "/api/profile",
  verifyToken,
  asyncHandler(async (req, res) => {
    const { username, email } = req.body;
    const updates = {};

    if (username !== undefined) {
      if (typeof username !== "string" || !username.trim()) {
        return res.status(400).json({
          success: false,
          message: "Username cannot be empty."
        });
      }

      updates.username = username.trim();
    }

    if (email !== undefined) {
      if (!validateEmail(email)) {
        return res.status(400).json({
          success: false,
          message: "Invalid email address."
        });
      }

      updates.email = email.trim().toLowerCase();

      const duplicate = await User.findOne({
        email: updates.email,
        _id: { $ne: req.user.id }
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Email is already in use."
        });
      }

      // The configured Super Admin email cannot be changed here.
      if (
        updates.email === process.env.ADMIN_EMAIL?.trim().toLowerCase() &&
        req.user.email !== updates.email
      ) {
        return res.status(403).json({
          success: false,
          message: "This email is reserved for the Super Admin."
        });
      }

      if (
        req.user.email === process.env.ADMIN_EMAIL?.trim().toLowerCase() &&
        updates.email !== process.env.ADMIN_EMAIL.trim().toLowerCase()
      ) {
        return res.status(403).json({
          success: false,
          message: "The Super Admin email cannot be changed here."
        });
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No profile fields provided."
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    res.json({
      success: true,
      message: "Profile updated successfully.",
      user
    });
  })
);

// ============================================================
// API HOME / HEALTH CHECK
// GET /
// ============================================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "HealthMeet API is running.",
    version: "2.2.0",
    endpoints: {
      auth: [
        "POST /api/auth/signup",
        "POST /api/auth/login",
        "GET /api/auth/me"
      ],
      users: [
        "GET /api/users",
        "GET /api/users/:id",
        "PUT /api/users/:id",
        "DELETE /api/users/:id"
      ],
      doctors: [
        "GET /api/doctors",
        "GET /api/doctors/:id",
        "POST /api/doctors",
        "PUT /api/doctors/:id",
        "DELETE /api/doctors/:id",
        "POST /api/doctors/recommend"
      ],
      appointments: [
        "GET /api/appointments",
        "GET /api/appointments/:id",
        "POST /api/appointments",
        "PUT /api/appointments/:id",
        "PATCH /api/appointments/:id/status",
        "DELETE /api/appointments/:id"
      ],
      messages: [
        "GET /api/messages",
        "GET /api/messages/:id",
        "POST /api/messages",
        "PUT /api/messages/:id",
        "PATCH /api/messages/:id/read",
        "DELETE /api/messages/:id"
      ],
      symptoms: [
        "POST /api/symptoms/analyze"
      ],
      profile: [
        "GET /api/profile",
        "PUT /api/profile"
      ]
    }
  });
});

app.get("/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    success: connected,
    status: connected ? "ok" : "database_unavailable",
  });
});

// ============================================================
// NOT FOUND HANDLER
// ============================================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// ============================================================
// GLOBAL ERROR HANDLER
// ============================================================

app.use((err, req, res, next) => {
  console.error("Server error:", err);

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        success: false,
        message: "The doctor photo must be 5 MB or smaller."
      });
    }

    return res.status(400).json({
      success: false,
      message: "Upload one doctor photo using the photo field."
    });
  }

  if (err.statusCode === 415) {
    return res.status(415).json({
      success: false,
      message: err.message
    });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: Object.values(err.errors).map(item => item.message)
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid database value."
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A record with that value already exists."
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large."
    });
  }

  res.status(500).json({
    success: false,
    message: "Something went wrong. Please try again."
  });
});

// ============================================================
// DATABASE CONNECTION & SERVER START
// ============================================================

const startServer = async () => {
  try {
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });

    console.log("✅ MongoDB connected successfully");

    // Create or synchronize the configured Super Admin.
    await createSuperAdmin();

    const server = app.listen(PORT, () => {
      console.log("==================================");
      console.log("🚀 HEALTH MEET SERVER RUNNING");
      console.log(`🔗 API: http://localhost:${PORT}/`);
      console.log("👨‍💻 Super Admin configured ");
      console.log("==================================");
    });

    const shutdown = (signal) => {
      console.log(`${signal} received; closing the server.`);
      server.close((error) => {
        if (error) {
          console.error("Could not close the HTTP server cleanly:", error.message);
          process.exitCode = 1;
        }

        mongoose.disconnect().catch((disconnectError) => {
          console.error("Could not disconnect from MongoDB cleanly:", disconnectError.message);
          process.exitCode = 1;
        });
      });
    };

    process.once("SIGTERM", () => shutdown("SIGTERM"));
    process.once("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("❌ Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
