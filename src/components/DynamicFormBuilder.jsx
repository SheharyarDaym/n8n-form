import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useFormFlow } from '../hooks/useFormFlow';
import { useNavigate } from 'react-router-dom';

const DynamicFormBuilder = () => {
  const navigate = useNavigate();
  const { 
    generatedFields, 
    updateFormFields, 
    submitFormAndRequestOTP, 
    loading 
  } = useFormFlow();
  
  const [fields, setFields] = useState([]);
  const [showAddField, setShowAddField] = useState(false);
  const [newField, setNewField] = useState({
    name: '',
    label: '',
    type: 'text',
    required: false,
    placeholder: '',
    options: '',
  });

  // For editing options of existing fields (select & checkbox)
  const [editingOptionsForIndex, setEditingOptionsForIndex] = useState(null);
  const [editingOptionsText, setEditingOptionsText] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm();

  useEffect(() => {
    if (generatedFields.length > 0) {
      setFields(generatedFields);
    } else {
      const savedFields = localStorage.getItem('generatedFields');
      if (savedFields) {
        try {
          setFields(JSON.parse(savedFields));
        } catch (error) {
          console.error('Error loading saved fields:', error);
        }
      }
    }
  }, [generatedFields]);

  const handleFieldUpdate = (index, fieldKey, value) => {
    const updatedFields = [...fields];
    updatedFields[index] = { ...updatedFields[index], [fieldKey]: value };

    // Clear options when switching to a type that doesn't support options
    if (fieldKey === 'type' && !['select', 'checkbox'].includes(value)) {
      updatedFields[index].options = [];
    }

    setFields(updatedFields);
    updateFormFields(updatedFields);
  };

  const startEditingOptions = (index, currentOptions) => {
    setEditingOptionsForIndex(index);
    
    const text = Array.isArray(currentOptions)
      ? currentOptions.map(opt => {
          if (typeof opt === 'object' && opt.value && opt.label) {
            return `${opt.value}|${opt.label}`;
          }
          return String(opt);
        }).join('\n')
      : '';
    
    setEditingOptionsText(text);
  };

  const saveOptions = (index) => {
    let optionsArray = [];
    
    if (editingOptionsText.trim()) {
      optionsArray = editingOptionsText
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => {
          if (line.includes('|')) {
            const [value, label] = line.split('|').map(s => s.trim());
            return { value, label };
          }
          return line;
        });
    }

    const updatedFields = [...fields];
    updatedFields[index].options = optionsArray;
    setFields(updatedFields);
    updateFormFields(updatedFields);
    
    setEditingOptionsForIndex(null);
    setEditingOptionsText('');
  };

  const handleDeleteField = (index) => {
    const updatedFields = fields.filter((_, i) => i !== index);
    setFields(updatedFields);
    updateFormFields(updatedFields);
  };

  const handleAddField = () => {
    if (!newField.name.trim() || !newField.label.trim()) {
      alert('Field name and label are required');
      return;
    }

    let optionsArray = [];
    if (['select', 'checkbox'].includes(newField.type) && newField.options?.trim()) {
      optionsArray = newField.options
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => {
          if (line.includes('|')) {
            const [value, label] = line.split('|').map(s => s.trim());
            return { value, label };
          }
          return line;
        });
    }

    const fieldToAdd = {
      id: newField.name.toLowerCase().replace(/\s+/g, '_'),
      name: newField.name.toLowerCase().replace(/\s+/g, '_'),
      label: newField.label,
      type: newField.type,
      required: newField.required,
      placeholder: newField.placeholder || newField.label,
      options: optionsArray,
    };

    const updatedFields = [...fields, fieldToAdd];
    setFields(updatedFields);
    updateFormFields(updatedFields);

    setNewField({
      name: '',
      label: '',
      type: 'text',
      required: false,
      placeholder: '',
      options: '',
    });
    setShowAddField(false);
  };

  const onSubmit = async (data) => {
    console.log('Form submitted:', data);
    const result = await submitFormAndRequestOTP(data);
    
    if (result.success) {
      navigate('/verify-otp');
    } else {
      console.log("Submission failed");
    }
  };

  const renderFieldInput = (field) => {
    const commonProps = {
      ...register(field.name, {
        required: field.required ? `${field.label} is required` : false,
        pattern: field.type === 'email' ? {
          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
          message: 'Invalid email address'
        } : undefined
      }),
      className: `w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition ${
        errors[field.name] ? 'border-red-300' : 'border-gray-300'
      }`,
      placeholder: field.placeholder || `Enter ${field.label.toLowerCase()}`,
      disabled: loading
    };
  
    switch (field.type) {
      case 'textarea':
        return <textarea rows={4} {...commonProps} />;
      
      case 'select':
        return (
          <select {...commonProps}>
            <option value="">Select {field.label}</option>
            {field.options && renderSelectOptions(field.options)}
          </select>
        );
      
      case 'radio':
        return (
          <div className="space-y-2">
            {field.options && renderRadioOptions(field.name, field.options, field.required)}
          </div>
        );
      
      case 'checkbox':
        if (field.options && Array.isArray(field.options)) {
          return (
            <div className="space-y-2">
              {renderCheckboxOptions(field.name, field.options)}
            </div>
          );
        }
        // Single checkbox mode
        return (
          <input
            type="checkbox"
            {...register(field.name)}
            className="h-5 w-5 text-blue-600 rounded focus:ring-blue-500 border-gray-300"
          />
        );
      
      default:
        return <input type={field.type} {...commonProps} />;
    }
  };
  
  const renderSelectOptions = (options) => {
    if (!Array.isArray(options)) return null;
    
    return options.map((option, idx) => {
      if (typeof option === 'object' && option !== null) {
        const value = option.value || option.id || JSON.stringify(option);
        const label = option.label || option.value || option.id || 'Option';
        return <option key={idx} value={value}>{label}</option>;
      }
      return <option key={idx} value={option}>{String(option)}</option>;
    });
  };
  
  const renderRadioOptions = (fieldName, options, required) => {
    if (!Array.isArray(options)) return null;
    
    return options.map((option, idx) => {
      const value = typeof option === 'object' ? (option.value || option.id || JSON.stringify(option)) : String(option);
      const label = typeof option === 'object' ? (option.label || option.value || option.id || 'Option') : String(option);
      
      return (
        <div key={idx} className="flex items-center">
          <input
            type="radio"
            id={`${fieldName}-${idx}`}
            value={value}
            {...register(fieldName, { required: required ? 'Please select an option' : false })}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
          />
          <label htmlFor={`${fieldName}-${idx}`} className="ml-3 text-sm text-gray-700">
            {label}
          </label>
        </div>
      );
    });
  };
  
  const renderCheckboxOptions = (fieldName, options) => {
    if (!Array.isArray(options)) return null;
    
    return options.map((option, idx) => {
      const value = typeof option === 'object' ? (option.value || option.id || JSON.stringify(option)) : String(option);
      const label = typeof option === 'object' ? (option.label || option.value || option.id || 'Option') : String(option);
      
      return (
        <div key={idx} className="flex items-center">
          <input
            type="checkbox"
            id={`${fieldName}-${idx}`}
            value={value}
            {...register(`${fieldName}.${idx}`)}  // better for array submission
            className="h-4 w-4 text-blue-600 rounded focus:ring-blue-500 border-gray-300"
          />
          <label htmlFor={`${fieldName}-${idx}`} className="ml-3 text-sm text-gray-700">
            {label}
          </label>
        </div>
      );
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-8 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Customize Your Form</h1>
          <p className="text-gray-600 mt-2">Edit, add, or remove fields as needed</p>
        </div>
        <button
          onClick={() => setShowAddField(true)}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Field
        </button>
      </div>

      {showAddField && (
        <div className="mb-8 p-6 border border-gray-200 rounded-xl bg-gray-50">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New Field</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Field Name</label>
              <input
                type="text"
                value={newField.name}
                onChange={(e) => setNewField({...newField, name: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="e.g. interests"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Field Label</label>
              <input
                type="text"
                value={newField.label}
                onChange={(e) => setNewField({...newField, label: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="e.g. Interests"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Field Type</label>
              <select
                value={newField.type}
                onChange={(e) => setNewField({...newField, type: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="text">Text</option>
                <option value="email">Email</option>
                <option value="tel">Phone</option>
                <option value="textarea">Text Area</option>
                <option value="select">Dropdown</option>
                <option value="checkbox">Checkbox Group</option>
                <option value="date">Date</option>
                <option value="number">Number</option>
              </select>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={newField.required}
                onChange={(e) => setNewField({...newField, required: e.target.checked})}
                className="h-4 w-4 text-blue-600 rounded"
              />
              <label className="ml-2 text-sm text-gray-900">Required Field</label>
            </div>

            {['select', 'checkbox'].includes(newField.type) && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {newField.type === 'select' ? 'Dropdown' : 'Checkbox'} Options
                  <span className="text-gray-500 text-xs ml-2">(one per line)</span>
                </label>
                <textarea
                  value={newField.options}
                  onChange={(e) => setNewField({...newField, options: e.target.value})}
                  rows={5}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
                  placeholder={
                    newField.type === 'select'
                      ? "yes|Yes\nno|No\nmaybe|Maybe"
                      : "news|News updates\noffers|Special offers\nnewsletter|Monthly newsletter"
                  }
                />
                <p className="mt-1 text-xs text-gray-500">
                  One option per line • use <code>value|Display Label</code> if display text should be different
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 flex justify-end space-x-3">
            <button
              onClick={() => setShowAddField(false)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleAddField}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Add Field
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {fields.map((field, index) => (
          <div key={index} className="border border-gray-200 rounded-xl p-6 hover:border-gray-300 transition">
            <div className="flex justify-between items-start mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  {field.label}
                  {field.required && <span className="text-red-500 ml-1">*</span>}
                </label>
                {field.placeholder && (
                  <p className="text-sm text-gray-500">{field.placeholder}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleDeleteField(index)}
                className="text-red-600 hover:text-red-800 text-sm font-medium"
              >
                Delete
              </button>
            </div>

            <div>
              {renderFieldInput(field)}
              {errors[field.name] && (
                <p className="mt-2 text-sm text-red-600">{errors[field.name]?.message}</p>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t pt-4">
              <div>
                <label className="text-xs text-gray-500 block mb-1">Field Type</label>
                <select
                  value={field.type}
                  onChange={(e) => handleFieldUpdate(index, 'type', e.target.value)}
                  className="text-sm border border-gray-300 rounded px-2 py-1 w-full"
                >
                  <option value="text">Text</option>
                  <option value="email">Email</option>
                  <option value="tel">Phone</option>
                  <option value="textarea">Text Area</option>
                  <option value="select">Dropdown</option>
                  <option value="checkbox">Checkbox Group</option>
                  <option value="date">Date</option>
                  <option value="number">Number</option>
                </select>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={field.required}
                  onChange={(e) => handleFieldUpdate(index, 'required', e.target.checked)}
                  className="h-4 w-4 text-blue-600 rounded"
                />
                <label className="ml-2 text-sm text-gray-700">Required</label>
              </div>

              {['select', 'checkbox'].includes(field.type) && (
                <div className="sm:col-span-2 mt-3">
                  {editingOptionsForIndex === index ? (
                    <div className="border border-blue-200 rounded p-3 bg-blue-50">
                      <label className="block text-sm font-medium text-gray-800 mb-2">
                        {field.type === 'select' ? 'Edit Dropdown Options' : 'Edit Checkbox Options'}
                      </label>
                      <textarea
                        value={editingOptionsText}
                        onChange={(e) => setEditingOptionsText(e.target.value)}
                        rows={4}
                        className="w-full px-3 py-2 border border-gray-300 rounded font-mono text-sm"
                        placeholder={
                          field.type === 'select'
                            ? "red|Red\nblue|Blue\ngreen|Green"
                            : "terms|I agree to the terms\nmarketing|I want marketing emails\nupdates|Send me product updates"
                        }
                      />
                      <div className="mt-3 flex space-x-3">
                        <button
                          type="button"
                          onClick={() => saveOptions(index)}
                          className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                        >
                          Save Options
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingOptionsForIndex(null);
                            setEditingOptionsText('');
                          }}
                          className="px-3 py-1.5 bg-gray-200 text-gray-800 text-sm rounded hover:bg-gray-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEditingOptions(index, field.options)}
                      className="text-sm text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      {field.options?.length > 0
                        ? `Edit options (${field.options.length})`
                        : field.type === 'select'
                          ? 'Add dropdown options'
                          : 'Add checkbox options'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        <div className="pt-6 border-t border-gray-200">
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white py-4 px-6 rounded-xl font-medium hover:from-green-700 hover:to-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {loading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Submitting...
              </>
            ) : (
              'Submit Form & Verify Email'
            )}
          </button>
          <p className="text-sm text-gray-500 text-center mt-3">
            You'll receive an OTP via email to complete submission
          </p>
        </div>
      </form>
    </div>
  );
};

export default DynamicFormBuilder;