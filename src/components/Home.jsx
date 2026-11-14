// src/components/Home.js
import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getDoctorImageUrl, getDoctors } from '../services/api';
import {
  FaUserMd,
  FaCalendarCheck,
  FaHeartbeat,
  FaShieldAlt,
  FaClock,
  FaStethoscope,
  FaArrowRight,
  FaCheckCircle,
  FaPhoneAlt,
  FaVideo,
  FaHospital,
  FaSpinner,
  FaHeadset,
  FaPaperPlane,
  FaTimes,
} from 'react-icons/fa';

const Home = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const successMessage = location.state?.successMessage;

  // State for real doctors data
  const [featuredDoctors, setFeaturedDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ================= AI ASSISTANT STATE =================
  const [aiOpen, setAiOpen] = useState(false);
  const [aiMessages, setAiMessages] = useState([
    {
      role: 'assistant',
      text:
        "Hi! 👋 I'm your Health-meet AI assistant. I can help you with doctors, appointments, services, online consultation, pricing, and general healthcare guidance. What would you like to know today?",
    },
  ]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const aiScrollRef = useRef(null);

  useEffect(() => {
    if (aiScrollRef.current) {
      aiScrollRef.current.scrollTop = aiScrollRef.current.scrollHeight;
    }
  }, [aiMessages, aiOpen]);

  // ================= RICH PATIENT KNOWLEDGE BASE =================
  // Edit / extend this list to teach the AI more about your project.
  const aiKnowledge = [
    // ---- Greetings / small talk ----
    {
      keywords: ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening', 'yo'],
      answer:
        "Hello! 😊 I'm here to help. You can ask me about doctors, booking, online consultation, pricing, specialties, or how to use Health-meet.",
    },
    {
      keywords: ['how are you', 'how do you do', "how's it going", 'whats up', "what's up"],
      answer:
        "I'm doing great and ready to help you! 😊 How can I support your health journey today?",
    },
    {
      keywords: ['thank', 'thanks', 'appreciate'],
      answer:
        "You're very welcome! 💚 Is there anything else I can help you with — doctors, appointments, or services?",
    },
    {
      keywords: ['bye', 'goodbye', 'see you', 'later'],
      answer:
        "Take care and stay healthy! 👋 Come back anytime you need healthcare support.",
    },
    {
      keywords: ['your name', 'who are you', 'what are you'],
      answer:
        "I'm the Health-meet AI assistant — a friendly guide that helps patients find doctors, book appointments, and understand our services. I'm not a doctor, but I can point you in the right direction.",
    },

    // ---- Booking / appointments ----
    {
      keywords: ['book', 'appointment', 'schedule', 'reserve', 'make appointment'],
      answer:
        "To book an appointment: tap 'Book Appointment' on the homepage or go to /bookappointment. Choose a doctor, pick a time, and confirm. If you're not logged in, you'll be asked to sign in first.",
    },
    {
      keywords: ['cancel', 'reschedule', 'change appointment', 'move appointment'],
      answer:
        "You can cancel or reschedule from your appointments page after logging in. If you need help, call our support line at +250 799 760 230.",
    },
    {
      keywords: ['confirm', 'confirmation', 'my appointment', 'appointment status'],
      answer:
        "After booking, you'll see a confirmation on screen and can review it in your appointments page. If you don't see it, please contact support at +250 799 760 230.",
    },
    {
      keywords: ['wait time', 'how long', 'waiting', 'delay'],
      answer:
        "Wait times depend on the doctor and whether it's an in-person or online visit. For real-time info, contact the doctor's profile or our support line at +250 799 760 230.",
    },
    {
      keywords: ['follow up', 'follow-up', 'next visit'],
      answer:
        "For follow-up visits, log in and book a new appointment with the same doctor from /bookappointment. You can mention it was a follow-up in the notes.",
    },

    // ---- Doctors ----
    {
      keywords: ['doctor', 'find doctor', 'specialist', 'physician', 'see a doctor'],
      answer:
        "You can browse all our doctors by tapping 'Find a Doctor' or visiting /doctors. You'll see their specialty, years of experience, rating, and availability.",
    },
    {
      keywords: ['best doctor', 'top doctor', 'recommend doctor', 'good doctor'],
      answer:
        "Our doctors are all qualified professionals. On the /doctors page you can sort by rating and experience to find the best fit for your needs.",
    },
    {
      keywords: ['specialty', 'specialties', 'departments', 'types of doctors'],
      answer:
        "We cover 15+ specialties including Cardiology, Pediatrics, OB/GYN, Neurology, Dermatology, and more. Visit /doctors to see the full list.",
    },
    {
      keywords: ['pediatric', 'child doctor', 'kids doctor', 'baby doctor'],
      answer:
        "For children, look for a Pediatrician on our /doctors page. For example, Dr. Amina Diallo is one of our pediatric specialists.",
    },
    {
      keywords: ['heart', 'cardio', 'cardiac'],
      answer:
        "For heart-related concerns, our Cardiologists can help. Browse /doctors and filter for Cardiology to book a consultation.",
    },
    {
      keywords: ['woman', 'women', 'pregnan', 'gyn', 'obgyn'],
      answer:
        "We have OB/GYN specialists who support women's health and pregnancy care. Visit /doctors to find and book with one.",
    },
    {
      keywords: ['skin', 'derma', 'rash', 'acne'],
      answer:
        "For skin concerns, look for a Dermatologist on our /doctors page. If you're unsure, book a Primary Care visit first for guidance.",
    },
    {
      keywords: ['mental', 'anxiety', 'depress', 'stress', 'psych'],
      answer:
        "Mental health matters 💚. We can connect you with appropriate professionals. Please browse /doctors or call support at +250 799 760 230 for guidance. If you're in crisis, contact local emergency services immediately.",
    },

    // ---- Services ----
    {
      keywords: ['service', 'services', 'offer', 'provide', 'what do you do'],
      answer:
        "Health-meet offers: Primary Care, Specialist Care, Online Consultation, Healthcare Support, Doctor Discovery, and Easy Appointments. Tap any service card on the homepage to explore.",
    },
    {
      keywords: ['online', 'video', 'virtual', 'remote', 'telemedicine', 'consultation online'],
      answer:
        "Yes! We support Online Consultation — talk with healthcare professionals from home. Book an appointment and choose the online option.",
    },
    {
      keywords: ['primary care', 'general doctor', 'checkup', 'check up'],
      answer:
        "Primary Care covers routine checkups, prevention, and general health support. Book a Primary Care visit via /bookappointment.",
    },

    // ---- Account / login ----
    {
      keywords: ['login', 'log in', 'sign in', 'signin', 'account', 'register', 'signup', 'sign up'],
      answer:
        "You can log in or create an account from the top navigation. An account is required to book appointments and view your history.",
    },
    {
      keywords: ['forgot password', 'reset password', 'cant login', "can't login"],
      answer:
        "If you can't log in, use 'Forgot Password' on the login page, or contact support at +250 799 760 230 for help.",
    },

    // ---- Pricing / payment ----
    {
      keywords: ['price', 'cost', 'fee', 'payment', 'pay', 'expensive', 'how much'],
      answer:
        "Pricing depends on the doctor and consultation type. Check the doctor's profile page for details, or call support at +250 799 760 230 for a quote.",
    },
    {
      keywords: ['insurance', 'covered', 'cover', 'mutuelle', 'rssb'],
      answer:
        "Insurance coverage varies by provider. Please contact our support team at +250 799 760 230 to confirm whether your insurance is accepted before booking.",
    },
    {
      keywords: ['refund', 'money back'],
      answer:
        "For refund questions, please contact support at +250 799 760 230 with your appointment details so we can assist you.",
    },

    // ---- Hours / location ----
    {
      keywords: ['hours', 'open', 'close', 'time', 'when are you open'],
      answer:
        "Health-meet is available 24/7 online for browsing and booking. Individual doctor availability is shown on their profile in /doctors.",
    },
    {
      keywords: ['location', 'where', 'address', 'clinic', 'hospital'],
      answer:
        "Many of our doctors offer online consultations, so location doesn't matter. In-person clinic addresses are shown on each doctor's profile page.",
    },

    // ---- Prescriptions / medical ----
    {
      keywords: ['prescription', 'medicine', 'medication', 'drug', 'pharmacy'],
      answer:
        "Prescriptions are only issued by licensed doctors after a consultation. Book an appointment first — the doctor will advise you properly. I can't recommend medications myself.",
    },
    {
      keywords: ['symptom', 'pain', 'fever', 'headache', 'sick', 'feel bad', 'not feeling well'],
      answer:
        "I'm sorry you're not feeling well 💚. I can't diagnose, but I can help you book a doctor quickly. Would you like to see a Primary Care doctor? You can also call +250 799 760 230 for guidance.",
    },
    {
      keywords: ['covid', 'flu', 'cold', 'cough'],
      answer:
        "For flu-like or COVID symptoms, book a Primary Care or Online Consultation so a doctor can assess you safely. If symptoms are severe, seek emergency care.",
    },
    {
      keywords: ['allergy', 'allergic'],
      answer:
        "For allergies, a Primary Care doctor or an Allergist can help. Browse /doctors to book a suitable specialist.",
    },
    {
      keywords: ['lab', 'test', 'blood test', 'results'],
      answer:
        "Lab tests are ordered by doctors after a consultation. Results are shared through your doctor — book an appointment to get started.",
    },

    // ---- Emergency / safety ----
    {
      keywords: ['emergency', 'urgent', 'critical', 'chest pain', 'can\'t breathe', 'bleeding'],
      answer:
        "⚠️ If this is a medical emergency (chest pain, trouble breathing, heavy bleeding), please call your local emergency number immediately. Health-meet is not an emergency service.",
    },

    // ---- Contact ----
    {
      keywords: ['contact', 'phone', 'call', 'support', 'help', 'number'],
      answer:
        "Need help? 📞 Call us at +250 799 760 230, or visit the Contact page from the navigation menu.",
    },
  ];

  const getAiReply = (userText) => {
    const text = userText.toLowerCase();
    // Find the best match — first keyword hit wins
    for (const item of aiKnowledge) {
      if (item.keywords.some((k) => text.includes(k))) return item.answer;
    }
    // Smart fallback — still helpful, never dead-end
    return "I want to make sure I give you the right info 💚. I can help with: doctors, booking appointments, online consultation, services, pricing, insurance, or account issues. Could you rephrase, or call our support at +250 799 760 230 for anything urgent?";
  };

  const handleAiSend = () => {
    const trimmed = aiInput.trim();
    if (!trimmed || aiLoading) return;

    setAiMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setAiInput('');
    setAiLoading(true);

    setTimeout(() => {
      const reply = getAiReply(trimmed);
      setAiMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
      setAiLoading(false);
    }, 600);
  };

  const handleAiKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAiSend();
    }
  };
  // ================= END AI ASSISTANT STATE =================

  // Fetch doctors on component mount
  useEffect(() => {
    fetchFeaturedDoctors();
  }, []);

  const fetchFeaturedDoctors = async () => {
    try {
      const response = await getDoctors();
      const doctors = response.data.doctors || [];
      setFeaturedDoctors(doctors.slice(0, 3));
    } catch (err) {
      console.error('Error fetching doctors:', err);
      setError('Failed to load featured doctors');
      setFeaturedDoctors(getFallbackDoctors());
    } finally {
      setLoading(false);
    }
  };

  const getFallbackDoctors = () => {
    return [
      {
        _id: '1',
        name: 'Dr. Amina Diallo',
        specialty: 'Pediatrician',
        experience: 12,
        rating: 4.9,
        image:
          'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=600&q=80',
        available: true,
      },
      {
        _id: '2',
        name: 'Dr. Kwame Nkrumah',
        specialty: 'Cardiologist',
        experience: 15,
        rating: 4.8,
        image:
          'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=600&q=80',
        available: true,
      },
      {
        _id: '3',
        name: 'Dr. Ngozi Okonjo',
        specialty: 'OB/GYN Specialist',
        experience: 18,
        rating: 4.9,
        image:
          'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80',
        available: true,
      },
    ];
  };

  const services = [
    {
      icon: <FaStethoscope />,
      title: 'Primary Care',
      description:
        'Professional health assessments, routine checkups, prevention and ongoing healthcare support.',
      path: '/doctors',
    },
    {
      icon: <FaHeartbeat />,
      title: 'Specialist Care',
      description:
        'Connect with qualified specialists across cardiology, neurology, pediatrics and more.',
      path: '/doctors',
    },
    {
      icon: <FaVideo />,
      title: 'Online Consultation',
      description:
        'Talk with healthcare professionals remotely from wherever you are.',
      path: '/bookappointment',
    },
    {
      icon: <FaHospital />,
      title: 'Healthcare Support',
      description:
        'Get guidance and support for your healthcare needs through our platform.',
      path: '/contact',
    },
    {
      icon: <FaUserMd />,
      title: 'Find a Doctor',
      description:
        'Explore doctors by specialty, experience, location and professional expertise.',
      path: '/doctors',
    },
    {
      icon: <FaCalendarCheck />,
      title: 'Easy Appointments',
      description:
        'Request an appointment with your preferred healthcare professional quickly.',
      path: '/bookappointment',
    },
  ];

  const isAuthenticated = () => {
    return !!localStorage.getItem('token');
  };

  const handleBookAppointment = () => {
    if (isAuthenticated()) {
      navigate('/bookappointment');
    } else {
      navigate('/login', { state: { from: '/bookappointment' } });
    }
  };

  const handleFindDoctor = () => {
    navigate('/doctors');
  };

  return (
    <div className="min-h-screen bg-white">

      {/* Success Message */}
      {successMessage && (
        <div className="fixed top-24 right-5 z-50 bg-green-600 text-white px-6 py-4 rounded-xl shadow-xl animate-fade-in">
          <div className="flex items-center gap-3">
            <FaCheckCircle className="text-xl" />
            <span>{successMessage}</span>
          </div>
        </div>
      )}

      {/* ================= HERO ================= */}
      <section className="relative min-h-[650px] lg:min-h-[760px] flex items-center overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=2070&q=85')",
          }}
        />
        <div className="absolute inset-0 bg-gray-950/65" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-6 lg:px-8 py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 text-green-200 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <FaHeartbeat />
              Trusted Healthcare Platform
            </div>

            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-tight mb-6">
              Better Healthcare.
              <span className="block text-green-400">
                Better Connection.
              </span>
            </h1>

            <p className="text-lg md:text-xl text-gray-200 leading-relaxed max-w-2xl mb-10">
              Health-meet helps you connect with healthcare professionals,
              discover trusted doctors and request appointments with ease.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={handleBookAppointment}
                className="flex items-center justify-center gap-3 bg-green-600 hover:bg-green-500 text-white px-7 py-4 rounded-xl font-semibold transition-all duration-300 hover:-translate-y-1 shadow-xl"
              >
                <FaCalendarCheck />
                Book Appointment
              </button>

              <button
                onClick={handleFindDoctor}
                className="flex items-center justify-center gap-3 bg-white/10 backdrop-blur-md border border-white/40 hover:bg-white hover:text-gray-900 text-white px-7 py-4 rounded-xl font-semibold transition-all duration-300"
              >
                <FaUserMd />
                Find a Doctor
              </button>
            </div>

            <div className="flex flex-wrap gap-8 mt-12 text-white">
              <div>
                <p className="text-3xl font-bold">100+</p>
                <p className="text-sm text-gray-300">Healthcare Professionals</p>
              </div>
              <div>
                <p className="text-3xl font-bold">1K+</p>
                <p className="text-sm text-gray-300">Patients Supported</p>
              </div>
              <div>
                <p className="text-3xl font-bold">24/7</p>
                <p className="text-sm text-gray-300">Healthcare Access</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= INTRO ================= */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-green-600 font-semibold text-sm uppercase tracking-wider">
              Healthcare Made Simple
            </span>
            <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mt-3 mb-5">
              Everything You Need for Your Health
            </h2>
            <p className="text-gray-600 text-lg leading-relaxed">
              From discovering healthcare professionals to requesting
              appointments, Health-meet brings essential healthcare services
              together in one convenient platform.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service, index) => (
              <div
                key={index}
                className="group bg-white border border-gray-100 rounded-2xl p-7 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer"
                onClick={() => navigate(service.path)}
              >
                <div className="w-14 h-14 bg-green-50 text-green-600 rounded-xl flex items-center justify-center text-2xl mb-5 group-hover:bg-green-600 group-hover:text-white transition">
                  {service.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  {service.title}
                </h3>
                <p className="text-gray-600 leading-6">{service.description}</p>
                <button className="mt-5 flex items-center gap-2 text-green-600 font-semibold text-sm hover:gap-3 transition-all">
                  Learn More
                  <FaArrowRight />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= STATS ================= */}
      <section className="bg-green-700 py-14">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center text-white">
            <div>
              <FaUserMd className="mx-auto text-3xl mb-3 text-green-200" />
              <h3 className="text-3xl font-bold">100+</h3>
              <p className="text-green-100 mt-1">Doctors</p>
            </div>
            <div>
              <FaCalendarCheck className="mx-auto text-3xl mb-3 text-green-200" />
              <h3 className="text-3xl font-bold">1K+</h3>
              <p className="text-green-100 mt-1">Appointments</p>
            </div>
            <div>
              <FaHeartbeat className="mx-auto text-3xl mb-3 text-green-200" />
              <h3 className="text-3xl font-bold">15+</h3>
              <p className="text-green-100 mt-1">Specialties</p>
            </div>
            <div>
              <FaShieldAlt className="mx-auto text-3xl mb-3 text-green-200" />
              <h3 className="text-3xl font-bold">100%</h3>
              <p className="text-green-100 mt-1">Patient Focused</p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= WHY HEALTH MEET ================= */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-14 items-center">
            <div>
              <span className="text-green-600 font-semibold uppercase tracking-wider text-sm">
                Why Health-meet?
              </span>
              <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mt-3 mb-6">
                Healthcare Designed Around You
              </h2>
              <p className="text-gray-600 text-lg leading-7 mb-8">
                We believe accessing healthcare should be simple,
                convenient and patient-focused.
              </p>

              <div className="space-y-6">
                {[
                  {
                    icon: <FaUserMd />,
                    title: 'Trusted Professionals',
                    text: 'Discover healthcare professionals with different specialties and experience.',
                  },
                  {
                    icon: <FaClock />,
                    title: 'Convenient Access',
                    text: 'Find healthcare information and request appointments without unnecessary complexity.',
                  },
                  {
                    icon: <FaShieldAlt />,
                    title: 'Privacy Focused',
                    text: 'We aim to provide a secure and confidential healthcare experience.',
                  },
                  {
                    icon: <FaHeartbeat />,
                    title: 'Patient First',
                    text: 'Our platform is designed around making healthcare easier for patients.',
                  },
                ].map((item, index) => (
                  <div key={index} className="flex gap-4">
                    <div className="w-11 h-11 flex-shrink-0 rounded-xl bg-green-100 text-green-600 flex items-center justify-center">
                      {item.icon}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 mb-1">
                        {item.title}
                      </h3>
                      <p className="text-gray-600 text-sm leading-6">
                        {item.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => navigate('/doctors')}
                className="mt-8 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl font-semibold transition"
              >
                Explore Our Services
              </button>
            </div>

            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=1200&q=85"
                alt="Healthcare professional with patient"
                className="w-full h-[500px] object-cover rounded-3xl shadow-2xl"
              />
              <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl shadow-xl p-5 max-w-xs hidden md:block">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <FaCheckCircle className="text-green-600 text-2xl" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">Patient Focused</p>
                    <p className="text-sm text-gray-500">
                      Healthcare made easier
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FEATURED DOCTORS ================= */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-12">
            <div>
              <span className="text-green-600 font-semibold uppercase tracking-wider text-sm">
                Our Professionals
              </span>
              <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mt-3">
                Meet Our Doctors
              </h2>
              <p className="text-gray-600 mt-4 max-w-2xl">
                Connect with healthcare professionals across different
                medical specialties.
              </p>
            </div>
            <button
              onClick={() => navigate('/doctors')}
              className="flex items-center gap-2 text-green-600 font-semibold hover:gap-3 transition-all"
            >
              View All Doctors
              <FaArrowRight />
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-12">
              <FaSpinner className="text-4xl text-green-600 animate-spin" />
              <span className="ml-3 text-gray-600">Loading doctors...</span>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
              {featuredDoctors.map((doctor) => (
                <div
                  key={doctor._id}
                  className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300"
                >
                  <div className="relative h-72 overflow-hidden">
                    <img
                      src={
                        getDoctorImageUrl(doctor.image) ||
                        'https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=600&q=80'
                      }
                      alt={doctor.name}
                      className="w-full h-full object-cover hover:scale-105 transition duration-500"
                    />
                    <div className="absolute top-4 right-4 bg-white px-3 py-1.5 rounded-full text-sm font-semibold text-gray-800 shadow">
                      ⭐ {doctor.rating || '4.5'}
                    </div>
                    {doctor.available !== undefined && (
                      <div
                        className={`absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-semibold ${
                          doctor.available
                            ? 'bg-green-500 text-white'
                            : 'bg-gray-700 text-white'
                        }`}
                      >
                        {doctor.available ? 'Available' : 'Unavailable'}
                      </div>
                    )}
                  </div>

                  <div className="p-6">
                    <h3 className="text-xl font-bold text-gray-900">
                      {doctor.name}
                    </h3>
                    <p className="text-green-600 font-semibold mt-1">
                      {doctor.specialty}
                    </p>
                    {doctor.experience > 0 && (
                      <p className="text-gray-500 text-sm mt-2">
                        {doctor.experience}+ years experience
                      </p>
                    )}
                    <button
                      onClick={() => navigate('/doctors')}
                      className="w-full mt-5 border border-green-600 text-green-600 hover:bg-green-600 hover:text-white py-3 rounded-xl font-semibold transition"
                    >
                      View Profile
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="text-center py-6 text-gray-500">
              <p>
                Unable to load featured doctors. Please visit the doctors page.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ================= TESTIMONIALS ================= */}
      <section className="py-20 bg-green-50">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-green-600 font-semibold uppercase text-sm tracking-wider">
              Patient Experiences
            </span>
            <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mt-3">
              What Patients Say
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[
              {
                name: 'Sarah Johnson',
                role: 'Patient',
                quote:
                  'Health-meet made finding the right healthcare professional simple and convenient.',
                rating: 5,
              },
              {
                name: 'Michael Chen',
                role: 'Parent',
                quote:
                  'The platform is easy to use and the appointment process was very smooth.',
                rating: 5,
              },
              {
                name: 'David Rodriguez',
                role: 'Patient',
                quote:
                  'I love having access to healthcare information and professionals in one place.',
                rating: 5,
              },
            ].map((testimonial, index) => (
              <div key={index} className="bg-white rounded-2xl p-7 shadow-sm">
                <div className="flex gap-1 mb-5">
                  {[...Array(5)].map((_, i) => (
                    <span
                      key={i}
                      className={
                        i < testimonial.rating
                          ? 'text-yellow-400'
                          : 'text-gray-300'
                      }
                    >
                      ★
                    </span>
                  ))}
                </div>
                <p className="text-gray-600 leading-7 italic mb-6">
                  "{testimonial.quote}"
                </p>
                <div>
                  <h3 className="font-bold text-gray-900">
                    {testimonial.name}
                  </h3>
                  <p className="text-sm text-green-600">{testimonial.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="py-20 bg-green-600">
        <div className="max-w-5xl mx-auto px-6 text-center text-white">
          <div className="w-16 h-16 mx-auto bg-white/10 rounded-2xl flex items-center justify-center mb-6">
            <FaHeartbeat className="text-3xl" />
          </div>
          <h2 className="text-3xl md:text-5xl font-bold mb-5">
            Your Health Matters
          </h2>
          <p className="text-lg md:text-xl text-green-50 max-w-2xl mx-auto mb-9 leading-7">
            Take the next step toward better healthcare. Find a doctor
            or request an appointment through Health-meet.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button
              onClick={handleBookAppointment}
              className="bg-white text-green-700 hover:bg-gray-100 px-7 py-4 rounded-xl font-bold transition shadow-lg"
            >
              Book an Appointment
            </button>
            <button
              onClick={handleFindDoctor}
              className="border-2 border-white text-white hover:bg-white hover:text-green-700 px-7 py-4 rounded-xl font-bold transition"
            >
              Find a Doctor
            </button>
          </div>
          <div className="flex justify-center items-center gap-2 mt-8 text-green-100">
            <FaPhoneAlt />
            <span>Need help? +250 799 760 230</span>
          </div>
        </div>
      </section>

      {/* ================= AI ASSISTANT ================= */}
      {!aiOpen && (
        <button
          onClick={() => setAiOpen(true)}
          className="fixed bottom-6 right-6 z-50 bg-green-600 hover:bg-green-700 text-white pl-4 pr-5 h-16 rounded-full shadow-2xl flex items-center justify-center gap-2 text-lg font-bold transition-all hover:scale-105"
          aria-label="Open AI Assistant"
        >
          <FaHeadset className="text-2xl" />
          <span>AI</span>
        </button>
      )}

      {aiOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[92vw] sm:w-[380px] h-[520px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-200">
          {/* Header */}
          <div className="bg-green-600 text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FaHeadset className="text-xl" />
              <div>
                <p className="font-bold text-sm">Health-meet AI</p>
                <p className="text-xs text-green-100">
                  Your patient assistant
                </p>
              </div>
            </div>
            <button
              onClick={() => setAiOpen(false)}
              className="hover:bg-green-700 p-2 rounded-lg transition"
              aria-label="Close"
            >
              <FaTimes />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={aiScrollRef}
            className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-gray-50"
          >
            {aiMessages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-6 whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-green-600 text-white rounded-br-sm'
                      : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {aiLoading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-200 px-4 py-2.5 rounded-2xl rounded-bl-sm flex items-center gap-2 text-gray-500 text-sm">
                  <FaSpinner className="animate-spin" /> Thinking...
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t border-gray-200 p-3 flex items-center gap-2 bg-white">
            <input
              type="text"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              onKeyPress={handleAiKeyPress}
              placeholder="Ask me anything..."
              className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
            <button
              onClick={handleAiSend}
              disabled={aiLoading || !aiInput.trim()}
              className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white w-11 h-11 rounded-xl flex items-center justify-center transition"
              aria-label="Send"
            >
              <FaPaperPlane />
            </button>
          </div>
        </div>
      )}
      {/* ================= END AI ASSISTANT ================= */}

    </div>
  );
};

export default Home;