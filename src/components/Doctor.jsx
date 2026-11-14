// src/components/Doctor.js
import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getDoctorById, getDoctorImageUrl, getDoctors } from '../services/api';
import {
  FaSearch,
  FaStar,
  FaMapMarkerAlt,
  FaGraduationCap,
  FaLanguage,
  FaCalendarCheck,
  FaVideo,
  FaTimes,
  FaUserMd,
  FaCheckCircle,
  FaSpinner,
} from 'react-icons/fa';

const Doctor = () => {
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');
  
  // State for real data from backend
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');

  const navigate = useNavigate();
  const { id } = useParams();

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getDoctors();
      const doctorsData = response.data?.doctors;
      if (!Array.isArray(doctorsData)) {
        throw new Error('The doctors API returned an unexpected response.');
      }
      setDoctors(doctorsData);
    } catch (err) {
      console.error('Error fetching doctors:', err);
      setError(
        err.response?.data?.message ||
        'Failed to load doctors. Please refresh the page.'
      );
      // Set empty array to avoid breaking the UI
      setDoctors([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  useEffect(() => {
    if (!id) {
      setSelectedDoctor(null);
      setProfileError('');
      setProfileLoading(false);
      return undefined;
    }

    let cancelled = false;
    setSelectedDoctor(null);
    setProfileLoading(true);
    setProfileError('');

    getDoctorById(id)
      .then((response) => {
        if (!response.data?.doctor) {
          throw new Error('The doctor profile could not be found.');
        }
        if (!cancelled) setSelectedDoctor(response.data.doctor);
      })
      .catch((err) => {
        if (!cancelled) {
          setProfileError(
            err.response?.data?.message || 'Unable to load this doctor profile.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Get unique specialties from real data
  const specialties = useMemo(() => {
    const allSpecialties = doctors.map((doctor) => doctor.specialty);
    return ['All', ...new Set(allSpecialties)];
  }, [doctors]);

  // Filter doctors based on search and specialty
  const filteredDoctors = useMemo(() => {
    return doctors.filter((doctor) => {
      const matchesSearch =
        doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doctor.specialty.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (doctor.skills && doctor.skills.some((skill) =>
          skill.toLowerCase().includes(searchTerm.toLowerCase())
        ));

      const matchesSpecialty =
        selectedSpecialty === 'All' ||
        doctor.specialty === selectedSpecialty;

      return matchesSearch && matchesSpecialty;
    });
  }, [doctors, searchTerm, selectedSpecialty]);

  // Handle booking appointment
  const handleBookAppointment = (doctor) => {
    // Pass doctor data to appointment form via state
    navigate('/bookappointment', { 
      state: { 
        doctorId: doctor._id,
        doctorName: doctor.name,
        doctorSpecialty: doctor.specialty 
      } 
    });
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="text-5xl text-green-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Loading doctors...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6 bg-white rounded-xl shadow-lg">
          <div className="text-5xl mb-4">😷</div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">Oops! Something went wrong</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchDoctors}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Hero */}
      <section className="bg-gradient-to-br from-green-700 via-green-600 to-emerald-500 text-white">
        <div className="max-w-7xl mx-auto px-6 py-16 md:py-20">

          <div className="max-w-3xl mx-auto text-center">

            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/15 mb-6">
              <FaUserMd className="text-3xl" />
            </div>

            <h1 className="text-4xl md:text-5xl font-bold mb-5">
              Find Your Doctor
            </h1>

            <p className="text-lg text-green-50 leading-relaxed">
              Connect with qualified healthcare professionals and book a
              consultation that works for you.
            </p>

          </div>

        </div>
      </section>

      {/* Search + Filters */}
      <section className="max-w-7xl mx-auto px-6 -mt-7 relative z-10">

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-5">

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* Search */}
            <div className="relative">

              <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

              <input
                type="text"
                placeholder="Search doctor or specialty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-300 outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100"
              />

            </div>

            {/* Specialty */}
            <select
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 bg-white outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100"
            >
              {specialties.map((specialty) => (
                <option key={specialty} value={specialty}>
                  {specialty}
                </option>
              ))}
            </select>

          </div>

        </div>

      </section>

      {/* Doctors */}
      <main className="max-w-7xl mx-auto px-6 py-12">

        <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-8">

          <div>
            <span className="text-green-600 font-semibold text-sm uppercase tracking-wide">
              Healthcare Professionals
            </span>

            <h2 className="text-3xl font-bold text-gray-900 mt-2">
              Our Specialist Doctors
            </h2>

            <p className="text-gray-500 mt-2">
              {filteredDoctors.length} doctor{filteredDoctors.length !== 1 ? 's' : ''} available
            </p>
          </div>

        </div>

        {filteredDoctors.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">

            {filteredDoctors.map((doctor) => (

              <div
                key={doctor._id}
                className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden hover:shadow-xl transition duration-300"
              >

                <div className="flex flex-col sm:flex-row">

                  {/* Image */}
                  <div className="relative sm:w-2/5 h-72 sm:h-auto">

                    <img
                      src={getDoctorImageUrl(doctor.image) || 'https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=600&q=80'}
                      alt={doctor.profileType === 'demo' ? 'Stock healthcare image for a demo profile, not a doctor portrait' : doctor.name}
                      className="w-full h-full object-cover"
                    />

                    <div
                      className={`absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${
                        doctor.available
                          ? 'bg-green-500 text-white'
                          : 'bg-gray-700 text-white'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          doctor.available
                            ? 'bg-white'
                            : 'bg-gray-300'
                        }`}
                      />

                      {doctor.available ? 'Available' : 'Unavailable'}
                    </div>

                  </div>

                  {/* Content */}
                  <div className="flex-1 p-6">

                    <div className="flex justify-between gap-3">

                      <div>
                        <h3 className="text-xl font-bold text-gray-900">
                          {doctor.name}
                        </h3>

                        <p className="text-green-600 font-semibold mt-1">
                          {doctor.specialty}
                        </p>
                        <p className={`mt-2 text-xs font-semibold ${doctor.profileType === 'demo' ? 'text-amber-700' : 'text-gray-500'}`}>
                          {doctor.profileType === 'demo'
                            ? 'DEMO PROFILE — not a real clinician'
                            : doctor.profileType === 'verified' && doctor.verificationSource
                              ? 'Professional information source provided'
                              : 'Professional credentials not verified'}
                        </p>
                      </div>

                      {doctor.experience > 0 && (
                        <span className="flex-shrink-0 bg-green-50 text-green-700 px-2.5 py-1 rounded-full text-xs font-semibold h-fit">
                          {doctor.experience} yrs
                        </span>
                      )}

                    </div>

                    {/* Rating */}
                    {doctor.profileType === 'verified' &&
                      doctor.verificationSource &&
                      doctor.rating > 0 && (
                      <div className="flex items-center gap-2 mt-3">

                        <div className="flex gap-0.5">
                          {[...Array(5)].map((_, index) => (
                            <FaStar
                              key={index}
                              className={`text-sm ${
                                index < Math.round(doctor.rating)
                                  ? 'text-yellow-400'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>

                        <span className="text-sm font-semibold text-gray-700">
                          {doctor.rating}
                        </span>

                        {doctor.reviews > 0 && (
                          <span className="text-sm text-gray-400">
                            ({doctor.reviews} reviews)
                          </span>
                        )}

                      </div>
                    )}
                    {!(doctor.profileType === 'verified' &&
                      doctor.verificationSource &&
                      doctor.rating > 0) && (
                      <p className="mt-3 text-xs text-gray-500">
                        No verified rating or review data available.
                      </p>
                    )}

                    {/* Location */}
                    {doctor.location && (
                      <div className="flex items-center gap-2 mt-4 text-sm text-gray-500">
                        <FaMapMarkerAlt className="text-green-600" />
                        {doctor.location}
                      </div>
                    )}

                    {/* Consultation Type */}
                    {doctor.consultation && (
                      <div className="flex items-center gap-2 mt-2 text-sm text-gray-500">
                        <FaVideo className="text-green-600" />
                        {doctor.consultation}
                      </div>
                    )}

                    {/* About */}
                    {doctor.about && (
                      <p className="text-gray-600 text-sm leading-relaxed mt-4 line-clamp-3">
                        {doctor.about}
                      </p>
                    )}

                    {/* Skills */}
                    {doctor.skills && doctor.skills.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-4">

                        {doctor.skills.slice(0, 3).map((skill) => (
                          <span
                            key={skill}
                            className="bg-green-50 text-green-700 px-2.5 py-1 rounded-full text-xs font-medium"
                          >
                            {skill}
                          </span>
                        ))}

                        {doctor.skills.length > 3 && (
                          <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full text-xs font-medium">
                            +{doctor.skills.length - 3}
                          </span>
                        )}

                      </div>
                    )}

                    {/* Languages */}
                    {doctor.languages && doctor.languages.length > 0 && (
                      <div className="flex items-center gap-2 mt-4 text-sm text-gray-500">

                        <FaLanguage className="text-green-600" />

                        <span>
                          {doctor.languages.join(', ')}
                        </span>

                      </div>
                    )}

                    {/* Buttons */}
                    <div className="flex gap-3 mt-6">

                      <button
                        onClick={() => handleBookAppointment(doctor)}
                        disabled={!doctor.available}
                        className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-semibold text-sm transition ${
                          doctor.available
                            ? 'bg-green-600 hover:bg-green-700 text-white'
                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                      >
                        <FaCalendarCheck />
                        {doctor.available ? 'Book Appointment' : 'Unavailable'}
                      </button>

                      <button
                        onClick={() => navigate(`/doctor/${doctor._id}`)}
                        className="px-4 py-3 border border-green-600 text-green-600 hover:bg-green-50 rounded-lg font-semibold text-sm transition"
                      >
                        View Profile
                      </button>

                    </div>

                  </div>

                </div>

              </div>

            ))}

          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">

            <FaUserMd className="text-5xl text-gray-300 mx-auto mb-4" />

            <h3 className="text-xl font-bold text-gray-800">
              No doctors found
            </h3>

            <p className="text-gray-500 mt-2">
              {searchTerm || selectedSpecialty !== 'All' 
                ? 'Try adjusting your search or filter criteria.'
                : 'No doctors available at the moment. Please check back later.'}
            </p>

            {(searchTerm || selectedSpecialty !== 'All') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSelectedSpecialty('All');
                }}
                className="mt-4 text-green-600 hover:text-green-700 font-semibold"
              >
                Clear filters
              </button>
            )}

          </div>
        )}

      </main>

      {/* Why Health Meet */}
      <section className="bg-white border-y border-gray-100">

        <div className="max-w-7xl mx-auto px-6 py-14">

          <div className="text-center mb-10">

            <span className="text-green-600 text-sm font-semibold uppercase tracking-wide">
              Why Health Meet
            </span>

            <h2 className="text-3xl font-bold text-gray-900 mt-2">
              Healthcare Made Easier
            </h2>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            <div className="text-center p-6 rounded-2xl bg-green-50">
              <FaUserMd className="text-3xl text-green-600 mx-auto mb-4" />

              <h3 className="font-bold text-gray-900">
                Qualified Doctors
              </h3>

              <p className="text-gray-600 text-sm mt-2">
                Discover healthcare professionals across different medical
                specialties.
              </p>
            </div>

            <div className="text-center p-6 rounded-2xl bg-green-50">
              <FaCalendarCheck className="text-3xl text-green-600 mx-auto mb-4" />

              <h3 className="font-bold text-gray-900">
                Easy Appointments
              </h3>

              <p className="text-gray-600 text-sm mt-2">
                Request an appointment using a simple and convenient process.
              </p>
            </div>

            <div className="text-center p-6 rounded-2xl bg-green-50">
              <FaVideo className="text-3xl text-green-600 mx-auto mb-4" />

              <h3 className="font-bold text-gray-900">
                Online Consultation
              </h3>

              <p className="text-gray-600 text-sm mt-2">
                Connect with doctors remotely where online consultation is
                available.
              </p>
            </div>

          </div>

        </div>

      </section>

      {id && (profileLoading || profileError) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-2xl">
            {profileLoading ? (
              <>
                <FaSpinner className="mx-auto mb-4 animate-spin text-4xl text-green-600" />
                <p className="text-gray-700">Loading doctor profile...</p>
              </>
            ) : (
              <>
                <p className="text-red-700" role="alert">{profileError}</p>
                <button
                  type="button"
                  onClick={() => navigate('/doctor')}
                  className="mt-5 rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800"
                >
                  Back to Doctors
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Doctor Profile Modal */}
      {selectedDoctor && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">

          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">

            {/* Modal Header */}
            <div className="relative">

              <img
                src={getDoctorImageUrl(selectedDoctor.image) || 'https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=600&q=80'}
                alt={selectedDoctor.profileType === 'demo' ? 'Stock healthcare image for a demo profile, not a doctor portrait' : selectedDoctor.name}
                className="w-full h-56 object-cover"
              />

              <button
                onClick={() => navigate('/doctor')}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/90 text-gray-700 flex items-center justify-center hover:bg-white transition"
                aria-label="Close profile"
              >
                <FaTimes />
              </button>

            </div>

            {/* Modal Content */}
            <div className="p-7">

              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">

                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {selectedDoctor.name}
                  </h2>

                  <p className="text-green-600 font-semibold mt-1">
                    {selectedDoctor.specialty}
                  </p>
                  <p className={`mt-2 text-sm font-semibold ${selectedDoctor.profileType === 'demo' ? 'text-amber-700' : 'text-gray-500'}`}>
                    {selectedDoctor.profileType === 'demo'
                      ? 'DEMO PROFILE — not a real clinician'
                      : selectedDoctor.profileType === 'verified' && selectedDoctor.verificationSource
                        ? `Source: ${selectedDoctor.verificationSource}`
                        : 'Professional credentials not verified'}
                  </p>
                </div>

                {selectedDoctor.available && (
                  <span className="inline-flex items-center gap-2 bg-green-100 text-green-700 px-3 py-2 rounded-full text-sm font-semibold">
                    <FaCheckCircle />
                    Available
                  </span>
                )}

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">

                {selectedDoctor.experience > 0 && (
                  <div className="p-4 rounded-xl bg-gray-50">
                    <p className="text-xs text-gray-500 uppercase">
                      Experience
                    </p>

                    <p className="font-semibold text-gray-900 mt-1">
                      {selectedDoctor.experience} years
                    </p>
                  </div>
                )}

                {selectedDoctor.profileType === 'verified' &&
                  selectedDoctor.verificationSource &&
                  selectedDoctor.rating > 0 ? (
                  <div className="p-4 rounded-xl bg-gray-50">
                    <p className="text-xs text-gray-500 uppercase">
                      Rating
                    </p>

                    <p className="font-semibold text-gray-900 mt-1">
                      ⭐ {selectedDoctor.rating} {selectedDoctor.reviews > 0 && `(${selectedDoctor.reviews})`}
                    </p>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-gray-50">
                    <p className="text-xs text-gray-500 uppercase">Rating</p>
                    <p className="font-semibold text-gray-900 mt-1">
                      No verified ratings or reviews
                    </p>
                  </div>
                )}

                {selectedDoctor.location && (
                  <div className="p-4 rounded-xl bg-gray-50">
                    <p className="text-xs text-gray-500 uppercase">
                      Location
                    </p>

                    <p className="font-semibold text-gray-900 mt-1">
                      {selectedDoctor.location}
                    </p>
                  </div>
                )}

                {selectedDoctor.consultation && (
                  <div className="p-4 rounded-xl bg-gray-50">
                    <p className="text-xs text-gray-500 uppercase">
                      Consultation
                    </p>

                    <p className="font-semibold text-gray-900 mt-1">
                      {selectedDoctor.consultation}
                    </p>
                  </div>
                )}

              </div>

              {selectedDoctor.about && (
                <div className="mt-7">

                  <h3 className="font-bold text-gray-900 text-lg">
                    About the Doctor
                  </h3>

                  <p className="text-gray-600 leading-relaxed mt-2">
                    {selectedDoctor.about}
                  </p>

                </div>
              )}

              {(selectedDoctor.qualifications || selectedDoctor.education) && (
                <div className="mt-6">

                  <h3 className="font-bold text-gray-900 text-lg">
                    Qualifications
                  </h3>

                  <div className="flex items-center gap-3 mt-2 text-gray-600">
                    <FaGraduationCap className="text-green-600" />
                    {selectedDoctor.qualifications || selectedDoctor.education}
                  </div>

                </div>
              )}

              {selectedDoctor.email && (
                <p className="mt-5 text-sm text-gray-600">
                  Contact: <a className="text-green-700 hover:underline" href={`mailto:${selectedDoctor.email}`}>{selectedDoctor.email}</a>
                </p>
              )}

              {selectedDoctor.availability && (
                <p className="mt-3 text-sm text-gray-600">
                  Schedule: {selectedDoctor.availability}
                </p>
              )}

              {selectedDoctor.languages && selectedDoctor.languages.length > 0 && (
                <div className="mt-6">

                  <h3 className="font-bold text-gray-900 text-lg">
                    Languages
                  </h3>

                  <div className="flex flex-wrap gap-2 mt-3">

                    {selectedDoctor.languages.map((language) => (
                      <span
                        key={language}
                        className="bg-gray-100 text-gray-700 px-3 py-1.5 rounded-full text-sm"
                      >
                        {language}
                      </span>
                    ))}

                  </div>

                </div>
              )}

              {selectedDoctor.skills && selectedDoctor.skills.length > 0 && (
                <div className="mt-6">

                  <h3 className="font-bold text-gray-900 text-lg">
                    Specializations
                  </h3>

                  <div className="flex flex-wrap gap-2 mt-3">

                    {selectedDoctor.skills.map((skill) => (
                      <span
                        key={skill}
                        className="bg-green-50 text-green-700 px-3 py-1.5 rounded-full text-sm"
                      >
                        {skill}
                      </span>
                    ))}

                  </div>

                </div>
              )}

              <button
                onClick={() => {
                  handleBookAppointment(selectedDoctor);
                }}
                disabled={!selectedDoctor.available}
                className={`w-full mt-8 py-3.5 rounded-xl font-semibold transition flex items-center justify-center gap-2 ${
                  selectedDoctor.available
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <FaCalendarCheck />
                {selectedDoctor.available 
                  ? `Book Appointment with ${selectedDoctor.name}`
                  : 'Doctor Currently Unavailable'}
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
};

export default Doctor;