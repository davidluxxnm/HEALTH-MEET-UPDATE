// src/components/Contact.js
import React, { useState } from 'react';
import { sendMessage } from '../services/api'; // Import from API service
import {
  FaInstagram,
  FaFacebook,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaClock,
  FaWhatsapp,
  FaHeartbeat,
} from 'react-icons/fa';

const Contact = () => {
  const [formData, setFormData] = useState({
    fullname: '',
    name: '', // Added for backend compatibility
    email: '',
    subject: '',
    message: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState(null);
  const [formError, setFormError] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear messages when user types
    if (formSuccess) setFormSuccess(null);
    if (formError) setFormError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setIsSubmitting(true);
    setFormSuccess(null);
    setFormError(null);

    try {
      // Prepare data for backend - send both fullname and name for compatibility
      const messageData = {
        name: formData.fullname || formData.name,
        fullname: formData.fullname,
        email: formData.email,
        subject: formData.subject || 'General Inquiry',
        message: formData.message,
      };

      // Send to backend using our API service
      const response = await sendMessage(messageData);

      // Success
      setFormSuccess(
        response.data.message || 'Your message has been submitted successfully. Our team will get back to you soon.'
      );

      // Reset form
      setFormData({
        fullname: '',
        name: '',
        email: '',
        subject: '',
        message: '',
      });

    } catch (error) {
      console.error('Contact form error:', error);
      
      // Handle different error scenarios
      if (error.response?.data?.message) {
        setFormError(error.response.data.message);
      } else if (error.response?.status === 400) {
        setFormError('Please fill in all required fields.');
      } else if (error.response?.status === 500) {
        setFormError('Server error. Please try again later.');
      } else if (error.code === 'ECONNABORTED') {
        setFormError('Connection timeout. Please check your network.');
      } else {
        setFormError('Unable to send your message. Please check your connection or try again later.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-green-700 via-green-600 to-emerald-500 text-white">
        <div className="container mx-auto px-6 lg:px-8 py-16 md:py-20">
          <div className="max-w-3xl mx-auto text-center">

            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/15 mb-6">
              <FaHeartbeat className="text-3xl" />
            </div>

            <h1 className="text-4xl md:text-5xl font-bold mb-5">
              Contact Health Meet
            </h1>

            <p className="text-lg md:text-xl text-green-50 leading-relaxed">
              Have a question, need help booking an appointment, or want to
              learn more about Health Meet? Our team is here to help.
            </p>

          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="container mx-auto px-6 lg:px-8 py-12 md:py-16">

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12">

          {/* Contact Form */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8">

            <div className="mb-7">
              <span className="text-green-600 text-sm font-semibold uppercase tracking-wide">
                Get in touch
              </span>

              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mt-2">
                Send Us a Message
              </h2>

              <p className="text-gray-500 mt-2">
                Fill out the form below and we'll get back to you as soon as
                possible.
              </p>
            </div>

            {/* Success Message */}
            {formSuccess && (
              <div className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-4 text-green-700">
                <div className="flex items-start gap-3">
                  <span className="text-lg">✅</span>
                  <div>
                    <p className="font-medium">Message Sent!</p>
                    <p className="text-sm text-green-600 mt-1">{formSuccess}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Error Message */}
            {formError && (
              <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-4 text-red-700">
                <div className="flex items-start gap-3">
                  <span className="text-lg">❌</span>
                  <div>
                    <p className="font-medium">Failed to Send</p>
                    <p className="text-sm text-red-600 mt-1">{formError}</p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Name + Email */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                <div>
                  <label
                    htmlFor="fullname"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    Full Name *
                  </label>

                  <input
                    type="text"
                    name="fullname"
                    id="fullname"
                    value={formData.fullname}
                    onChange={handleInputChange}
                    placeholder="Enter your full name"
                    required
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    Email Address *
                  </label>

                  <input
                    type="email"
                    name="email"
                    id="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="you@example.com"
                    required
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100"
                  />
                </div>

              </div>

              {/* Subject */}
              <div>
                <label
                  htmlFor="subject"
                  className="block text-sm font-semibold text-gray-700 mb-2"
                >
                  Subject
                </label>

                <input
                  type="text"
                  name="subject"
                  id="subject"
                  value={formData.subject}
                  onChange={handleInputChange}
                  placeholder="How can we help you?"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100"
                />
              </div>

              {/* Message */}
              <div>
                <label
                  htmlFor="message"
                  className="block text-sm font-semibold text-gray-700 mb-2"
                >
                  Your Message *
                </label>

                <textarea
                  name="message"
                  id="message"
                  rows="6"
                  value={formData.message}
                  onChange={handleInputChange}
                  placeholder="Write your message here..."
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white outline-none resize-none transition focus:border-green-500 focus:ring-4 focus:ring-green-100"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-3.5 rounded-lg text-white font-semibold transition shadow-sm ${
                  isSubmitting
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700 focus:ring-4 focus:ring-green-100'
                }`}
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-3">
                    <svg
                      className="animate-spin h-5 w-5"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Sending Message...
                  </span>
                ) : (
                  'Send Message'
                )}
              </button>

            </form>
          </div>

          {/* Right Side */}
          <div className="space-y-8">

            {/* Contact Information */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8">

              <span className="text-green-600 text-sm font-semibold uppercase tracking-wide">
                Reach us
              </span>

              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mt-2 mb-7">
                Contact Information
              </h2>

              <div className="space-y-6">

                {/* Location */}
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                    <FaMapMarkerAlt className="text-green-600 text-xl" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Location
                    </h3>

                    <p className="text-gray-600 mt-1">
                      Rwanda
                    </p>

                    <p className="text-gray-500 text-sm">
                      Serving patients through Health Meet
                    </p>
                  </div>
                </div>

                {/* Email */}
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                    <FaEnvelope className="text-green-600 text-xl" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Email Address
                    </h3>

                    <a
                      href="mailto:davidluxxnm@gmail.com"
                      className="text-green-600 hover:underline break-all"
                    >
                      davidluxxnm@gmail.com
                    </a>
                  </div>
                </div>

                {/* Phone */}
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                    <FaPhone className="text-green-600 text-xl" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Phone
                    </h3>

                    <a
                      href="tel:+250799760230"
                      className="text-green-600 hover:underline"
                    >
                      +250 799 760 230
                    </a>
                  </div>
                </div>

                {/* Working Hours */}
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                    <FaClock className="text-green-600 text-xl" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Working Hours
                    </h3>

                    <p className="text-gray-600 mt-1">
                      Monday - Friday: 8:00 AM - 6:00 PM
                    </p>

                    <p className="text-gray-600">
                      Saturday: 9:00 AM - 1:00 PM
                    </p>

                    <p className="text-gray-500 text-sm mt-1">
                      Sunday: Closed
                    </p>
                  </div>
                </div>

              </div>

              {/* Quick Contact Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8">

                <a
                  href="tel:+250799760230"
                  className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold transition"
                >
                  <FaPhone />
                  Call Us
                </a>

                <a
                  href="https://wa.me/250799760230"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 border border-green-600 text-green-600 hover:bg-green-50 py-3 rounded-lg font-semibold transition"
                >
                  <FaWhatsapp />
                  WhatsApp
                </a>

              </div>
            </div>

            {/* FAQ */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8">

              <span className="text-green-600 text-sm font-semibold uppercase tracking-wide">
                Help Center
              </span>

              <h2 className="text-2xl font-bold text-gray-900 mt-2 mb-6">
                Frequently Asked Questions
              </h2>

              <div className="space-y-4">

                <details className="group border border-gray-200 rounded-xl p-4">
                  <summary className="cursor-pointer font-semibold text-gray-800 list-none flex justify-between items-center">
                    How can I book a doctor appointment?
                    <span className="text-green-600 text-xl group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>

                  <p className="mt-3 text-gray-600 leading-relaxed">
                    Go to the Doctors section, choose a doctor, and select
                    the appointment option. Complete the appointment form
                    with your information and preferred time.
                  </p>
                </details>

                <details className="group border border-gray-200 rounded-xl p-4">
                  <summary className="cursor-pointer font-semibold text-gray-800 list-none flex justify-between items-center">
                    Can I describe my symptoms before an appointment?
                    <span className="text-green-600 text-xl group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>

                  <p className="mt-3 text-gray-600 leading-relaxed">
                    Yes. Health Meet's appointment form allows you to provide
                    your symptoms and reason for the visit so healthcare
                    professionals can better understand your request.
                  </p>
                </details>

                <details className="group border border-gray-200 rounded-xl p-4">
                  <summary className="cursor-pointer font-semibold text-gray-800 list-none flex justify-between items-center">
                    Can I contact Health Meet directly?
                    <span className="text-green-600 text-xl group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>

                  <p className="mt-3 text-gray-600 leading-relaxed">
                    Yes. You can call us at +250 799 760 230 or contact us
                    through WhatsApp or email.
                  </p>
                </details>

                <details className="group border border-gray-200 rounded-xl p-4">
                  <summary className="cursor-pointer font-semibold text-gray-800 list-none flex justify-between items-center">
                    Does Health Meet provide emergency services?
                    <span className="text-green-600 text-xl group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>

                  <p className="mt-3 text-gray-600 leading-relaxed">
                    Health Meet is designed for appointments and health
                    information. For a medical emergency, contact your local
                    emergency services or go to the nearest healthcare
                    facility immediately.
                  </p>
                </details>

              </div>
            </div>

          </div>
        </div>

        {/* Map */}
        <div className="mt-12 bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">

          <div className="p-6">
            <h2 className="text-2xl font-bold text-gray-900">
              Find Health Meet
            </h2>

            <p className="text-gray-500 mt-1">
              Rwanda
            </p>
          </div>

          <iframe
            title="Health Meet Location"
            src="https://maps.google.com/maps?q=Kigali%2C%20Rwanda&t=&z=13&ie=UTF8&iwloc=&output=embed"
            width="100%"
            height="350"
            className="w-full"
            style={{ border: 0 }}
            loading="lazy"
          />
        </div>

        {/* Social Media */}
        <div className="mt-12 text-center">

          <h2 className="text-2xl font-bold text-gray-900">
            Follow Health Meet
          </h2>

          <p className="text-gray-500 mt-2 mb-6">
            Stay connected with us for health updates and news.
          </p>

          <div className="flex justify-center items-center gap-5">

            <a
              href="https://www.instagram.com/david_luxx_nm/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="w-12 h-12 rounded-full bg-white shadow-md flex items-center justify-center text-gray-600 hover:text-green-600 hover:-translate-y-1 transition"
            >
              <FaInstagram className="text-xl" />
            </a>

            <a
              href="https://www.facebook.com/david.luxx.nm/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="w-12 h-12 rounded-full bg-white shadow-md flex items-center justify-center text-gray-600 hover:text-green-600 hover:-translate-y-1 transition"
            >
              <FaFacebook className="text-xl" />
            </a>

            <a
              href="https://wa.me/250799760230"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="w-12 h-12 rounded-full bg-white shadow-md flex items-center justify-center text-gray-600 hover:text-green-600 hover:-translate-y-1 transition"
            >
              <FaWhatsapp className="text-xl" />
            </a>

          </div>
        </div>

      </section>
    </div>
  );
};

export default Contact;