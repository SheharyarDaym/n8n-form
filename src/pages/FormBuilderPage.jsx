import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DynamicFormBuilder from '../components/DynamicFormBuilder';
import toast from 'react-hot-toast';

const FormBuilderPage = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Check if we have generated fields
    const generatedFields = localStorage.getItem('generatedFields');
    if (!generatedFields) {
      toast.error('Please generate a form first');
      navigate('/');
    }
  }, [navigate]);

  return (
    <div>
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Customize Your Form
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Edit, add, or delete fields as needed. All fields marked with * are required.
        </p>
      </div>
      <DynamicFormBuilder />
    </div>
  );
};

export default FormBuilderPage;