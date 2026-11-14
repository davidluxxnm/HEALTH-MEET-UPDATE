require("dotenv").config();

const mongoose = require("mongoose");
const Doctor = require("../Models/Doctor");

const demoDoctors = [
  {
    seedKey: "health-meet-demo-aline-uwimana",
    name: "Dr. Aline Uwimana",
    specialty: "Cardiologist",
    email: "aline.uwimana.demo@example.test",
    experience: 12,
    qualifications: "Sample MD and cardiology fellowship credentials (demo only)",
    education: "Sample medical education profile; not verified",
    availability: "Monday-Friday, 09:00-17:00 CAT (sample schedule)",
    languages: ["Kinyarwanda", "English", "French"],
    location: "Kigali, Rwanda (demo profile)",
    about:
      "Demo profile only—not a real or verified practitioner. This sample biography describes a fictional cardiology profile focused on preventive heart health and patient education.",
    image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=900&q=80",
    skills: ["Cardiology (sample)"],
    symptoms: [],
    available: true,
    consultation: "Online & In-person",
    profileType: "demo",
    verificationSource: "Demo profile; qualifications and identity are fictional. Image is Unsplash stock photography, not a portrait of this profile.",
  },
  {
    seedKey: "health-meet-demo-emmanuel-nkurunziza",
    name: "Dr. Emmanuel Nkurunziza",
    specialty: "General Practitioner",
    email: "emmanuel.nkurunziza.demo@example.test",
    experience: 10,
    qualifications: "Sample MD and primary care credentials (demo only)",
    education: "Sample medical education profile; not verified",
    availability: "Monday-Saturday, 08:00-16:00 CAT (sample schedule)",
    languages: ["Kinyarwanda", "English", "French"],
    location: "Kigali, Rwanda (demo profile)",
    about:
      "Demo profile only—not a real or verified practitioner. This fictional sample profile emphasizes routine checkups, preventive care and coordination of general health needs.",
    image: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=900&q=80",
    skills: ["Primary care (sample)"],
    symptoms: [],
    available: true,
    consultation: "Online & In-person",
    profileType: "demo",
    verificationSource: "Demo profile; qualifications and identity are fictional. Image is Unsplash stock photography, not a portrait of this profile.",
  },
  {
    seedKey: "health-meet-demo-grace-mukamana",
    name: "Dr. Grace Mukamana",
    specialty: "Pediatrician",
    email: "grace.mukamana.demo@example.test",
    experience: 9,
    qualifications: "Sample MD and pediatric care credentials (demo only)",
    education: "Sample medical education profile; not verified",
    availability: "Monday-Friday, 08:30-16:30 CAT (sample schedule)",
    languages: ["Kinyarwanda", "English"],
    location: "Kigali, Rwanda (demo profile)",
    about:
      "Demo profile only—not a real or verified practitioner. This fictional sample biography highlights child wellness, developmental support and family-centered care.",
    image: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=900&q=80",
    skills: ["Pediatrics (sample)"],
    symptoms: [],
    available: true,
    consultation: "Online & In-person",
    profileType: "demo",
    verificationSource: "Demo profile; qualifications and identity are fictional. Image is Unsplash stock photography, not a portrait of this profile.",
  },
  {
    seedKey: "health-meet-demo-samuel-okafor",
    name: "Dr. Samuel Okafor",
    specialty: "Neurologist",
    email: "samuel.okafor.demo@example.test",
    experience: 14,
    qualifications: "Sample MD and neurology credentials (demo only)",
    education: "Sample medical education profile; not verified",
    availability: "Tuesday-Saturday, 09:00-17:00 CAT (sample schedule)",
    languages: ["English", "Igbo", "French"],
    location: "Kigali, Rwanda (demo profile)",
    about:
      "Demo profile only—not a real or verified practitioner. This fictional sample profile focuses on neurological health education and coordinated specialist care.",
    image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=900&q=80",
    skills: ["Neurology (sample)"],
    symptoms: [],
    available: true,
    consultation: "Online & In-person",
    profileType: "demo",
    verificationSource: "Demo profile; qualifications and identity are fictional. Image is Unsplash stock photography, not a portrait of this profile.",
  },
  {
    seedKey: "health-meet-demo-fatima-diallo",
    name: "Dr. Fatima Diallo",
    specialty: "Dermatologist",
    email: "fatima.diallo.demo@example.test",
    experience: 11,
    qualifications: "Sample MD and dermatology credentials (demo only)",
    education: "Sample medical education profile; not verified",
    availability: "Monday-Friday, 09:00-17:00 CAT (sample schedule)",
    languages: ["French", "English", "Wolof"],
    location: "Kigali, Rwanda (demo profile)",
    about:
      "Demo profile only—not a real or verified practitioner. This fictional sample biography describes a dermatology practice centered on skin health education and patient support.",
    image: "https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=900&q=80",
    skills: ["Dermatology (sample)"],
    symptoms: [],
    available: true,
    consultation: "Online & In-person",
    profileType: "demo",
    verificationSource: "Demo profile; qualifications and identity are fictional. Image is Unsplash stock photography, not a portrait of this profile.",
  },
];

async function seedDemoDoctors() {
  await mongoose.connect(
    process.env.MONGO_URI || "mongodb://127.0.0.1:27017/healthmeet"
  );

  for (const { seedKey, ...profile } of demoDoctors) {
    await Doctor.findOneAndUpdate(
      { seedKey },
      { $set: profile, $setOnInsert: { seedKey } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }

  console.log(`Seeded ${demoDoctors.length} demo doctor profiles.`);
}

seedDemoDoctors()
  .catch((error) => {
    console.error("Failed to seed demo doctors:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
