import React from 'react';
import PublicNavbar from '../components/PublicNavbar';
import Footer from '../components/Footer';

const About = () => {
  return (
    <div className="min-h-screen bg-white">
      <PublicNavbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-5xl lg:text-6xl font-bold mb-6">About Nephealth</h1>
          <p className="text-xl lg:text-2xl max-w-3xl mx-auto text-blue-100">
            Revolutionizing healthcare through technology, compassion, and excellence in medical care.
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">Our Mission</h2>
              <p className="text-lg text-gray-600 mb-6">
                At Nephealth, we are committed to providing accessible, high-quality healthcare 
                services through innovative technology and compassionate care. Our mission is to 
                empower patients and healthcare providers with the tools they need for better 
                health outcomes.
              </p>
              <p className="text-lg text-gray-600">
                We believe that everyone deserves access to excellent healthcare, and we're 
                working tirelessly to make that vision a reality through our comprehensive 
                medical management platform.
              </p>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-indigo-100 p-8 rounded-2xl">
              <div className="text-6xl mb-4">🎯</div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Our Vision</h3>
              <p className="text-gray-700">
                To be the leading healthcare technology platform that connects patients, 
                doctors, and healthcare facilities in a seamless, secure, and efficient ecosystem.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Our Core Values</h2>
            <p className="text-xl text-gray-600">The principles that guide everything we do</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: '❤️',
                title: 'Compassion',
                description: 'We care deeply about every patient and their journey to better health.'
              },
              {
                icon: '🔬',
                title: 'Innovation',
                description: 'We continuously improve through cutting-edge technology and research.'
              },
              {
                icon: '🤝',
                title: 'Integrity',
                description: 'We maintain the highest ethical standards in all our interactions.'
              },
              {
                icon: '🌟',
                title: 'Excellence',
                description: 'We strive for excellence in every aspect of healthcare delivery.'
              }
            ].map((value, index) => (
              <div key={index} className="text-center">
                <div className="text-5xl mb-4">{value.icon}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">{value.title}</h3>
                <p className="text-gray-600">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Meet Our Leadership Team</h2>
            <p className="text-xl text-gray-600">Experienced professionals dedicated to healthcare excellence</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                name: 'Dr. Sarah Johnson',
                role: 'Chief Medical Officer',
                image: '👩‍⚕️',
                bio: '20+ years of experience in internal medicine and healthcare technology.'
              },
              {
                name: 'Dr. Michael Chen',
                role: 'Head of Cardiology',
                image: '👨‍⚕️',
                bio: 'Board-certified cardiologist with expertise in interventional procedures.'
              },
              {
                name: 'Dr. Emily Rodriguez',
                role: 'Director of Emergency Medicine',
                image: '👩‍⚕️',
                bio: 'Emergency medicine specialist with 15+ years of critical care experience.'
              }
            ].map((member, index) => (
              <div key={index} className="bg-white p-8 rounded-2xl shadow-lg text-center">
                <div className="text-6xl mb-4">{member.image}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{member.name}</h3>
                <p className="text-blue-600 font-medium mb-4">{member.role}</p>
                <p className="text-gray-600">{member.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Awards & Recognition */}
      <section className="py-20 bg-blue-600 text-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Awards & Recognition</h2>
            <p className="text-xl text-blue-100">Honored for our commitment to healthcare excellence</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            {[
              {
                award: '🏆',
                title: 'Healthcare Innovation Award',
                year: '2024'
              },
              {
                award: '⭐',
                title: 'Patient Safety Excellence',
                year: '2023'
              },
              {
                award: '🥇',
                title: 'Best Digital Health Platform',
                year: '2023'
              },
              {
                award: '🎖️',
                title: 'Quality Care Recognition',
                year: '2022'
              }
            ].map((award, index) => (
              <div key={index}>
                <div className="text-4xl mb-3">{award.award}</div>
                <h3 className="font-semibold mb-1">{award.title}</h3>
                <p className="text-blue-200">{award.year}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default About;
