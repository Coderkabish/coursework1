import React from 'react';
import { useAuth } from '../contexts/AuthContext';

const Dashboard = () => {
  const { user } = useAuth();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">
          Welcome to Nephealth Dashboard
        </h1>
        
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h2 className="text-xl font-semibold text-blue-900 mb-2">
            Hello, {user?.firstName} {user?.lastName}!
          </h2>
          <p className="text-blue-700">
            Role: <span className="font-medium">{user?.role}</span>
          </p>
          <p className="text-blue-700">
            Email: <span className="font-medium">{user?.email}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Appointments</h3>
            <p className="text-3xl font-bold">12</p>
            <p className="text-blue-100">Today's Appointments</p>
          </div>
          
          <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-6 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Patients</h3>
            <p className="text-3xl font-bold">245</p>
            <p className="text-green-100">Total Patients</p>
          </div>
          
          <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-6 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Records</h3>
            <p className="text-3xl font-bold">89</p>
            <p className="text-purple-100">Medical Records</p>
          </div>
          
          <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white p-6 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Reminders</h3>
            <p className="text-3xl font-bold">7</p>
            <p className="text-orange-100">Pending Reminders</p>
          </div>
        </div>

        <div className="mt-8">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button className="bg-blue-500 hover:bg-blue-600 text-white py-3 px-4 rounded-lg transition duration-200">
              New Appointment
            </button>
            <button className="bg-green-500 hover:bg-green-600 text-white py-3 px-4 rounded-lg transition duration-200">
              Add Patient
            </button>
            <button className="bg-purple-500 hover:bg-purple-600 text-white py-3 px-4 rounded-lg transition duration-200">
              View Records
            </button>
            <button className="bg-orange-500 hover:bg-orange-600 text-white py-3 px-4 rounded-lg transition duration-200">
              Send Reminder
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
