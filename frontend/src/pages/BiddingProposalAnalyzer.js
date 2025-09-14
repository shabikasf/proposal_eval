import React, { useEffect, useState } from 'react';
import { toast } from 'react-toast';
import {SendIcon, LoaderIcon} from "../utils/utils"
import axios from 'axios';
import logo from '../assets/SifyGreen.png'
const backend_url = process.env.REACT_APP_BACKEND_API_ENDPOINT

const BiddingProposalAnalyzer = () => {
  const [files, setFiles] = useState({
    proposal: null,
    solution: null
  });
  const [uploadStatus, setUploadStatus] = useState({
    proposal: 'idle',
    solution: 'idle'
  });
  const [feedback, setFeedback] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [validated, setValidated] = useState(false);
  const [validationErrorMessage, setValidationErrorMessage] = useState("");
  const [tenderValidationErrorMessage, setTenderValidationErrorMessage] = useState("");


  const handleFileUpload = async (fileType, file) => {
    if (!file) return;

    setUploadStatus(prev => ({ ...prev, [fileType]: 'uploading' }));
    
    // Simulate file processing
    setTimeout(() => {
      setFiles(prev => ({ ...prev, [fileType]: file }));
      setUploadStatus(prev => ({ ...prev, [fileType]: 'success' }));
    }, 1000);
  };

  const generateFeedback = async () => {
    if (!files.proposal || !files.solution) return;

    const formData = new FormData()
    formData.append("sourceDoc", files.proposal)
    formData.append("userDoc", files.solution)

    setIsAnalyzing(true);
    setFeedback(null);
    setValidationErrorMessage("");

    try{
        const response = await axios.post(`${backend_url}/data_processing`, formData)
        if (response.data && response.data.response){
            setFeedback(response.data.response);
            toast.success("Sucessfully processed document.")
        }
        else{
            toast.error("Something went wrong")
        }
    }catch(err){
        toast.error(`Error : ${err}`)
    }finally{
      setIsAnalyzing(false); 
    }


    // Simulate LLM processing
    // setTimeout(() => {
    //   const mockFeedback = {
    //     overallScore: 85,
    //     strengths: [
    //       "Strong technical approach with clear implementation roadmap",
    //       "Competitive pricing structure with transparent cost breakdown",
    //       "Excellent team qualifications and relevant experience",
    //       "Well-defined project timeline with realistic milestones"
    //     ],
    //     improvements: [
    //       "Risk mitigation strategies could be more comprehensive",
    //       "Quality assurance processes need more detail",
    //       "Communication protocols should be better defined",
    //       "Scalability considerations require additional planning"
    //     ],
    //     alignment: {
    //       score: 78,
    //       details: "The proposed solution addresses 8 out of 10 key requirements from the bidding proposal. Missing considerations for data migration and legacy system integration."
    //     },
    //     recommendations: [
    //       "Add detailed risk assessment matrix with mitigation strategies",
    //       "Include specific testing protocols and quality gates",
    //       "Define clear communication channels and reporting frequency",
    //       "Provide scalability roadmap for future growth"
    //     ]
    //   };

    //   setFeedback(mockFeedback);
    //   setIsAnalyzing(false);
    // }, 3000);
  };

  const FileUploadArea = ({ type, label, file, status }) => (
    <div className="border-2 border-dashed rounded-lg p-6 hover:border-opacity-80 transition-colors" style={{ borderColor: 'var(--border-color)' }}>
      <div className="text-center">
        <div className="mx-auto w-12 h-12 mb-4 flex items-center justify-center">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-color)' }}/>
          </svg>
        </div>
        <div className="mb-4">
          <label htmlFor={`${type}-upload`} className="cursor-pointer">
            <span className="text-lg font-medium" style={{ color: 'var(--primary-color)' }}>{label}</span>
            <p className="text-sm mt-1" style={{ color: 'var(--text-color)' }}>PDF, DOC, or DOCX files accepted</p>
          </label>
          <input
            id={`${type}-upload`}
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={(e) => handleFileUpload(type, e.target.files[0])}
            className="hidden"
          />
        </div>
        
        {status === 'uploading' && (
          <div className="flex items-center justify-center" style={{ color: 'var(--accent-color)' }}>
            <div className="animate-spin w-5 h-5 mr-2">
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"/>
                <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" fill="currentColor"/>
              </svg>
            </div>
            Processing...
          </div>
        )}
        
        {status === 'success' && file && (
          <div className="flex items-center justify-center" style={{ color: 'var(--accent-color)' }}>
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="text-sm">{file.name}</span>
          </div>
        )}
      </div>
    </div>
  );


  const FeedbackTabs = ({ feedback }) => {
    const [activeTab, setActiveTab] = useState("analysis");

    return (
      <div className="space-y-4">
        {/* Tabs */}
        <div className="flex border-b border-gray-300">
          <button
            className={`px-4 py-2 font-semibold ${
              activeTab === "analysis"
                ? "border-b-2 border-[var(--primary-color)] text-[var(--primary-color)]"
                : "text-gray-500"
            }`}
            onClick={() => setActiveTab("analysis")}
          >
            Solution Analysis
          </button>
          <button
            className={`px-4 py-2 font-semibold ${
              activeTab === "details"
                ? "border-b-2 border-[var(--primary-color)] text-[var(--primary-color)]"
                : "text-gray-500"
            }`}
            onClick={() => setActiveTab("details")}
          >
            Detailed Feedback
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "analysis" ? (
          <FeedbackSection feedback={feedback} />
        ) : (
          <DetailFeedback feedback={feedback} />
        )}
      </div>
    );
  };

  const DetailFeedback = ({ feedback }) => (
    <div
      className="rounded-lg shadow-lg p-6 space-y-4"
      style={{ backgroundColor: "var(--surface-color)" }}
    >
      <h3
        className="text-2xl font-bold mb-4"
        style={{ color: "var(--primary-color)" }}
      >
        Detailed Feedback
      </h3>
      <ul className="space-y-3">
      {feedback.details && feedback.details.length > 0 ? (
        feedback.details.map((item, index) => (
          <li
            key={index}
            className="text-sm flex items-start"
            style={{ color: "var(--text-color)", fontWeight: `${item.split(" ").length > 1? 'normal': 'bold'}` }}
          >
            <span style={{fontWeight: 'bold'}} > {`${index + 1 }) `} </span>
            {item}
          </li>
        ))
      ) : (
        <li className="text-sm text-gray-500">No detailed feedback available.</li>
      )}
      </ul>
    </div>
  );

  const FeedbackSection = ({ feedback }) => (
    <div className="rounded-lg shadow-lg p-6 space-y-6" style={{ backgroundColor: 'var(--surface-color)' }}>
      <div className="flex items-center justify-between">
        <h3 className="text-2xl font-bold" style={{ color: 'var(--primary-color)' }}>Proposed Solution Analysis</h3>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-lg p-4" style={{ backgroundColor: 'rgba(40, 167, 69, 0.1)' }}>
          <h4 className="font-semibold mb-3 flex items-center" style={{ color: 'var(--accent-color)' }}>
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Strengths
          </h4>
          <ul className="space-y-2">
            {feedback.strengths.map((strength, index) => (
              <li key={index} className="text-sm flex items-start" style={{ color: 'var(--text-color)' }}>
                <span className="w-2 h-2 rounded-full mt-2 mr-2 flex-shrink-0" style={{ backgroundColor: 'var(--accent-color)' }}></span>
                {strength}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg p-4" style={{ backgroundColor: 'rgba(255, 193, 7, 0.1)' }}>
          <h4 className="font-semibold mb-3 flex items-center" style={{ color: '#ff6b35' }}>
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Areas for Improvement
          </h4>
          <ul className="space-y-2">
            {feedback.improvements.map((improvement, index) => (
              <li key={index} className="text-sm flex items-start" style={{ color: 'var(--text-color)' }}>
                <span className="w-2 h-2 rounded-full mt-2 mr-2 flex-shrink-0" style={{ backgroundColor: '#ff6b35' }}></span>
                {improvement}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* <div className="rounded-lg p-4" style={{ backgroundColor: 'rgba(40, 167, 69, 0.05)' }}>
        <h4 className="font-semibold mb-3" style={{ color: 'var(--accent-color)' }}>Proposal-Solution Alignment</h4>
        <div className="flex items-center mb-2">
          <span className="text-2xl font-bold mr-2" style={{ color: 'var(--accent-color)' }}>{feedback.alignment.score}%</span>
          <div className="flex-1 rounded-full h-2" style={{ backgroundColor: 'var(--border-color)' }}>
            <div 
              className="h-2 rounded-full transition-all duration-500"
              style={{ 
                width: `${feedback.alignment.score}%`,
                backgroundColor: 'var(--accent-color)'
              }}
            ></div>
          </div>
        </div>
        <p className="text-sm" style={{ color: 'var(--text-color)' }}>{feedback.alignment.details}</p>
      </div> */}

      <div className="rounded-lg p-4" style={{ backgroundColor: 'rgba(51, 51, 51, 0.05)' }}>
        <h4 className="font-semibold mb-3" style={{ color: 'var(--primary-color)' }}>Recommendations</h4>
        <ul className="space-y-2">
          {feedback.recommendations.map((rec, index) => (
            <li key={index} className="text-sm flex items-start" style={{ color: 'var(--text-color)' }}>
              <span className="font-bold mr-2" style={{ color: 'var(--accent-color)' }}>{index + 1}.</span>
              {rec}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  const validateDocuments = async () => {
    if (!files.proposal || !files.solution) return false;

    const formData = new FormData();
    formData.append("sourceDoc", files.proposal);
    formData.append("userDoc", files.solution);

    setValidationErrorMessage("");
    setFeedback(null);
    setValidated(false);
    setIsValidating(true);

    try {
      const response = await axios.post(`${backend_url}/validate`, formData);
      const data = response.data;

      if (data && data.validated) {
        setValidated(true);
        toast.success("Successfully validated.");
        return true;
      } else {
        toast.error("Validation failed...");
        setValidationErrorMessage(data.reason);
        return false;
      }
    } catch (err) {
      toast.error(`Error: ${err}`);
      return false;
    } finally {
      setIsValidating(false);
    }
  };

  const validateTenderStructure = async () => {
    if (!files.proposal) return false;
    const tenderStructure = localStorage.getItem("tenderStructure");
    console.log(tenderStructure, '-------------------')
    if (!tenderStructure) return true;
    
    const formData = new FormData();
    formData.append("sourceDoc", files.proposal);
    formData.append("tenderStructure", tenderStructure); 
    
    setIsEvaluating(true)
    setTenderValidationErrorMessage("")
    
    try {
      const response = await axios.post(`${backend_url}/tender_structure_validation`, formData);
      const data = response.data;
      console.log("data.....", data)
      if (data && data.matched) {
        toast.success("Tender structure validated.");
        return true;
      } else {
        toast.error("Tender structure validation failed.");
        setTenderValidationErrorMessage(data.reason)
        return false;
      }
    } catch (err) {
      toast.error(`Error: ${err}`);
      return false;
    }finally {
      setIsEvaluating(false)
    }

  };

  const getButtonContent = () => {
    if (isEvaluating) {
      return (
        <>
          <LoaderIcon />
          Evaluating Structure...
        </>
      );
    }
    if (isValidating) {
      return (
        <>
          <LoaderIcon />
          Validating Documents...
        </>
      );
    }
    if (isAnalyzing && validated) {
      return (
        <>
          <LoaderIcon />
          Analyzing Documents...
        </>
      );
    }
    return (
      <>
        <SendIcon />
        Get AI Feedback
      </>
    );
  };

  const runProcess = async () => {
    if (!files.proposal || !files.solution) {
      toast.error("Both tender and solution documents are required.");
      return;
    }

    setFeedback(null)

    // Step 1: Tender structure validation
    const tenderEval = await validateTenderStructure();
    if (!tenderEval) {
      toast.error("Stopping process: tender structure validation failed.");
      return;
    }

    // Step 2: Document validation
    const docValidation = await validateDocuments();
    if (!docValidation) {
      toast.error("Stopping process: documents not valid.");
      return;
    }

    // Step 3: Generate feedback
    await generateFeedback();
  };


  return (
    <div className="min-h-screen p-4" style={{ backgroundColor: 'var(--background-color)' }}>
      <style jsx>{`
        :root {
          --primary-color: #333333;
          --accent-color: #28a745;
          --accent-light: #34c759;
          --background-color: #f9fafb;
          --surface-color: #ffffff;
          --border-color: #e0e0e0;
          --text-color: #555555;
        }
      `}</style>
      <div><img src={logo} alt='logo'  style={{width: '75px', position: 'fixed', top: '16px', left: '16px'}} /></div>
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2" style={{ color: 'var(--primary-color)' }}>
            Tender Evaluation
          </h1>
          <p className="text-lg" style={{ color: 'var(--text-color)' }}>
            Upload your requirements document and proposed solution for AI-powered analysis
          </p>
        </div>

        <div className="rounded-lg shadow-lg p-6 mb-8" style={{ backgroundColor: 'var(--surface-color)' }}>
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <FileUploadArea
              type="proposal"
              label="Requirements Document"
              file={files.proposal}
              status={uploadStatus.proposal}
            />
            <FileUploadArea
              type="solution"
              label="Proposed Solution"
              file={files.solution}
              status={uploadStatus.solution}
            />
          </div>

          {!feedback && <div className="text-center">
            <button
              onClick={runProcess}
              disabled={!files.proposal || !files.solution || isAnalyzing || isValidating || isEvaluating}
              className={`px-8 py-3 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center mx-auto ${
                !files.proposal || !files.solution || isAnalyzing || isValidating || isEvaluating
                  ? 'cursor-not-allowed'
                  : 'transform hover:scale-105'
              }`}
              style={{
                backgroundColor: !files.proposal || !files.solution || isAnalyzing || isValidating || isEvaluating
                  ? 'var(--border-color)'
                  : 'var(--accent-color)',
                color: !files.proposal || !files.solution || isAnalyzing || isValidating || isEvaluating
                  ? 'var(--text-color)'
                  : 'white'
              }}
            >
              {getButtonContent()}
            </button>
          </div>}
        </div>
        
        {tenderValidationErrorMessage && <div className="rounded-lg shadow-lg p-6 space-y-6" style={{ backgroundColor: 'var(--surface-color)' }}>
              <h3 className="text-1xl font-bold text-red-700" style={{ fontWeight: 'bold' }}>Tender Validation Failed: </h3>
              <p style={{ color: 'var(--text-color)', marginTop: '8px'}}>{tenderValidationErrorMessage}</p>
        </div>}
    
        {validationErrorMessage && <div className="rounded-lg shadow-lg p-6 space-y-6" style={{ backgroundColor: 'var(--surface-color)' }}>
              <h3 className="text-1xl font-bold text-red-700" style={{ fontWeight: 'bold' }} >Tender Validation Failed: </h3>
              <p style={{ color: 'var(--text-color)', marginTop: '8px'}}>{validationErrorMessage}</p>
        </div>}

        {feedback && <FeedbackTabs feedback={feedback}/>}
      </div>
    </div>
  );
};

export default BiddingProposalAnalyzer;