// src/components/BookAppointment.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { bookAppointment, getDoctorImageUrl, getDoctors } from '../services/api';

const BookAppointment = () => {
  const location = useLocation();
  const selectedDoctorId = location.state?.doctorId || '';
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phonenumber: '+250',
    ReasonforVisit: '',
    symptoms: '',
    appointmentdate: '',
    appointmentTime: '',
    notes: '',
    doctorId: selectedDoctorId,
    consultationType: 'Online',
  });

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [apiError, setApiError] = useState('');
  const [bookingComplete, setBookingComplete] = useState(false);
  const submissionInProgress = useRef(false);

  const navigate = useNavigate();

  const fetchDoctors = useCallback(async () => {
    setLoadingDoctors(true);
    try {
      const response = await getDoctors();
      const doctorList = response.data?.doctors;
      if (!Array.isArray(doctorList)) {
        throw new Error('The doctors API returned an unexpected response.');
      }
      setDoctors(doctorList);

      if (selectedDoctorId && doctorList.some((doctor) => doctor._id === selectedDoctorId)) {
        setFormData((previous) => ({ ...previous, doctorId: selectedDoctorId }));
      }
    } catch (error) {
      console.error('Error fetching doctors:', error);
      setApiError(
        error.response?.data?.message ||
        error.message ||
        'Failed to load doctors list. Please refresh the page.'
      );
    } finally {
      setLoadingDoctors(false);
    }
  }, [selectedDoctorId]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Remove error when user starts correcting a field
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }

    // Clear success message when user makes changes
    if (successMessage) {
      setSuccessMessage('');
    }
    setBookingComplete(false);
  };

  const validateForm = (data) => {
    const errors = {};

    if (!data.fullName.trim()) {
      errors.fullName = 'Full name is required.';
    }

    if (!data.email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/\S+@\S+\.\S+/.test(data.email)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!/^\+?[0-9\s()-]{8,20}$/.test(data.phonenumber.trim())) {
      errors.phonenumber = 'Enter a valid phone number.';
    }

    const doctor = doctors.find((item) => item._id === data.doctorId);
    if (!doctor) {
      errors.doctorId = 'Please select a doctor.';
    } else if (!doctor.available) {
      errors.doctorId = 'This doctor is not currently available.';
    } else if (
      doctor.consultation !== 'Online & In-person' &&
      doctor.consultation !== data.consultationType
    ) {
      errors.consultationType = 'This doctor does not offer that consultation type.';
    }

    if (!data.ReasonforVisit.trim()) {
      errors.ReasonforVisit = 'Please tell us the reason for your visit.';
    }

    if (!data.symptoms.trim()) {
      errors.symptoms = 'Please describe your symptoms.';
    }

    if (!data.appointmentdate) {
      errors.appointmentdate = 'Appointment date is required.';
    } else {
      // Check if date is in the past
      const selectedDate = new Date(`${data.appointmentdate}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (selectedDate < today) {
        errors.appointmentdate = 'Appointment date cannot be in the past.';
      }
    }

    if (!data.appointmentTime) {
      errors.appointmentTime = 'Please select an appointment time.';
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submissionInProgress.current || bookingComplete) return;
    submissionInProgress.current = true;

    const validationErrors = validateForm(formData);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      // Scroll to first error
      const firstErrorField = Object.keys(validationErrors)[0];
      const element = document.getElementById(firstErrorField);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.focus();
      }
      submissionInProgress.current = false;
      return;
    }

    setErrors({});
    setApiError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      // Format data for backend
      const appointmentData = {
        patientName: formData.fullName,
        email: formData.email,
        phone: formData.phonenumber,
        doctorId: formData.doctorId,
        appointmentDate: formData.appointmentdate,
        appointmentTime: formData.appointmentTime,
        consultationType: formData.consultationType,
        symptoms: formData.symptoms,
        reason: formData.ReasonforVisit,
        notes: formData.notes,
      };

      // Send to backend
      const response = await bookAppointment(appointmentData);

      // Success
      setSuccessMessage(response.data.message || 'Appointment booked successfully!');
      setBookingComplete(true);

    } catch (error) {
      console.error('Booking error:', error);
      
      if (error.response?.data?.message) {
        setApiError(error.response.data.message);
      } else if (error.response?.status === 400) {
        setApiError('Invalid appointment details. Please check your input.');
      } else if (error.response?.status === 404) {
        setApiError('Selected doctor not found. Please select another doctor.');
      } else if (error.code === 'ECONNABORTED') {
        setApiError('Connection timeout. Please check your network.');
      } else {
        setApiError('Unable to book appointment. Please try again later.');
      }
    } finally {
      setLoading(false);
      submissionInProgress.current = false;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-100 mb-4">
            <span className="text-2xl">🩺</span>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
            Book an Appointment
          </h1>

          <p className="mt-2 text-gray-500 max-w-xl mx-auto">
            Share your health information and choose a convenient time to
            connect with a doctor.
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">

          {/* Card Header */}
          <div className="bg-green-600 px-6 py-5 text-white">
            <h2 className="text-xl font-semibold">
              Patient Information
            </h2>

            <p className="text-green-100 text-sm mt-1">
              Please provide accurate information so our doctors can better
              understand your needs.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-7">

            {/* Success Message */}
            {successMessage && (
              <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg">
                <div className="flex items-start gap-2">
                  <span className="text-lg">✅</span>
                  <div>
                    <p className="font-medium">{successMessage}</p>
                    <p className="text-sm text-green-600 mt-1">Your request is pending confirmation.</p>
                  </div>
                </div>
              </div>
            )}

            {/* Error Message */}
            {apiError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                <div className="flex items-start gap-2">
                  <span className="text-lg">❌</span>
                  <div>
                    <p className="font-medium">Booking Failed</p>
                    <p className="text-sm text-red-600 mt-1">{apiError}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Personal Information */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Personal Details
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                {/* Full Name */}
                <div>
                  <label
                    htmlFor="fullName"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Full Name *
                  </label>

                  <input
                    type="text"
                    name="fullName"
                    id="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className={`w-full rounded-lg border px-4 py-3 outline-none transition
                      ${
                        errors.fullName
                          ? 'border-red-400 focus:ring-2 focus:ring-red-100'
                          : 'border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-100'
                      }`}
                  />

                  {errors.fullName && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Email Address *
                  </label>

                  <input
                    type="email"
                    name="email"
                    id="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className={`w-full rounded-lg border px-4 py-3 outline-none transition
                      ${
                        errors.email
                          ? 'border-red-400 focus:ring-2 focus:ring-red-100'
                          : 'border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-100'
                      }`}
                  />

                  {errors.email && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Phone */}
                <div>
                  <label
                    htmlFor="phonenumber"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Phone Number *
                  </label>

                  <input
                    type="tel"
                    name="phonenumber"
                    id="phonenumber"
                    value={formData.phonenumber}
                    onChange={handleChange}
                    placeholder="+250 799 760 230"
                    className={`w-full rounded-lg border px-4 py-3 outline-none transition
                      ${
                        errors.phonenumber
                          ? 'border-red-400 focus:ring-2 focus:ring-red-100'
                          : 'border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-100'
                      }`}
                  />

                  {errors.phonenumber && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.phonenumber}
                    </p>
                  )}
                </div>

              </div>
            </div>

            {/* Select Doctor */}
            <div className="border-t border-gray-100 pt-7">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Select Doctor
              </h3>

              <div>
                <p className="block text-sm font-medium text-gray-700 mb-3">
                  Choose a Doctor *
                </p>

                {loadingDoctors ? (
                  <p className="text-gray-500">Loading doctors...</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {doctors.map((doctor) => (
                      <label
                        key={doctor._id}
                        className={`flex gap-3 rounded-xl border p-3 transition ${
                          !doctor.available
                            ? 'cursor-not-allowed bg-gray-50 opacity-60'
                            : formData.doctorId === doctor._id
                              ? 'cursor-pointer border-green-600 bg-green-50 ring-2 ring-green-100'
                              : 'cursor-pointer border-gray-200 hover:border-green-400'
                        }`}
                      >
                        <input
                          type="radio"
                          name="doctorId"
                          value={doctor._id}
                          checked={formData.doctorId === doctor._id}
                          disabled={!doctor.available}
                          onChange={() => {
                            setFormData((previous) => ({
                              ...previous,
                              doctorId: doctor._id,
                              consultationType:
                                doctor.consultation === 'In-person'
                                  ? 'In-person'
                                  : 'Online',
                            }));
                            setErrors((previous) => ({
                              ...previous,
                              doctorId: '',
                              consultationType: '',
                            }));
                            setSuccessMessage('');
                            setBookingComplete(false);
                          }}
                          className="mt-1 accent-green-600"
                        />
                        <img
                          src={getDoctorImageUrl(doctor.image) || 'https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=240&q=80'}
                          alt={doctor.profileType === 'demo' ? 'Stock healthcare image for a demo profile, not a doctor portrait' : doctor.name}
                          className="h-20 w-20 rounded-lg object-cover"
                        />
                        <span className="min-w-0">
                          <span className="block font-semibold text-gray-900">
                            {doctor.name}
                          </span>
                          <span className="block text-sm text-green-700">
                            {doctor.specialty}
                          </span>
                          <span className="block text-xs text-gray-500">
                            {doctor.location || 'Location not provided'}
                          </span>
                          <span className="block text-xs text-gray-500">
                            {doctor.consultation || 'Consultation type not provided'}
                          </span>
                          {doctor.profileType === 'demo' && (
                            <span className="mt-1 block text-xs font-semibold text-amber-700">
                              Demo profile — not a real clinician
                            </span>
                          )}
                          {!doctor.available && (
                            <span className="mt-1 block text-xs text-red-600">
                              Not available
                            </span>
                          )}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                {errors.doctorId && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.doctorId}
                  </p>
                )}

                {!loadingDoctors && doctors.length === 0 && (
                  <p className="text-amber-600 text-sm mt-2">
                    No doctors are available. Please try again later.
                  </p>
                )}

                {doctors.find((doctor) => doctor._id === formData.doctorId) && (
                  <div className="mt-5">
                    <label
                      htmlFor="consultationType"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Consultation Type *
                    </label>
                    <select
                      name="consultationType"
                      id="consultationType"
                      value={formData.consultationType}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                    >
                      {doctors.find((doctor) => doctor._id === formData.doctorId)?.consultation !== 'In-person' && (
                        <option value="Online">Online</option>
                      )}
                      {doctors.find((doctor) => doctor._id === formData.doctorId)?.consultation !== 'Online' && (
                        <option value="In-person">In-person</option>
                      )}
                    </select>
                    {errors.consultationType && (
                      <p className="text-red-500 text-xs mt-1">
                        {errors.consultationType}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Health Information */}
            <div className="border-t border-gray-100 pt-7">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Health Information
              </h3>

              <div className="space-y-5">

                {/* Reason */}
                <div>
                  <label
                    htmlFor="ReasonforVisit"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Reason for Visit *
                  </label>

                  <input
                    type="text"
                    name="ReasonforVisit"
                    id="ReasonforVisit"
                    value={formData.ReasonforVisit}
                    onChange={handleChange}
                    placeholder="Example: General consultation, headache, check-up..."
                    className={`w-full rounded-lg border px-4 py-3 outline-none transition
                      ${
                        errors.ReasonforVisit
                          ? 'border-red-400'
                          : 'border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-100'
                      }`}
                  />

                  {errors.ReasonforVisit && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.ReasonforVisit}
                    </p>
                  )}
                </div>

                {/* Symptoms */}
                <div>
                  <label
                    htmlFor="symptoms"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Symptoms *
                  </label>

                  <textarea
                    name="symptoms"
                    id="symptoms"
                    rows="4"
                    value={formData.symptoms}
                    onChange={handleChange}
                    placeholder="Describe your symptoms, when they started, and anything that makes them better or worse..."
                    className={`w-full rounded-lg border px-4 py-3 outline-none resize-none transition
                      ${
                        errors.symptoms
                          ? 'border-red-400'
                          : 'border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-100'
                      }`}
                  />

                  {errors.symptoms && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.symptoms}
                    </p>
                  )}
                </div>

                {/* Additional Notes */}
                <div>
                  <label
                    htmlFor="notes"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Additional Notes
                  </label>

                  <textarea
                    name="notes"
                    id="notes"
                    rows="3"
                    value={formData.notes}
                    onChange={handleChange}
                    placeholder="Anything else you would like the doctor to know?"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none resize-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                  />
                </div>
              </div>
            </div>

            {/* Appointment Details */}
            <div className="border-t border-gray-100 pt-7">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Appointment Details
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                {/* Date */}
                <div>
                  <label
                    htmlFor="appointmentdate"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Preferred Date *
                  </label>

                  <input
                    type="date"
                    name="appointmentdate"
                    id="appointmentdate"
                    value={formData.appointmentdate}
                    onChange={handleChange}
                    min={new Date().toISOString().split('T')[0]}
                    className={`w-full rounded-lg border px-4 py-3 outline-none transition
                      ${
                        errors.appointmentdate
                          ? 'border-red-400'
                          : 'border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-100'
                      }`}
                  />

                  {errors.appointmentdate && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.appointmentdate}
                    </p>
                  )}
                </div>

                {/* Time */}
                <div>
                  <label
                    htmlFor="appointmentTime"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Preferred Time *
                  </label>

                  <input
                    type="time"
                    name="appointmentTime"
                    id="appointmentTime"
                    value={formData.appointmentTime}
                    onChange={handleChange}
                    className={`w-full rounded-lg border px-4 py-3 outline-none transition
                      ${
                        errors.appointmentTime
                          ? 'border-red-400'
                          : 'border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-100'
                      }`}
                  />

                  {errors.appointmentTime && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.appointmentTime}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Privacy Notice */}
            <div className="rounded-lg bg-green-50 border border-green-100 p-4">
              <div className="flex gap-3">
                <span className="text-lg">🔒</span>

                <div>
                  <h4 className="font-medium text-green-800">
                    Your information matters
                  </h4>

                  <p className="text-sm text-green-700 mt-1">
                    Please provide accurate information. Your submitted
                    information will be used to help healthcare professionals
                    understand your appointment request.
                  </p>
                </div>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">

              <button
                type="button"
                onClick={() => navigate(-1)}
                className="w-full sm:w-auto px-6 py-3 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading || loadingDoctors || bookingComplete}
                className={`flex-1 py-3 rounded-lg text-white font-semibold transition shadow-sm
                  ${
                    loading || loadingDoctors || bookingComplete
                      ? 'bg-green-400 cursor-not-allowed'
                      : 'bg-green-600 hover:bg-green-700 focus:ring-4 focus:ring-green-100'
                  }`}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                    Submitting Request...
                  </span>
                ) : (
                  'Submit Appointment Request'
                )}
              </button>

            </div>

          </form>
        </div>

        {/* Contact */}
        <div className="text-center mt-6 text-sm text-gray-500">
          Need help? Contact Health Meet at{' '}
          <a
            href="tel:+250799760230"
            className="text-green-600 font-medium hover:underline"
          >
            +250 799 760 230
          </a>
        </div>

      </div>
    </div>
  );
};

export default BookAppointment;