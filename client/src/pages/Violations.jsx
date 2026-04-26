import { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import api from '../services/api';
import { Search, Filter, Plus, FileText, IndianRupee, DownloadCloud, AlertTriangle, ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Violations() {
  const { user } = useOutletContext();
  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [disputes, setDisputes] = useState([]);
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [selectedViolation, setSelectedViolation] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [submittingDispute, setSubmittingDispute] = useState(false);

  useEffect(() => {
    fetchViolations();
    if (user?.role === 'User') {
      fetchDisputes();
    }

    // Auto-refresh every 5 seconds
    const interval = setInterval(() => {
      fetchViolations();
      if (user?.role === 'User') {
        fetchDisputes();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [user]);

  const fetchDisputes = async () => {
    try {
      const { data } = await api.get('/disputes');
      setDisputes(data);
    } catch (error) {
      console.error('Failed to fetch disputes', error);
    }
  };

  const fetchViolations = async () => {
    try {
      const { data } = await api.get('/violations');
      setViolations(data);
    } catch (error) {
      console.error('Failed to fetch violations', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredViolations = violations.filter(v => 
    v.vehicleNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.violationType.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const handleRaiseDispute = async (e) => {
    e.preventDefault();
    if (!disputeReason.trim()) return;
    
    setSubmittingDispute(true);
    try {
      await api.post('/disputes', {
        violationId: selectedViolation._id,
        reason: disputeReason
      });
      setShowDisputeModal(false);
      setDisputeReason('');
      fetchDisputes();
    } catch (error) {
      console.error('Failed to raise dispute', error);
      alert(error.response?.data?.message || 'Failed to raise dispute');
    } finally {
      setSubmittingDispute(false);
    }
  };

  const getDisputeForViolation = (violationId) => {
    return disputes.find(d => d.violationId?._id === violationId || d.violationId === violationId);
  };
  const exportToCSV = () => {
    if (violations.length === 0) return;
    
    // Define headers
    const headers = ['Vehicle Number', 'Owner Name', 'Violation Type', 'Location', 'Fine Amount', 'Status', 'Date'];
    
    // Map data to rows
    const csvRows = violations.map(v => [
      v.vehicleNumber,
      `"${v.ownerName}"`, // Handle names with commas
      v.violationType,
      `"${v.location}"`,
      v.fineAmount,
      v.status,
      new Date(v.createdAt).toLocaleDateString()
    ].join(','));
    
    // Combine headers and rows
    const csvContent = [headers.join(','), ...csvRows].join('\n');
    
    // Create blob and download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `violations_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Violations</h1>
          <p className="mt-1 text-slate-500 dark:text-gray-400">Manage and track traffic violations</p>
        </div>
        
        {(user?.role === 'Admin' || user?.role === 'Police') && (
          <Link
            to="/add-violation"
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl transition-colors font-medium shadow-lg shadow-blue-500/20"
          >
            <Plus className="w-5 h-5" />
            <span>Add Violation</span>
          </Link>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col items-center justify-between gap-4 border-b border-slate-200 bg-slate-50/70 p-4 dark:border-gray-800 dark:bg-gray-900/50 sm:flex-row">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 dark:text-gray-500" />
            <input
              type="text"
              placeholder="Search by vehicle number or type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-slate-900 placeholder-slate-400 transition-colors focus:border-blue-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500"
            />
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <button 
              onClick={exportToCSV}
              className="flex items-center space-x-2 text-green-400 hover:text-green-300 px-4 py-2 rounded-xl border border-green-500/30 hover:bg-green-500/10 transition-colors flex-1 sm:flex-none justify-center"
            >
              <DownloadCloud className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button className="flex flex-1 items-center justify-center space-x-2 rounded-xl border border-slate-200 px-4 py-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white sm:flex-none">
              <Filter className="w-4 h-4" />
              <span>Filter</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-500 dark:text-gray-400">
            <thead className="bg-slate-100 text-xs uppercase text-slate-500 dark:bg-gray-800/50 dark:text-gray-500">
              <tr>
                <th className="px-6 py-4 font-medium">Vehicle</th>
                <th className="px-6 py-4 font-medium">Type</th>
                <th className="px-6 py-4 font-medium">Location</th>
                <th className="px-6 py-4 font-medium">Fine</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Date</th>
                {user?.role === 'User' && <th className="px-6 py-4 font-medium text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-500 dark:text-gray-500">
                    <div className="flex justify-center mb-2">
                      <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                    Loading violations...
                  </td>
                </tr>
              ) : filteredViolations.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-slate-500 dark:text-gray-500">
                    <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    No violations found
                  </td>
                </tr>
              ) : (
                filteredViolations.map((violation, index) => (
                  <motion.tr 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    key={violation._id} 
                    className="border-b border-slate-200 transition-colors hover:bg-slate-50 dark:border-gray-800/50 dark:hover:bg-gray-800/50"
                  >
                    <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">
                      <div className="flex flex-col">
                        <span>{violation.vehicleNumber}</span>
                        <span className="text-xs text-slate-500 dark:text-gray-500">{violation.ownerName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        {violation.violationType}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-gray-300">{violation.location}</td>
                    <td className="flex items-center px-6 py-4 font-medium text-slate-900 dark:text-white">
                      <IndianRupee className="mr-1 h-3 w-3 text-slate-400 dark:text-gray-500" />
                      {violation.fineAmount}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col items-start gap-1">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          violation.status === 'Paid' 
                            ? 'bg-green-500/10 text-green-500 border-green-500/20' 
                            : violation.status === 'Cancelled'
                            ? 'bg-gray-500/10 text-gray-500 border-gray-500/20'
                            : 'bg-orange-500/10 text-orange-500 border-orange-500/20'
                        }`}>
                          {violation.status}
                        </span>
                        {getDisputeForViolation(violation._id) && (
                          <span className="text-[10px] font-medium text-blue-500 flex items-center mt-1">
                            <ShieldAlert className="w-3 h-3 mr-1" />
                            Dispute {getDisputeForViolation(violation._id).status}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500 dark:text-gray-500">
                      {new Date(violation.createdAt).toLocaleDateString()}
                    </td>
                    {user?.role === 'User' && (
                      <td className="px-6 py-4 text-right">
                        {violation.status === 'Pending' && !getDisputeForViolation(violation._id) && (
                          <button
                            onClick={() => {
                              setSelectedViolation(violation);
                              setShowDisputeModal(true);
                            }}
                            className="text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg dark:text-blue-400 dark:bg-blue-500/10 dark:hover:bg-blue-500/20 transition-colors inline-flex items-center"
                          >
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Raise Dispute
                          </button>
                        )}
                      </td>
                    )}
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dispute Modal */}
      {showDisputeModal && selectedViolation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm dark:bg-black/50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-slate-200 dark:border-gray-800 overflow-hidden"
          >
            <div className="p-6">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center mb-4">
                <AlertTriangle className="w-5 h-5 text-orange-500 mr-2" />
                Raise Dispute
              </h3>
              
              <div className="bg-slate-50 dark:bg-gray-800/50 p-4 rounded-xl mb-4 text-sm border border-slate-100 dark:border-gray-800">
                <div className="flex justify-between mb-1">
                  <span className="text-slate-500 dark:text-gray-400">Vehicle:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{selectedViolation.vehicleNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-gray-400">Violation:</span>
                  <span className="font-medium text-slate-700 dark:text-gray-300">{selectedViolation.violationType}</span>
                </div>
              </div>

              <form onSubmit={handleRaiseDispute}>
                <label className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-2">
                  Reason for Dispute
                </label>
                <textarea
                  required
                  rows="4"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 transition-all focus:border-blue-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500 mb-4 resize-none"
                  placeholder="Explain why this violation is incorrect..."
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                ></textarea>
                
                <div className="flex gap-3 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowDisputeModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors font-medium text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingDispute || !disputeReason.trim()}
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-colors font-medium text-sm disabled:opacity-50 flex items-center"
                  >
                    {submittingDispute && (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    )}
                    Submit Dispute
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
