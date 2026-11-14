const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    specialty: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      validate: {
        validator: (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        message: "Please provide a valid doctor email address.",
      },
    },
    experience: {
      type: Number,
      default: 0,
    },
    qualifications: {
      type: String,
      default: "",
      trim: true,
    },
    education: {
      type: String,
      default: "",
    },
    availability: {
      type: String,
      default: "",
      trim: true,
    },
    languages: {
      type: [String],
      default: [],
    },
    location: {
      type: String,
      default: "",
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviews: {
      type: Number,
      default: 0,
    },
    about: {
      type: String,
      default: "",
    },
    image: {
      type: String,
      default: "",
    },
    skills: {
      type: [String],
      default: [],
    },
    symptoms: {
      type: [String],
      default: [],
    },
    available: {
      type: Boolean,
      default: true,
    },
    consultation: {
      type: String,
      enum: ["Online", "In-person", "Online & In-person"],
      default: "Online & In-person",
    },
    profileType: {
      type: String,
      enum: ["verified", "unverified", "demo"],
      default: "unverified",
    },
    verificationSource: {
      type: String,
      default: "",
      trim: true,
    },
    seedKey: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Doctor", doctorSchema);