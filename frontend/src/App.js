import './App.css';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import BiddingProposalAnalyzer from './pages/BiddingProposalAnalyzer';
import TenderStructureBuilder from './pages/BiddingProposalStructuring'
import { ToastContainer } from 'react-toast';

function App() {
  return (
    <>
      <ToastContainer position='top-right' autoClose={3000} />
      {/* <Router basename="/tender_evaluation"> */}
      <Router>
        <Routes>
          <Route path="/" element={<TenderStructureBuilder />} />
          <Route path="/bidding_analyzer" element={<BiddingProposalAnalyzer/>} />
          <Route path='/tender_structure' element={<TenderStructureBuilder />} />
          <Route path="/*" element={<TenderStructureBuilder />} />
        </Routes>
      </Router>
    </>
  );
}

export default App;
