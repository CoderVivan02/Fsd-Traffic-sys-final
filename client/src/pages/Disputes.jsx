import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import api from '../services/api';
import { ShieldAlert, CheckCircle, XCircle, Clock, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Disputes() {
  const { user } = useOutletContext();
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDisputes();
  }, []);

  const fetchDisputes = async () => {
    try {
      const { data } = await api.get('/disputes');
      setDisputes(data);
    } catch (error) {
      console.error('Failed to fetch disputes', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id, status) => {
    try {
      await api.put(`/disputes/${id}`, { status });
      fetchDisputes();
    } catch (error) {
      console.error('Failed to update dispute', error);
      alert('Failed to update dispute');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Disputes</h1>
          <p className="mt-1 text-slate-500 dark:text-gray-400">Manage and review user disputes</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-500 dark:text-gray-400">
            <thead className="bg-slate-100 text-xs uppercase text-slate-500 dark:bg-gray-800/50 dark:text-gray-500">
              <tr>
                <th className="px-6 py-4 font-medium">User Info</th>
                <th className="px-6 py-4 font-medium">Violation</th>
                <th className="px-6 py-4 font-medium">Reason</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Date</th>
                {(user?.role === 'Admin' || user?.role === 'Police') && (
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-gray-800/50">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-500 dark:text-gray-500">
                    <div className="flex justify-center mb-2">
                      <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                    Loading disputes...
                  </td>
                </tr>
              ) : disputes.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-slate-500 dark:text-gray-500">
                    <ShieldAlert className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    No disputes found
                  </td>
                </tr>
              ) : (
                disputes.map((dispute, index) => (
                  <motion.tr 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    key={dispute._id} 
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-gray-800/30"
                  >
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900 dark:text-white">{dispute.userId?.name || 'Unknown'}</div>
                      <div className="text-xs text-slate-500 dark:text-gray-500">{dispute.userId?.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900 dark:text-white">{dispute.violationId?.vehicleNumber || '-'}</div>
                      <div className="text-xs text-slate-500 dark:text-gray-500">{dispute.violationId?.violationType || '-'}</div>
                    </td>
                    <td className="px-6 py-4 max-w-xs truncate" title={dispute.reason}>
                      {dispute.reason}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        dispute.status === 'Approved' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                        dispute.status === 'Rejected' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                        'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                      }`}>
                        {dispute.status === 'Pending' && <Clock className="w-3 h-3 mr-1" />}
                        {dispute.status === 'Approved' && <CheckCircle className="w-3 h-3 mr-1" />}
                        {dispute.status === 'Rejected' && <XCircle className="w-3 h-3 mr-1" />}
                        {dispute.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {new Date(dispute.createdAt).toLocaleDateString()}
                    </td>
                    {(user?.role === 'Admin' || user?.role === 'Police') && (
                      <td className="px-6 py-4 text-right">
                        {dispute.status === 'Pending' && (
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleAction(dispute._id, 'Approved')}
                              className="text-xs font-medium text-green-600 bg-green-50 hover:bg-green-100 px-3 py-1.5 rounded-lg dark:text-green-400 dark:bg-green-500/10 dark:hover:bg-green-500/20 transition-colors"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleAction(dispute._id, 'Rejected')}
                              className="text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg dark:text-red-400 dark:bg-red-500/10 dark:hover:bg-red-500/20 transition-colors"
                            >
                              Reject
                            </button>
                          </div>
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
    </div>
  );
}
