import React, { useEffect, useState } from 'react';
import { Plus, Save, ArrowRight, Trash2 } from 'lucide-react';
import {useNavigate} from 'react-router-dom';
import { toast } from 'react-toast';
import logo from '../assets/SifyGreen.png'

const TenderStructureBuilder = () => {
  const [tenderComponents, setTenderComponents] = useState([]);
  const [proceedWithoutStructure, setProceedWithoutStructure] = useState(false);
  const [nextPage, setNextPage] = useState(false);
  const navigate = useNavigate()

  const addTenderComponent = () => {
    const newComponent = {
      id: Date.now(),
      title: '',
      description: ''
    };
    setTenderComponents([...tenderComponents, newComponent]);
  };

  const updateComponent = (id, field, value) => {
    setTenderComponents(components =>
      components.map(comp =>
        comp.id === id ? { ...comp, [field]: value } : comp
      )
    );
  };

  const removeComponent = (id) => {
    setTenderComponents(components =>
      components.filter(comp => comp.id !== id)
    );
  };

  const saveTenderStructure = () => {
    if (proceedWithoutStructure || tenderComponents.length > 0) {
      console.log('Tender Structure:', { 
        components: tenderComponents, 
        proceedWithoutStructure 
      });
      setNextPage(true);
      // Here you would typically navigate to the next page
      setTimeout(() => {
        setNextPage(false);

        if (proceedWithoutStructure) {
            // Remove tender structure if proceeding without it
            localStorage.removeItem("tenderStructure");
            navigate("/bidding_analyzer");
        } else {
            // Save tender structure and show success
            localStorage.setItem("tenderStructure", JSON.stringify(tenderComponents));
            toast.success("Successfully saved tender structure");
            navigate("/bidding_analyzer");
        }
      }, 2000);
    }
  };

  const canProceed = proceedWithoutStructure ||(tenderComponents.length > 0 && tenderComponents.every(comp => comp.title.trim() !== '' && comp.description.trim() !== ''));

  useEffect(() => {
    const tenderStructure = localStorage.getItem("tenderStructure")
    if(!tenderStructure) return;

    try {
        const parsed = JSON.parse(tenderStructure); // convert back into array/object
        setTenderComponents(parsed);
    } catch (e) {
        console.error("Invalid tenderStructure in localStorage", e);
    }

  }, [])

    if (nextPage) {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        {/* Animated spinner */}
        <div className="relative w-16 h-16 mb-6">
            <div className="absolute inset-0 rounded-full border-4 border-gray-200"></div>
            <div className="absolute inset-0 rounded-full border-4 border-green-500 border-t-transparent animate-spin"></div>
        </div>

        {/* Text */}
        <h3 className="text-gray-600 text-lg font-medium animate-pulse">
            Saving Tender Structure...
        </h3>
        </div>
    );
    }

    return (
      <div className="min-h-screen" style={{backgroundColor: '#f9fafb'}}>
        <div><img src={logo} alt='logo'  style={{width: '75px', position: 'fixed', top: '16px', left: '16px'}} /></div>
        <div className="max-w-4xl mx-auto p-4">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2 text-center" style={{color: '#333333'}}>
              Tender Evaluation
            </h1>
            <p className="text-center" style={{color: '#555555'}}>
              Create standard criteria for your tender or choose to proceed without a predefined structure 
            </p>
          </div>

          {/* Main Content Area */}
          <div className="space-y-6">
            {/* Proceed Without Structure Option */}
            <div 
              className="p-4 rounded-lg border-2"
              style={{
                backgroundColor: '#ffffff',
                borderColor: proceedWithoutStructure ? '#28a745' : '#e0e0e0'
              }}
            >
              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={proceedWithoutStructure}
                  onChange={(e) => { 
                      setProceedWithoutStructure(e.target.checked)
                  }}
                  className="w-5 h-5 rounded border-2"
                  style={{
                    accentColor: '#28a745',
                    borderColor: '#e0e0e0'
                  }}
                />
                <div>
                  <span className="text-lg font-medium" style={{color: '#333333'}}>
                    Proceed without tender structure
                  </span>
                  <p className="text-sm" style={{color: '#555555'}}>
                    Skip the structure design and proceed directly to tender evaluation
                  </p>
                </div>
              </label>
            </div>

            {/* Divider */}
            <div className="flex items-center space-x-4">
              <div className="flex-1 h-px" style={{backgroundColor: '#e0e0e0'}}></div>
              <span className="text-sm font-medium" style={{color: '#555555'}}>OR</span>
              <div className="flex-1 h-px" style={{backgroundColor: '#e0e0e0'}}></div>
            </div>

            {/* Add Component Button */}
            <div className="text-center">
              <button
                onClick={addTenderComponent}
                disabled={proceedWithoutStructure}
                className={`inline-flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                  proceedWithoutStructure 
                    ? 'opacity-50 cursor-not-allowed' 
                    : 'hover:scale-105 shadow-md hover:shadow-lg'
                }`}
                style={{
                  backgroundColor: proceedWithoutStructure ? '#e0e0e0' : '#28a745',
                  color: '#ffffff'
                }}
              >
                <Plus className="w-5 h-5" />
                <span>Add Tender Criterion</span>
              </button>
            </div>

            {/* Tender Components */}
            {tenderComponents.length > 0 && !proceedWithoutStructure && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold" style={{color: '#333333'}}>
                  Tender Criterion ({tenderComponents.length})
                </h2>
                
                {tenderComponents.map((component, index) => (
                  <div 
                    key={component.id}
                    className="p-6 rounded-lg border shadow-sm"
                    style={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e0e0e0'
                    }}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-lg font-medium" style={{color: '#333333'}}>
                        Criterion {index + 1}
                      </h3>
                      <button
                        onClick={() => removeComponent(component.id)}
                        className="p-2 rounded-md transition-colors duration-200"
                        style={{
                          color: '#dc3545',
                          backgroundColor: 'transparent'
                        }}
                        onMouseEnter={(e) => e.target.style.backgroundColor = '#fee'}
                        onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-2" style={{color: '#333333'}}>
                          Title  <span className='text-red-700'>*</span>
                        </label>
                        <input
                          type="text"
                          value={component.title}
                          onChange={(e) => updateComponent(component.id, 'title', e.target.value)}
                          placeholder="Enter criterion title"
                          className="w-full px-4 py-2 rounded-md border focus:outline-none focus:ring-2"
                          style={{
                            borderColor: '#e0e0e0',
                            backgroundColor: '#ffffff',
                            color: '#333333',
                            focusRingColor: '#28a745'
                          }}
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium mb-2" style={{color: '#333333'}}>
                          Description <span className='text-red-700'>*</span>
                        </label>
                        <textarea
                          value={component.description}
                          onChange={(e) => updateComponent(component.id, 'description', e.target.value)}
                          placeholder="Enter criterion description"
                          rows="3"
                          className="w-full px-4 py-2 rounded-md border focus:outline-none focus:ring-2 resize-vertical"
                          style={{
                            borderColor: '#e0e0e0',
                            backgroundColor: '#ffffff',
                            color: '#333333',
                            focusRingColor: '#28a745'
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Save and Proceed Button */}
            <div className="pt-6 border-t" style={{borderColor: '#e0e0e0'}}>
              <div className="flex justify-end">
                <button
                  onClick={saveTenderStructure}
                  disabled={!canProceed}
                  className={`inline-flex items-center space-x-2 px-8 py-3 rounded-lg font-medium transition-all duration-200 ${
                    canProceed 
                      ? 'hover:scale-105 shadow-md hover:shadow-lg' 
                      : 'opacity-50 cursor-not-allowed'
                  }`}
                  style={{
                    backgroundColor: canProceed ? '#28a745' : '#e0e0e0',
                    color: '#ffffff'
                  }}
                >
                  <Save className="w-5 h-5" />
                  <span>Save Structure & Continue</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Summary Panel */}
          {(tenderComponents.length > 0 || proceedWithoutStructure) && (
            <div 
              className="mt-8 p-4 rounded-lg border"
              style={{
                backgroundColor: '#ffffff',
                borderColor: '#28a745',
                borderWidth: '2px'
              }}
            >
              <h3 className="font-semibold mb-2" style={{color: '#333333'}}>
                Current Configuration
              </h3>
              {proceedWithoutStructure ? (
                <p style={{color: '#555555'}}>
                  ✓ Proceeding without predefined structure
                </p>
              ) : (
                <p style={{color: '#555555'}}>
                  ✓ {tenderComponents.length} component(s) defined
                  {tenderComponents.length > 0 && ` (${tenderComponents.filter(c => c.title.trim()).length} with titles)`}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
};

export default TenderStructureBuilder;