import React from 'react';
import PublicNavbar from '../components/PublicNavbar';
import Footer from '../components/Footer';

const Services = () => {
  return (
    <div className="min-h-screen bg-white">
      <PublicNavbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-5xl lg:text-6xl font-bold mb-6">Our Services</h1>
          <p className="text-xl lg:text-2xl max-w-3xl mx-auto text-blue-100">
            Comprehensive healthcare services designed to meet all your medical needs with excellence and compassion.
          </p>
        </div>
      </section>

      {/* Services Grid */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {[
              {
                icon: '📅',
                title: 'Online Appointment Booking',
                description: 'Schedule appointments with your preferred doctors at your convenience. Our smart booking system ensures optimal scheduling.',
                features: ['24/7 online booking', 'Real-time availability', 'Appointment reminders', 'Easy rescheduling']
              },
              {
                icon: '👨‍⚕️',
                title: 'Specialist Consultations',
                description: 'Access to board-certified specialists across various medical fields for comprehensive care and expert opinions.',
                features: ['50+ specializations', 'Video consultations', 'Second opinions', 'Follow-up care']
              },
              {
                icon: '📋',
                title: 'Digital Health Records',
                description: 'Secure, accessible medical records that follow you wherever you go. HIPAA compliant and always up-to-date.',
                features: ['Instant access', 'Secure encryption', 'Easy sharing', 'Complete history']
              },
              {
                icon: '💊',
                title: 'Prescription Management',
                description: 'Streamlined prescription handling with automatic refills, medication reminders, and pharmacy coordination.',
                features: ['Auto-refill options', 'Medication alerts', 'Drug interaction checks', 'Pharmacy delivery']
              },
              {
                icon: '🏥',
                title: 'Emergency Services',
                description: '24/7 emergency medical services with rapid response times and immediate access to critical care.',
                features: ['24/7 availability', 'Rapid response', 'Critical care', 'Ambulance services']
              },
              {
                icon: '📊',
                title: 'Health Analytics',
                description: 'Comprehensive health tracking and analytics to monitor your wellness journey and improve outcomes.',
                features: ['Health dashboards', 'Progress tracking', 'Predictive insights', 'Wellness reports']
              }
            ].map((service, index) => (
              <div key={index} className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-xl transition duration-300">
                <div className="text-5xl mb-6">{service.icon}</div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">{service.title}</h3>
                <p className="text-gray-600 mb-6 leading-relaxed">{service.description}</p>
                <ul className="space-y-2">
                  {service.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center space-x-3">
                      <span className="text-green-500">✓</span>
                      <span className="text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Specializations */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Medical Specializations</h2>
            <p className="text-xl text-gray-600">Expert care across all medical disciplines</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[
              'Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics',
              'Dermatology', 'Gastroenterology', 'Oncology', 'Psychiatry',
              'Radiology', 'Emergency Medicine', 'Internal Medicine', 'Surgery',
              'Gynecology', 'Ophthalmology', 'ENT', 'Endocrinology'
            ].map((specialty, index) => (
              <div key={index} className="bg-white p-4 rounded-lg shadow-md text-center hover:shadow-lg transition duration-300">
                <span className="font-medium text-gray-900">{specialty}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Process Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">How It Works</h2>
            <p className="text-xl text-gray-600">Simple steps to better healthcare</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              {
                step: '1',
                title: 'Register',
                description: 'Create your account and complete your medical profile',
                icon: '📝'
              },
              {
                step: '2',
                title: 'Book',
                description: 'Schedule appointments with available doctors',
                icon: '📅'
              },
              {
                step: '3',
                title: 'Consult',
                description: 'Meet with your doctor in-person or virtually',
                icon: '👨‍⚕️'
              },
              {
                step: '4',
                title: 'Follow-up',
                description: 'Access records, prescriptions, and follow-up care',
                icon: '📋'
              }
            ].map((process, index) => (
              <div key={index} className="text-center">
                <div className="bg-blue-600 text-white w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  {process.step}
                </div>
                <div className="text-3xl mb-4">{process.icon}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">{process.title}</h3>
                <p className="text-gray-600">{process.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-green-500 to-blue-600 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-6">Ready to Experience Better Healthcare?</h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto">
            Join thousands of satisfied patients who trust Nephealth for their healthcare needs.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a 
              href="/register" 
              className="bg-white text-green-600 px-8 py-4 rounded-lg font-semibold text-lg hover:bg-gray-100 transition duration-300"
            >
              Get Started Today
            </a>
            <a 
              href="/contact" 
              className="border-2 border-white text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-white hover:text-green-600 transition duration-300"
            >
              Learn More
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Services;
