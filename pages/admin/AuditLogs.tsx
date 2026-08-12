import { useEffect, useState } from 'react';
import { BsShieldShaded, BsClockHistory, BsArrowRepeat, BsDownload } from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';

interface AuditLog {
  id: string;
  created_at: string;
  performed_by: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  details?: any;
}

const AuditLogs = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLogs = async (showToast = false) => {
    try {
      if (showToast) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      setLogs(data || []);
      if (showToast) {
        toast.success('Logs refreshed successfully');
      }
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLogs();

    // Subscribe to new audit logs
    const subscription = supabase
      .channel('audit_logs_changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'audit_logs' },
        () => {
          fetchLogs(false);
          toast.success('New audit log added', { icon: '📝' });
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleRefresh = () => {
    fetchLogs(true);
  };

  const handleExport = () => {
    // Create CSV data
    const headers = ['Timestamp', 'User', 'Action', 'Entity', 'Details'];
    const csvData = logs.map(log => [
      new Date(log.created_at).toLocaleString(),
      log.performed_by,
      log.action,
      log.entity_type,
      JSON.stringify(log.details || '')
    ]);

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Logs exported successfully');
  };

  const getActionColor = (action: string) => {
    switch (action.toUpperCase()) {
      case 'DELETE':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      case 'UPDATE':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'INSERT':
      case 'CREATE':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'LOGIN':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
      case 'LOGOUT':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400';
      default:
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
    }
  };

  return (
    <div className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black dark:text-white md:text-3xl flex items-center gap-2">
            <BsShieldShaded className="text-primary" />
            Audit Logs
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Track administrative actions and data modifications
            <span className="ml-2 text-xs text-gray-400">
              • {logs.length} logs loaded
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="flex items-center gap-2 rounded-lg border border-stroke bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800 disabled:opacity-50"
          >
            <BsArrowRepeat className={`${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>

          <button
            onClick={handleExport}
            disabled={logs.length === 0}
            className="flex items-center gap-2 rounded-lg border border-stroke bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800 disabled:opacity-50"
          >
            <BsDownload size={18} />
            Export Logs
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-sm border border-stroke bg-white px-5 pt-6 pb-2.5 shadow-default dark:border-strokedark dark:bg-boxdark sm:px-7.5 xl:pb-1">
        <div className="flex flex-col">
          {/* Table Header */}
          <div className="grid grid-cols-4 rounded-sm bg-gray-2 dark:bg-meta-4">
            <div className="p-2.5 xl:p-5">
              <p className="text-sm font-bold uppercase text-black dark:text-white">Timestamp</p>
            </div>
            <div className="p-2.5 text-center xl:p-5">
              <p className="text-sm font-bold uppercase text-black dark:text-white">User</p>
            </div>
            <div className="p-2.5 text-center xl:p-5">
              <p className="text-sm font-bold uppercase text-black dark:text-white">Action</p>
            </div>
            <div className="p-2.5 text-center xl:p-5">
              <p className="text-sm font-bold uppercase text-black dark:text-white">Entity</p>
            </div>
          </div>

          {/* Table Body */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">Loading audit logs...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <BsShieldShaded className="text-4xl text-gray-300 dark:text-gray-600 mb-2" />
              <p className="text-sm text-gray-500 dark:text-gray-400">No audit logs available</p>
            </div>
          ) : (
            logs.map((log) => (
              <div
                className="grid grid-cols-4 border-b border-stroke dark:border-strokedark hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                key={log.id}
              >
                <div className="flex items-center gap-2 p-2.5 xl:p-5">
                  <BsClockHistory className="text-bodydark2 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-black dark:text-white font-medium">
                      {new Date(log.created_at).toLocaleDateString()}
                    </p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400">
                      {new Date(log.created_at).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-center p-2.5 xl:p-5">
                  <p className="text-sm text-black dark:text-white font-medium truncate max-w-[120px]">
                    {log.performed_by || 'System'}
                  </p>
                </div>
                <div className="flex items-center justify-center p-2.5 xl:p-5">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${getActionColor(log.action)}`}>
                    {log.action}
                  </span>
                </div>
                <div className="flex items-center justify-center p-2.5 xl:p-5">
                  <p className="text-black dark:text-white text-sm truncate max-w-[120px]">
                    {log.entity_type || 'N/A'}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 flex items-center justify-between border-t border-stroke pt-4 dark:border-strokedark">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Showing {logs.length} logs
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Last updated: {new Date().toLocaleTimeString()}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuditLogs;