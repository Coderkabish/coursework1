import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const MedicalRecords = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    // Mock data for demonstration
    const mockRecords = [
      {
        id: 1,
        patientName: 'John Doe',
        doctorName: 'Dr. Smith',
        visitDate: '2025-07-20',
        diagnosis: 'Common Cold',
        prescription: 'Rest and fluids',
        status: 'Completed'
      },
      {
        id: 2,
        patientName: 'Jane Smith',
        doctorName: 'Dr. Johnson',
        visitDate: '2025-07-18',
        diagnosis: 'Hypertension',
        prescription: 'Lisinopril 10mg daily',
        status: 'Under Treatment'
      }
    ];
    
    setTimeout(() => {
      setRecords(mockRecords);
      setLoading(false);
    }, 1000);
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading medical records...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Medical Records</h1>
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition duration-200"
          >
            Add New Record
          </button>
        </div>

        <div className="space-y-4">
          {records.map((record) => (
            <div key={record.id} className="bg-gray-50 rounded-lg p-6 border border-gray-200">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {record.patientName}
                  </h3>
                  <p className="text-sm text-gray-600">
                    Visit Date: {record.visitDate}
                  </p>
                </div>
                <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
                  {record.status}
                </span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-gray-700">Doctor:</p>
                  <p className="text-gray-600">{record.doctorName}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">Diagnosis:</p>
                  <p className="text-gray-600">{record.diagnosis}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="font-medium text-gray-700">Prescription:</p>
                  <p className="text-gray-600">{record.prescription}</p>
                </div>
              </div>
              
              <div className="mt-4 flex space-x-2">
                <button className="bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded text-sm transition duration-200">
                  View Full Record
                </button>
                <button className="bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded text-sm transition duration-200">
                  Edit
                </button>
                <button className="bg-gray-500 hover:bg-gray-600 text-white py-2 px-4 rounded text-sm transition duration-200">
                  Print
                </button>
              </div>
            </div>
          ))}
        </div>

        {records.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500 text-lg">No medical records found</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="mt-4 bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition duration-200"
            >
              Add First Record
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MedicalRecords;
