import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BsArrowLeft,
  BsCalendar2Check,
  BsPersonCircle,
  BsClock,
  BsPlusCircle,
  BsCheckCircle,
  BsXCircle,
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { format, parseISO, differenceInDays } from 'date-fns';

interface Child {
  id: string;
  first_name: string;
  last_name: string;
}

interface Appointment {
  id: string;
  child_id: string;
  scheduled_date: string;
  title: string;
  advisor_name: string;
  type: string;
  status: string;
}

const AppointmentsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const childId = searchParams.get('childId') || null;

  const [child, setChild] = useState<Child | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const fetchAppointments = useCallback(async () => {
    if (!childId) return;
    const requestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const { data: childData, error: childError } = await supabase
        .from('children')
        .select('id, first_name, last_name')
        .eq('id', childId)
        .single();
      if (childError) throw childError;
      if (mountedRef.current && requestId === requestIdRef.current) setChild(childData);

      const { data: appts, error: apptError } = await supabase
        .from('appointments')
        .select('*')
        .eq('child_id', childId)
        .order('scheduled_date', { ascending: true });
      if (apptError) throw apptError;
      if (mountedRef.current && requestId === requestIdRef.current) setAppointments(appts || []);
    } catch (error: any) {
      if (mountedRef.current && requestId === requestIdRef.current) {
        console.error('Error fetching appointments:', error);
        toast.error('Failed to load appointments.');
      }
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    mountedRef.current = true;
    if (childId) fetchAppointments();
    return () => {
      mountedRef.current = false;
    };
  }, [fetchAppointments, childId]);

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      confirmed: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
      pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
      cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    };
    return (
      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[status] || 'bg-gray-100 text-gray-600'}`}>
        {status === 'confirmed' && <BsCheckCircle size={12} />}
        {status === 'cancelled' && <BsXCircle size={12} />}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 p-4 md:p-6 2xl:p-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-stroke bg-white text-bodydark2 hover:bg-gray-100 dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:bg-meta-4"
            aria-label="Go back"
          >
            <BsArrowLeft size={18} />
          </button>
          {child && (
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <BsPersonCircle size={28} />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-black dark:text-white sm:text-3xl">
                  Appointments
                </h2>
                <p className="text-sm text-body dark:text-gray-400">
                  {child.first_name} {child.last_name}
                </p>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={() => navigate(`/parent/request-appointment?childId=${childId}`)}
          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 hover:bg-primary/90"
        >
          <BsPlusCircle size={18} />
          Request Appointment
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
        </div>
      ) : appointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stroke bg-white p-16 dark:border-strokedark dark:bg-boxdark">
          <BsCalendar2Check className="text-5xl text-gray-300 dark:text-gray-600" />
          <h3 className="mt-4 text-lg font-semibold text-black dark:text-white">No appointments</h3>
          <p className="text-sm text-body dark:text-gray-400">No upcoming or past appointments for this child.</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead className="bg-gray-50 dark:bg-meta-4 border-b border-stroke dark:border-strokedark">
                <tr>
                  <th className="py-3 px-6 text-left text-xs font-bold uppercase">Date</th>
                  <th className="py-3 px-6 text-left text-xs font-bold uppercase">Title</th>
                  <th className="py-3 px-6 text-left text-xs font-bold uppercase">Advisor</th>
                  <th className="py-3 px-6 text-left text-xs font-bold uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-strokedark">
                {appointments.map((appt) => (
                  <tr key={appt.id} className="hover:bg-gray-50 dark:hover:bg-meta-4/50">
                    <td className="py-4 px-6 text-sm">{format(parseISO(appt.scheduled_date), 'MMM d, yyyy')}</td>
                    <td className="py-4 px-6 text-sm font-medium">{appt.title}</td>
                    <td className="py-4 px-6 text-sm">{appt.advisor_name || 'N/A'}</td>
                    <td className="py-4 px-6">{getStatusBadge(appt.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentsPage;